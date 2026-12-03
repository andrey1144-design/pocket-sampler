// Audio engine. No React in here: the UI only calls these methods.

export const PAD_COUNT = 16;

export interface SampleInfo {
  name: string;
  duration: number; // seconds
}

interface Voice {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

type NavigatorWithAudioSession = Navigator & { audioSession?: { type: string } };

// 0.1 s of silence as a WAV blob. Used only as a fallback to bypass the iPhone silent switch.
function makeSilentWavUrl(): string {
  const sampleRate = 8000;
  const samples = 800;
  const buf = new ArrayBuffer(44 + samples * 2);
  const v = new DataView(buf);
  const text = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(offset + i, s.charCodeAt(i));
  };
  text(0, 'RIFF');
  v.setUint32(4, 36 + samples * 2, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  text(36, 'data');
  v.setUint32(40, samples * 2, true);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private buffers: (AudioBuffer | null)[] = Array.from({ length: PAD_COUNT }, () => null);
  private names: string[] = Array.from({ length: PAD_COUNT }, () => '');
  private voices: Voice[][] = Array.from({ length: PAD_COUNT }, () => []);
  private silentEl: HTMLAudioElement | null = null;

  private getContext(): AudioContext {
    if (!this.ctx) {
      const w = window as unknown as {
        AudioContext?: typeof AudioContext;
        webkitAudioContext?: typeof AudioContext;
      };
      const Ctor = w.AudioContext ?? w.webkitAudioContext;
      if (!Ctor) throw new Error('Web Audio API is not supported in this browser');
      this.ctx = new Ctor({ latencyHint: 'interactive' });
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  /** Must be called from a touch/click handler. iOS keeps audio locked until then. */
  unlock(): void {
    const ctx = this.getContext();
    if (ctx.state !== 'running') {
      ctx.resume().catch(() => {});
    }
    // Make audio play even when the iPhone silent switch is on.
    const nav = navigator as NavigatorWithAudioSession;
    if (nav.audioSession) {
      try {
        nav.audioSession.type = 'playback';
      } catch {
        /* ignore */
      }
    } else {
      if (!this.silentEl) {
        const el = new Audio(makeSilentWavUrl());
        el.loop = true;
        el.setAttribute('playsinline', '');
        this.silentEl = el;
      }
      this.silentEl.play().catch(() => {});
    }
  }

  /** Decode file bytes (WAV, MP3, M4A... whatever the browser supports). The passed buffer gets consumed. */
  decode(data: ArrayBuffer): Promise<AudioBuffer> {
    const ctx = this.getContext();
    return new Promise<AudioBuffer>((resolve, reject) => {
      const p = ctx.decodeAudioData(
        data,
        (b) => resolve(b),
        (e) => reject(e ?? new Error('Could not decode audio'))
      ) as Promise<AudioBuffer> | undefined;
      // Modern browsers also return a promise; swallow it here, the callbacks above report the result.
      p?.catch(() => {});
    });
  }

  setSample(index: number, buffer: AudioBuffer, name: string): void {
    this.fadeOutVoices(index);
    this.buffers[index] = buffer;
    this.names[index] = name;
  }

  clearSample(index: number): void {
    this.fadeOutVoices(index);
    this.buffers[index] = null;
    this.names[index] = '';
  }

  getInfo(index: number): SampleInfo | null {
    const b = this.buffers[index];
    if (!b) return null;
    return { name: this.names[index], duration: b.duration };
  }

  getAllInfo(): (SampleInfo | null)[] {
    return Array.from({ length: PAD_COUNT }, (_, i) => this.getInfo(i));
  }

  /** Start the pad's sample. Several pads can sound at once; hitting the same pad again restarts it. */
  trigger(index: number): boolean {
    const buffer = this.buffers[index];
    if (!buffer) return false;
    const ctx = this.getContext();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});

    this.fadeOutVoices(index);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    source.connect(gain);
    gain.connect(this.master as GainNode);

    const voice: Voice = { source, gain };
    source.onended = () => {
      const list = this.voices[index];
      const at = list.indexOf(voice);
      if (at >= 0) list.splice(at, 1);
      try {
        source.disconnect();
        gain.disconnect();
      } catch {
        /* already disconnected */
      }
    };
    this.voices[index].push(voice);
    source.start(ctx.currentTime);
    return true;
  }

  // Short fade so cutting a sound does not click.
  private fadeOutVoices(index: number): void {
    const list = this.voices[index];
    if (list.length === 0 || !this.ctx) return;
    const now = this.ctx.currentTime;
    for (const v of list) {
      try {
        v.gain.gain.cancelScheduledValues(now);
        v.gain.gain.setValueAtTime(v.gain.gain.value, now);
        v.gain.gain.linearRampToValueAtTime(0, now + 0.01);
        v.source.stop(now + 0.015);
      } catch {
        /* voice already finished */
      }
    }
  }
}
