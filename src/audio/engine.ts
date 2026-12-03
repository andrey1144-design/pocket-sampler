import { AudioEngine } from './AudioEngine';

export { PAD_COUNT } from './AudioEngine';
export type { SampleInfo } from './AudioEngine';

// One engine for the whole app.
export const engine = new AudioEngine();
