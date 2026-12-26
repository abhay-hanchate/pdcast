// Every place the dial can rest: which relief to draw, in which inks, and how the camera moves while you stay.
export type Pose = { yaw: number; pitch: number; zoom: number; y: number }
export type Stop = {
  id: string
  atlas: string
  field: string
  ink: string
  /** Dark lines on a light field: draw the shadows instead of the highlights. */
  dark?: boolean
  /** Where the relief sits on wide screens, -1 left to 1 right. */
  shift: number
  /** How far the depth map pushes out of the page. */
  relief: number
  /** Tall screens only: where the lines clear for the words, from the bottom, on arrival and on leaving. */
  floor?: [number, number]
  from: Pose
  to: Pose
}

const pose = (yaw: number, pitch: number, zoom: number, y = 0): Pose => ({ yaw, pitch, zoom, y })
const BLUE = '#1722e8'
const PAPER = '#f4f6ff'

export const stops: Stop[] = [
  { id: 'hero', floor: [0.59, 0.47], atlas: 'mic', field: BLUE, ink: PAPER, shift: 0.46, relief: 0.4, from: pose(-0.3, 0.04, 0.86, 0.02), to: pose(0.5, -0.1, 1.34, 0.26) },
  { id: 'chalamet', atlas: 'chalamet', field: '#f3b6d2', ink: '#5a0a23', dark: true, shift: 0.42, relief: 0.62, from: pose(0.42, 0.1, 0.92), to: pose(-0.24, -0.02, 1.08, 0.08) },
  { id: 'jordan', atlas: 'jordan', field: '#c4141f', ink: '#fff0de', shift: -0.42, relief: 0.62, from: pose(-0.5, -0.18, 0.95), to: pose(0.2, -0.05, 1.06, 0.1) },
  { id: 'ali', atlas: 'ali', field: '#f5b800', ink: '#231200', dark: true, shift: 0.42, relief: 0.62, from: pose(0.3, -0.2, 1.3, 0.12), to: pose(-0.3, 0.05, 1.04, 0.02) },
  { id: 'kahlo', atlas: 'kahlo', field: '#0b5d3b', ink: '#ffc9de', shift: -0.42, relief: 0.62, from: pose(0.45, 0.12, 0.92), to: pose(-0.16, 0, 1.2, 0.14) },
  { id: 'tesla', atlas: 'tesla', field: '#04313a', ink: '#b8f5ff', shift: 0.42, relief: 0.62, from: pose(-0.55, 0.05, 1.0), to: pose(0.26, -0.08, 1.16, 0.16) },
  { id: 'lovelace', atlas: 'lovelace', field: '#c9cce8', ink: '#12143a', dark: true, shift: -0.42, relief: 0.62, from: pose(0.2, 0.2, 0.95), to: pose(-0.42, 0, 1.12, 0.12) },
  { id: 'leonardo', atlas: 'leonardo', field: '#e2b36b', ink: '#5b1608', dark: true, shift: 0.42, relief: 0.4, from: pose(-0.2, -0.06, 0.94, 0.04), to: pose(0.16, 0.04, 1.08, 0.06) },
  { id: 'cleopatra', atlas: 'cleopatra', field: '#0a0f2e', ink: '#f0c14b', shift: -0.38, relief: 0.62, from: pose(-0.6, 0.08, 0.86, 0.04), to: pose(0.42, -0.04, 1.08, 0.12) },
  { id: 'host', floor: [0.47, 0.9], atlas: 'mic', field: BLUE, ink: PAPER, shift: 0.46, relief: 0.4, from: pose(0.6, 0.06, 0.95, 0.05), to: pose(-0.2, -0.06, 1.1, 0.12) },
  { id: 'chair', floor: [0.47, 0.72], atlas: 'chair', field: BLUE, ink: PAPER, shift: 0.4, relief: 0.62, from: pose(-0.5, 0.16, 0.86), to: pose(0.1, 0.06, 0.98) },
]

export const FIRST_GUEST = 1
export const LAST_GUEST = 8
export const stopIndex = (id: string) => stops.findIndex((s) => s.id === id)
