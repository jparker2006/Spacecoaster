import * as THREE from 'three'

// Handcrafted closed circuit. Set pieces in ride order:
// station, launch climb, planet-skim dive, vertical loop, corkscrew
// through the asteroid field, ring-gate run, gravity-well slingshot,
// final dip back to the station.
const POINTS = [
  // station and launch climb
  [-58, 24, 216],
  [20, 34, 218],
  [110, 58, 208],
  [200, 92, 175],
  [268, 120, 115],
  // planet-skim dive
  [315, 95, 35],
  [368, 45, -25],
  [415, -2, -85],
  [428, -14, -150],
  [392, -10, -215],
  [322, 4, -250],
  // vertical loop
  [262, 5, -254],
  [200, 5, -257],
  [167, 19, -260],
  [153, 52, -263],
  [167, 85, -266],
  [200, 99, -269],
  [233, 85, -272],
  [247, 52, -275],
  [233, 19, -277],
  [197, 6, -280],
  [150, 8, -283],
  // corkscrew
  [115, 10, -284],
  [75, 34, -308],
  [35, 58, -284],
  [-5, 34, -260],
  [-45, 10, -284],
  // ring-gate run
  [-105, 14, -284],
  [-150, 16, -280],
  // gravity-well slingshot
  [-205, 20, -248],
  [-258, 30, -160],
  [-280, 40, -50],
  [-258, 42, 60],
  [-198, 34, 152],
  // final dip home
  [-140, 18, 196],
  [-102, 4, 210]
]

export const CONTROL_POINTS = POINTS.map((p) => new THREE.Vector3(p[0], p[1], p[2]))
