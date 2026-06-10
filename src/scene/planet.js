import * as THREE from 'three'
import { PALETTE, WORLD } from '../config.js'

const SURFACE_VERT = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLocal;
void main() {
  vNormal = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vView = -mv.xyz;
  vLocal = position;
  gl_Position = projectionMatrix * mv;
}
`

const SURFACE_FRAG = /* glsl */ `
uniform float uTime;
uniform vec3 uRim;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLocal;

float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x),
        mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x),
        mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

float fbm(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.2;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(vView);

  float warp = fbm(vLocal * 0.025 + vec3(uTime * 0.008, 0.0, 0.0));
  float bands = sin(vLocal.y * 0.055 + warp * 5.5);
  vec3 deep = vec3(0.030, 0.055, 0.115);
  vec3 lit = vec3(0.085, 0.20, 0.26);
  vec3 col = mix(deep, lit, bands * 0.5 + 0.5);
  col *= 0.45 + 0.7 * fbm(vLocal * 0.06);

  vec3 lightDir = normalize(vec3(-0.55, 0.45, 0.7));
  float diff = max(dot(n, lightDir), 0.0);
  col *= 0.18 + 0.95 * diff;

  float fresnel = pow(1.0 - max(dot(n, v), 0.0), 4.5);
  col += uRim * fresnel * 0.65;

  gl_FragColor = vec4(col, 1.0);
}
`

const GLOW_VERT = /* glsl */ `
varying vec3 vNormal;
varying vec3 vView;
void main() {
  vNormal = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vView = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`

const GLOW_FRAG = /* glsl */ `
uniform vec3 uColor;
varying vec3 vNormal;
varying vec3 vView;
void main() {
  float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vView)));
  float a = pow(rim, 4.0) * 0.9;
  gl_FragColor = vec4(uColor * a, 1.0);
}
`

export function buildPlanet() {
  const group = new THREE.Group()
  const center = new THREE.Vector3(...WORLD.planetCenter)
  const radius = WORLD.planetRadius
  const rim = new THREE.Color(PALETTE.planetRim)

  const surfaceMat = new THREE.ShaderMaterial({
    vertexShader: SURFACE_VERT,
    fragmentShader: SURFACE_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uRim: { value: new THREE.Vector3(rim.r, rim.g, rim.b) }
    },
    fog: false
  })
  const surface = new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 64), surfaceMat)
  group.add(surface)

  const glowMat = new THREE.ShaderMaterial({
    vertexShader: GLOW_VERT,
    fragmentShader: GLOW_FRAG,
    uniforms: { uColor: { value: new THREE.Vector3(rim.r, rim.g, rim.b) } },
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    fog: false
  })
  const glow = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.07, 64, 48), glowMat)
  group.add(glow)

  group.position.copy(center)

  function update(dt) {
    surface.rotation.y += dt * 0.005
    surfaceMat.uniforms.uTime.value += dt
  }

  return { group, update }
}
