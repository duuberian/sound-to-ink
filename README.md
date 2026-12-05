# Sound to ink — a living score

A local musical sketchbook: one moving ink thread on subtly grained paper. Touch/drag to play melody (upper third), harmony (middle), or bass (lower third); horizontal position chooses notes. Keyboard: focus the canvas, arrows choose position/voice, Space plays.

Notes are quantized to a 96 BPM pulse. A C / Am / F / G progression and compatible pentatonic note choices constrain the composition. Web Audio synthesis uses filtered oscillators with soft envelopes, not the old fixed demonstration loop. Branches grow from and rejoin the main spine; pitch determines their direction, voice/velocity their weight and note duration their length. Marks age out rather than filling the canvas.

## Recording

Record starts a fresh timeline. Play the paper, then Stop recording. Replay reconstructs the same musical events and deterministic drawing. Save song downloads a local JSON score; Open song loads it. Export audio renders a mono 44.1 kHz WAV locally. Maximum recording length: about ten minutes. Recording captures the instrument, **not a microphone or an imported audio track**. The drawing is deterministic in normalized coordinates, not a video recording; resizing changes the layout.

Play/Pause stops the timeline and audio together. Leaving the tab pauses it. No accounts, analytics or uploads. No external runtime dependencies; Canvas 2D and Web Audio required. This iteration is a connected generative drawing, not a fluid simulation. The earlier fluid/audio research modules remain in the repository but are not loaded by the instrument.

## Run / verify

`python3 -m http.server 8765`

`npm test` — score structure, timing, topology and retained audio unit tests.

`npm run test:browser` — Chromium interaction checks: recording, pause, event-exact replay, JSON save/load and invalid input, WAV export, mobile layout and JS errors. Set `TEST_URL` to check a deployed copy. Old browser/physics scripts describe the previous fluid prototype and are no longer the active UI suite.
