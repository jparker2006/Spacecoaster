# SpaceCoaster

A roller coaster in outer space. Browser-based 3D animation built with Vite and vanilla Three.js. One handcrafted closed circuit: launch climb, planet-skim dive, vertical loop, corkscrew through an asteroid field, ring-gate run, gravity-well slingshot, and a final dip home. Speed comes from a deterministic energy model, the soundtrack is a speed-reactive WebAudio drone, and the whole scene targets 60fps on a laptop.

See SPEC.md for the full design decisions.

## Run

```
npm install
npm run dev
```

## Controls

- 1 / 2 / 3: ride, chase, orbit camera
- Space: pause
- minus / equals: speed multiplier 0.5x to 2x
- M: mute
- H: hide UI

Append `?debug` to the URL for an FPS readout.

## Build and deploy

```
npm run build
```

Static output lands in `dist/`. On Vercel: import the repo, framework preset Vite, no further config.

## Stack

- three (rendering, bloom via three/addons)
- vite (dev server and build)
- WebAudio for the synth, no audio assets
- No other dependencies
