// Shared by both programs so the colour boundary and the torn lines always agree.
const common = /* glsl */ `
uniform float uMix, uTime, uCalm;
uniform vec2 uRes;
float hash(float n) { return fract(sin(n * 91.3458) * 47453.5453); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float ends() { return smoothstep(0.0, 0.12, uMix) * smoothstep(1.0, 0.88, uMix); }
`

export const lineVertex = /* glsl */ `
${common}
in float aT;
in float aSide;
in float aLine;
uniform sampler2D uA, uB, uWave;
uniform float uDarkA, uDarkB, uReliefA, uReliefB, uVoice, uHead, uRows, uSpacing, uSpan, uRise, uGrip, uPxScale, uFloor;
uniform vec2 uPointer;
out float vSide;
out float vAlpha;

float noise(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)); }

// light, depth, cutout
vec3 relief(sampler2D t, vec2 uv, float dark) {
  vec2 q = clamp(uv, vec2(0.006), vec2(0.994));
  float x = q.x / 3.0;
  float light = textureLod(t, vec2(x, q.y), 0.6).r;
  float depth = textureLod(t, vec2(x + 1.0 / 3.0, q.y), 0.0).r;
  float cut = textureLod(t, vec2(x + 2.0 / 3.0, q.y), 0.0).r;
  cut *= smoothstep(0.0, 0.05, uv.x) * smoothstep(1.0, 0.95, uv.x);
  cut *= smoothstep(0.0, 0.16, uv.y) * smoothstep(1.0, 0.985, uv.y);
  return vec3(mix(light, 1.0 - light, dark), depth, cut);
}

void main() {
  float y = mix(-uSpan, uSpan, aLine);
  // Most of the samples go where the face is.
  float t = aT * 2.0 - 1.0;
  float x = abs(t) < 0.74 ? t / 0.74 * 0.86 : sign(t) * (0.86 + pow((abs(t) - 0.74) / 0.26, 1.7) * 5.2);
  float id = floor(aLine * 997.0);

  vec4 rest = projectionMatrix * viewMatrix * vec4(x, y, 0.0, 1.0);
  float sy = rest.y / rest.w * 0.5 + 0.5;
  float d = sy - uMix;
  float band = 0.27 * ends() + 0.0001;
  float amp = smoothstep(0.0, band, abs(d)) * uRise;
  float torn = ends() * (1.0 - smoothstep(0.0, band * 1.25, abs(d))) * uCalm;

  float tear = torn * (hash(id + floor(uTime * 24.0)) - 0.5) * 0.4;
  vec2 uv = vec2(x / 1.6 + 0.5 + tear, y * 0.5 + 0.5);
  vec3 r = d > 0.0 ? relief(uA, uv, uDarkA) : relief(uB, uv, uDarkB);
  float body = r.z * amp;

  float z = r.y * body * (d > 0.0 ? uReliefA : uReliefB);
  float lift = z * 0.17;

  // The voice leaves the middle of the picture and travels outwards, one line per frame.
  float age = abs(y + 0.12) * 62.0;
  float w = textureLod(uWave, vec2(clamp(x / 4.4 + 0.5, 0.0, 1.0), fract((uHead - age + 0.5) / uRows)), 0.0).r - 0.5019;
  float carry = smoothstep(2.2, 0.6, abs(x));
  lift += w * uVoice * carry * mix(0.62, 0.095, body) * exp(-age / 80.0);

  // Idle signal: a small packet crosses the few lines that reach the edges.
  float pick = hash(id * 1.7);
  float far = step(0.87, pick);
  float px = mod(uTime * (0.9 + pick) + pick * 31.0, 16.0) - 8.0;
  lift += far * (1.0 - body) * exp(-pow((x - px) * 2.4, 2.0)) * sin((x - px) * 34.0) * 0.045 * uCalm;
  lift += torn * (noise(x * 34.0 + uTime * 60.0 + id * 7.0) - 0.5) * 0.11;

  float pd = distance(vec2(x, y), uPointer);
  float grip = exp(-pd * pd * 9.0) * uGrip * uCalm;
  lift += sin(pd * 24.0 - uTime * 6.0) * grip * 0.022;

  float half_ = uSpacing * 0.5;
  float width = mix(half_ * 0.13, half_ * mix(0.09, 1.04, pow(r.x, 1.3)), body) * (1.0 + grip * 0.45);

  float reach = mix(0.12 + pick * pick * 1.1, 9.0, far);
  float outer = (1.0 - smoothstep(reach * 0.5, reach, abs(x) - 0.42)) * mix(0.55, 0.8, far);
  outer = max(outer, max(torn * 0.85, uVoice * carry * 0.6));
  vAlpha = mix(outer, 1.0, clamp(body * 1.6, 0.0, 1.0));

  // On tall screens the words sit below the picture, so the lines clear out of their way.
  vAlpha *= mix(0.07, 1.0, smoothstep(uFloor - 0.05, uFloor + 0.09, sy));

  vec4 p = projectionMatrix * viewMatrix * vec4(x, y + lift, z, 1.0);
  float px_ = width * uPxScale / p.w;
  float fat = max(px_, 0.6);
  vAlpha *= clamp(px_ / fat, 0.25, 1.0);
  p.y += aSide * fat / uRes.y * 2.0 * p.w;
  vSide = aSide;
  gl_Position = p;
}
`

export const lineFragment = /* glsl */ `
${common}
uniform vec3 uInkA, uInkB;
in float vSide;
in float vAlpha;
out vec4 frag;
void main() {
  float e = fwidth(vSide) * 0.7;
  float edge = 1.0 - smoothstep(1.0 - e, 1.0, abs(vSide));
  vec3 ink = gl_FragCoord.y / uRes.y > uMix ? uInkA : uInkB;
  frag = vec4(ink, vAlpha * edge);
}
`

export const fieldVertex = /* glsl */ `
void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }
`

export const fieldFragment = /* glsl */ `
${common}
uniform vec3 uFieldA, uFieldB, uInkA, uInkB;
uniform vec2 uLamp;
out vec4 frag;
void main() {
  vec2 s = gl_FragCoord.xy / uRes;
  float d = s.y - uMix;
  vec3 c = d > 0.0 ? uFieldA : uFieldB;
  // One soft lamp behind the guest, falling off to the corners.
  vec2 q = (s - uLamp) * vec2(uRes.x / uRes.y, 1.0);
  float lamp = exp(-dot(q, q) * 1.9);
  c *= 0.9 + lamp * 0.17;
  // Snow where the stations change over.
  float snow = ends() * exp(-abs(d) * 26.0) * uCalm;
  vec2 cell = floor(gl_FragCoord.xy / vec2(5.0, 2.0));
  float n = hash2(cell + floor(uTime * 30.0) * 17.0);
  c = mix(c, d > 0.0 ? uInkA : uInkB, step(1.0 - snow * 0.42, n) * 0.85);
  c += (hash2(gl_FragCoord.xy + fract(uTime) * 91.0 * uCalm) - 0.5) * 0.028;
  frag = vec4(c, 1.0);
}
`
