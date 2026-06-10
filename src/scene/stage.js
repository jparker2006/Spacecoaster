import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { PALETTE, BLOOM, CAMERA } from '../config.js'

export function createStage(container) {
  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: 'high-performance'
  })
  // 1.5 keeps retina text-sharp enough under bloom at half the pixel cost of 2
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  container.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(PALETTE.space)
  scene.fog = new THREE.FogExp2(PALETTE.fog, 0.0011)

  const camera = new THREE.PerspectiveCamera(
    CAMERA.rideFovBase,
    window.innerWidth / window.innerHeight,
    CAMERA.near,
    CAMERA.far
  )
  camera.position.set(-650, 280, 640)

  // Low ambient base plus a warm key from the planet side; the track
  // itself is mostly self-lit through emissives and bloom
  scene.add(new THREE.HemisphereLight(0x32406e, 0x0a0614, 0.9))
  const key = new THREE.DirectionalLight(PALETTE.planetRim, 1.4)
  key.position.set(600, 80, -200)
  scene.add(key)

  // Multisampled HDR target so bloom reads pre-tonemap values without jaggies
  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples: 2
  })
  const composer = new EffectComposer(renderer, target)
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth / 2, window.innerHeight / 2),
    BLOOM.strength,
    BLOOM.radius,
    BLOOM.threshold
  )
  composer.addPass(bloom)
  composer.addPass(new OutputPass())

  function resize() {
    const w = window.innerWidth
    const h = window.innerHeight
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
    composer.setSize(w, h)
    bloom.setSize(w / 2, h / 2)
  }
  window.addEventListener('resize', resize)
  resize()

  return { renderer, scene, camera, composer }
}
