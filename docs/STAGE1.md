# Pocket Sampler — Stage 1 (pads)

## Implemented
- 4×4 grid of 16 touch pads (pad 1 bottom-left), dark theme, bottom navigation (Pads / Samples)
- PLAY / LOAD mode switch; LOAD: tap a pad, pick one or several audio files (several files fill the next pads)
- Samples tab: list of the 16 slots with Play / Replace / Load / Clear
- Audio engine (src/audio/AudioEngine.ts), independent of React: decode, assign, polyphonic playback,
  retrigger of the same pad restarts it with a 10 ms fade
- iOS audio unlock on first touch; silent-switch bypass via navigator.audioSession (fallback: silent <audio>)
- Samples saved in IndexedDB (src/storage/sampleStore.ts) and restored on launch
- PWA files: manifest, icons, minimal service worker (network first, cache fallback)

## Tested without a device
- Engine logic with a fake Web Audio (polyphony, retrigger, clear, decode errors): passed
- Strict TypeScript check of src/audio and src/storage: passed

## NOT verified yet (needs the iPhone)
- Real sound on iPhone, latency, silent-switch behaviour
- File picker with audio from the Files app
- Multi-touch with 3+ fingers
- Samples surviving app restart; offline launch; home-screen install
- Type check of React files and the Vite build (runs on GitHub Actions)

## Not in this stage
Recording, waveform, slicing, reverse/pitch, sequencer, effects, project save, WAV export.
