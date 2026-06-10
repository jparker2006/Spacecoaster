import * as THREE from 'three'

// Inward-facing dome with a cheap fbm gradient: one draw call, no textures
const VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

const FRAG = /* glsl */ `
varying vec3 vDir;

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
    p *= 2.1;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 d = normalize(vDir);
  float clouds = fbm(d * 3.2 + vec3(7.0));
  float region = smoothstep(0.5, 0.88, fbm(d * 1.25 + vec3(31.0)));
  float band = 1.0 - smoothstep(0.0, 0.55, abs(d.y + 0.12));

  vec3 base = vec3(0.010, 0.007, 0.030);
  vec3 violet = vec3(0.16, 0.07, 0.30);
  vec3 teal = vec3(0.03, 0.22, 0.26);
  vec3 magenta = vec3(0.30, 0.07, 0.27);

  vec3 col = base;
  col += violet * clouds * region * band * 0.7;
  col += teal * fbm(d * 2.4 + vec3(53.0)) * region * band * 0.45;
  col += magenta * pow(clouds, 3.0) * region * 0.4;

  gl_FragColor = vec4(col, 1.0);
}
`

export function buildNebula() {
  const geo = new THREE.SphereGeometry(3200, 48, 32)
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false
  })
  const mesh = new THREE.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = -10
  return mesh
}
