# SpaceCoaster Spec

A browser-based 3D animation of a roller coaster in outer space. Vite + vanilla Three.js, static build, deployed to Vercel. Portfolio-grade: 60fps on a laptop, art-directed, intentional.

## Decisions (from interview)

### Visual direction
- Art style: stylized neon space. Dark space, saturated emissive track, bloom-heavy, synthwave-adjacent but tasteful.
- Palette: hot cyan track with magenta accent rails, deep indigo-to-black space, dusty teal-and-violet nebula, warm orange planet rim light as the single contrasting hue.
- Environment: procedural starfield (instanced points), one hero planet with atmosphere rim glow, sparse instanced asteroid field near the track, nebula as shader gradient / layered sprites. No texture above 2k.

### Track
- Handcrafted Catmull-Rom spline, closed circuit. Control points are data-driven (plain array in one file) so a generator could replace them later, but v1 ships one fixed, hand-tuned layout.
- Ride scale: one lap in roughly 60 to 90 seconds at base speed, 6 to 8 distinct set pieces: launch climb, planet-skim dive, vertical loop, corkscrew through asteroids, gravity-well slingshot turn, ring-gate tunnel sequence, final dive home.
- Track mesh: twin emissive rails plus crossties, banked through curves.

### Motion
- Pseudo-physics energy model, no physics engine. Speed derives from height against a fictional down vector: crawls on climbs, surges on dives, with light damping and a minimum speed clamp so the cart never stalls. Deterministic.
- User speed multiplier (0.5x to 2x) scales the model.

### Cart
- Sleek single-seat emissive sled built from primitives: dark metallic body, neon trim matching the palette, a point light underneath casting glow on the track, a thin engine trail that lengthens with speed.

### Camera
- Three modes, switched with keys 1/2/3 and small HUD buttons:
  1. Ride cam: first person, slightly above the cart, banks with the track, subtle FOV kick with speed.
  2. Chase cam: smoothed follow from behind and above.
  3. Orbit cam: free OrbitControls around the scene.
- On start: brief automated intro sweep that lands in ride cam.

### Interactivity (v1, complete list)
- Camera switching (1/2/3 and buttons)
- Pause/resume (Space)
- Speed multiplier 0.5x to 2x
- Hide UI (H) for clean screenshots
- Mute toggle (M)

### UI
- Minimal HUD: small corner cluster with title wordmark, camera mode indicator, speed readout.
- One-line key-hint strip that fades after a few seconds of inactivity and returns on input.
- Loading overlay resolving into a click-to-start title card. The click unlocks the AudioContext, fades the overlay, and runs the intro sweep.
- Styled HTML/CSS over the canvas. No UI framework. No filler copy.

### Audio
- Speed-reactive drone, pure WebAudio, no samples: layered detuned oscillators through a lowpass filter. Cart speed drives filter cutoff and a subtle pitch ride; filtered noise whoosh swells on dives; low rumble tied to banking. Never melodic. Mute toggle in HUD.

### Explicitly out of v1
- Mobile/touch support (page must not be broken on phones, but desktop is the target)
- Track regeneration or editing
- Photo mode and depth of field
- Multiple themes/palettes

## Constraints
- Dependencies: three (runtime), vite (dev). Nothing else. Bloom via three/addons EffectComposer + UnrealBloomPass. Audio via native WebAudio.
- 60fps on a typical laptop GPU.
- No em dashes anywhere: code, comments, UI copy, docs.
- Static build (vite build), deployable to Vercel with zero server config.
