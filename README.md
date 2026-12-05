# Sound to ink

A small, buildless, browser-local sound-driven ink study. No account, analytics, uploaded audio or external runtime dependencies.

## Run

`python3 -m http.server 8765`, then open http://localhost:8765. Microphone requires HTTPS or localhost and an explicit permission grant. WebGL 2 and EXT_color_buffer_float are required. Run numerical audio checks with `npm test`.

## Model

An original implementation of the Eulerian stable-fluids approach: semi-Lagrangian velocity advection and bounded error-corrected pigment advection with manual bilinear sampling, implicit velocity diffusion, 28 Jacobi pressure iterations and a pressure-gradient projection with closed boundaries. GPU half-float ping-pong buffers; fixed 1/60-second steps, capped catch-up. The velocity grid has 192 cells along its short axis; pigment has four times that resolution. Resizing resamples pigment and resets velocity. Viscosity controls diffusion and drag. Persistence controls pigment decay. Optical-density accumulation uses exponential absorption on a pale ground, not additive neon light.

Algorithm reference: [Mark Harris, GPU Gems chapter 38](https://developer.nvidia.com/gpugems/gpugems/part-vi-beyond-triangles/chapter-38-fast-fluid-dynamics-simulation-gpu). This is an artistic 2D approximation of ink carried by water, not a scientifically calibrated 3D ink or paper-capillary simulation. Vorticity confinement is a visual correction for grid dissipation.

## Sound relationship

A 4096-point Web Audio FFT integrates linear power in 30–250 Hz, 250–2500 Hz and 2500–14000 Hz bands. RMS loudness gates background noise and feeds pigment; fast attack and slower release preserve impulses without flicker. Positive loudness changes trigger bounded impulses with a refractory interval.

- Bass injects broad opposing jets / bulk momentum.
- Midrange injects tangential jets and raises vorticity confinement.
- Treble injects small, deterministic-random shear impulses / thin filaments.
- Silence adds no source force or pigment once the envelope releases. Existing flow decays naturally.

The three test tones run through the actual analyser, as do the synthesized 24-second study, uploaded tracks and microphone. The demo cycles bass, midrange, high-frequency noise, then all three. Output gain is reduced; microphone monitoring is always muted. Stop closes microphone tracks, disconnects sources, and releases local object URLs. Background tabs suspend audio and simulation. Clear removes all ink and momentum; playing sound will generate new ink. Pause freezes simulation, not sound.

## Verification

Unit tests check band isolation at 44.1 and 48 kHz, silence, bounds and microphone cleanup. Browser QA covers shader compilation, audio paths, source switching, pause/clear, resize and rendering. The `window.inkDiagnostics` getter exposes read-only state for test automation. Actual microphone hardware quality varies; a synthetic microphone can test permission and signal plumbing but not the room's acoustics.
