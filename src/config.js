export const PALETTE = {
  space: 0x040310,
  fog: 0x070314,
  railCyan: 0x19e8ff,
  railBody: 0x06262e,
  tieDark: 0x1c2030,
  magenta: 0xff3df0,
  violet: 0x6a2bd9,
  teal: 0x1ad2c0,
  planetRim: 0xff8a4d,
  hullDark: 0x161a2a,
  white: 0xf2f6ff
}

export const TRACK = {
  samples: 1600,
  gravity: 9.0,
  minSpeed: 10,
  energyMargin: 3,
  maxBank: 1.0,
  bankSmooth: 14,
  bankSpeedScale: 0.55,
  railGap: 2.6,
  railRadius: 0.14,
  tieSpacing: 3.4,
  markerEvery: 6
}

export const RIDE = {
  speedSmoothing: 4.0,
  multiplierMin: 0.5,
  multiplierMax: 2.0,
  multiplierStep: 0.25,
  kmhScale: 6.4
}

export const CAMERA = {
  rideFovBase: 66,
  rideFovKick: 18,
  chaseFov: 60,
  introSeconds: 7.5,
  near: 0.1,
  far: 9000
}

export const BLOOM = {
  strength: 0.65,
  radius: 0.5,
  threshold: 0.88
}

export const WORLD = {
  planetCenter: [475, -165, -115],
  planetRadius: 150,
  orbCenter: [-185, 6, -15],
  gateStart: [-60, 12, -284],
  gateEnd: [-168, 18, -276],
  gateCount: 7,
  gateRadius: 6.5
}
