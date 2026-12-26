import { Station } from './station'

export function Host() {
  return (
    <Station id="host" aria-labelledby="host-title" className="wide:min-h-[170svh]">
      <div className="flex min-h-svh flex-col justify-end px-5 pt-[52svh] pb-16 sm:px-10 wide:sticky short:static wide:top-0 wide:justify-center wide:pt-24">
        <h2 id="host-title" className="display max-w-[11ch] text-[min(clamp(2.6rem,6.2vw,6.4rem),11svh)] max-sm:text-[2.6rem] [font-stretch:88%]">You have never seen my face</h2>
        <div className="mt-8 max-w-[34rem] space-y-5 text-lg leading-relaxed text-pretty sm:text-xl">
          <p>I’m Moxie Varga. My channel has one camera, and it points at the microphone.</p>
          <p>I used to run the overnight desk at a radio station. On my last shift the music stopped, and for eleven minutes nobody called to complain. I started listening to it.</p>
          <p>Later a guest cancelled an hour before we recorded, so I did the interview anyway, to an empty chair. It was the best one I’d ever made. Now I only book people who can’t come.</p>
        </div>
      </div>
    </Station>
  )
}
