import type { AudioFrame } from '../core/types';

type ProgressListener = (current: number, duration: number) => void;
type StateListener = (isPlaying: boolean) => void;

const AUDIO_MIME_PREFIX = 'audio/';

export class AudioEngine {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private audioBuffer: AudioBuffer | null = null;
  private startTime = 0;
  private pauseOffset = 0;
  private isPlaying = false;
  private loopEnabled = false;
  private trackName = 'No file loaded';

  private progressListeners = new Set<ProgressListener>();
  private stateListeners = new Set<StateListener>();

  get buffer(): AudioBuffer | null {
    return this.audioBuffer;
  }

  get playing(): boolean {
    return this.isPlaying;
  }

  get loop(): boolean {
    return this.loopEnabled;
  }

  get name(): string {
    return this.trackName;
  }

  get analyserNode(): AnalyserNode | null {
    return this.analyser;
  }

  onProgress(listener: ProgressListener): () => void {
    this.progressListeners.add(listener);
    return () => this.progressListeners.delete(listener);
  }

  onStateChange(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  setLoop(enabled: boolean): void {
    this.loopEnabled = enabled;
    if (this.source) {
      this.source.loop = enabled;
    }
  }

  async loadFile(file: File): Promise<void> {
    if (!file.type.startsWith(AUDIO_MIME_PREFIX)) {
      throw new Error('Invalid audio file type');
    }

    this.initAudio();
    this.stopSource();
    this.isPlaying = false;
    this.pauseOffset = 0;
    this.notifyState();

    const arrayBuffer = await file.arrayBuffer();
    if (!this.audioCtx) return;

    this.audioBuffer = await this.audioCtx.decodeAudioData(arrayBuffer);
    this.trackName = file.name.replace(/\.[^.]+$/, '');
    this.notifyProgress(0, this.audioBuffer.duration);
  }

  async play(offset = this.pauseOffset): Promise<void> {
    if (!this.audioBuffer || !this.audioCtx) return;

    if (this.audioCtx.state === 'suspended') {
      await this.audioCtx.resume();
    }

    this.stopSource();

    this.source = this.audioCtx.createBufferSource();
    this.source.buffer = this.audioBuffer;
    this.source.loop = this.loopEnabled;
    this.source.connect(this.analyser!);
    this.source.start(0, offset);
    this.startTime = this.audioCtx.currentTime - offset;
    this.isPlaying = true;
    this.notifyState();

    this.source.onended = () => {
      if (!this.isPlaying || this.loopEnabled) return;
      this.isPlaying = false;
      this.pauseOffset = 0;
      this.notifyState();
      this.notifyProgress(0, this.audioBuffer?.duration ?? 0);
    };
  }

  pause(): void {
    if (!this.isPlaying || !this.audioCtx) return;
    this.pauseOffset = this.audioCtx.currentTime - this.startTime;
    this.stopSource();
    this.isPlaying = false;
    this.notifyState();
  }

  togglePlay(): void {
    if (!this.audioBuffer) return;
    if (this.isPlaying) {
      this.pause();
    } else {
      void this.play(this.pauseOffset);
    }
  }

  seek(seconds: number): void {
    if (!this.audioBuffer) return;
    const clamped = Math.max(0, Math.min(seconds, this.audioBuffer.duration));
    this.pauseOffset = clamped;
    if (this.isPlaying) {
      void this.play(clamped);
    } else {
      this.notifyProgress(clamped, this.audioBuffer.duration);
    }
  }

  updateProgress(): void {
    if (!this.audioCtx || !this.audioBuffer || !this.isPlaying) return;
    const elapsed = Math.min(
      this.audioCtx.currentTime - this.startTime,
      this.audioBuffer.duration,
    );
    this.notifyProgress(elapsed, this.audioBuffer.duration);
  }

  private initAudio(): void {
    if (this.audioCtx) return;
    const Ctx = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) {
      throw new Error('Web Audio API is not supported');
    }
    this.audioCtx = new Ctx();
    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.8;
    this.analyser.connect(this.audioCtx.destination);
  }

  private stopSource(): void {
    if (!this.source) return;
    try {
      this.source.stop();
    } catch {
      // Source may already be stopped.
    }
    this.source.disconnect();
    this.source = null;
  }

  private notifyProgress(current: number, duration: number): void {
    for (const listener of this.progressListeners) {
      listener(current, duration);
    }
  }

  private notifyState(): void {
    for (const listener of this.stateListeners) {
      listener(this.isPlaying);
    }
  }
}

export function createAudioAnalysis(analyser: AnalyserNode): {
  analyze: () => AudioFrame;
} {
  const freq = new Uint8Array(analyser.frequencyBinCount);
  const wave = new Uint8Array(analyser.fftSize);

  const analyze = (): AudioFrame => {
    analyser.getByteFrequencyData(freq);
    analyser.getByteTimeDomainData(wave);

    const bassEnd = Math.floor(freq.length * 0.1);
    const midEnd = Math.floor(freq.length * 0.5);

    let bassSum = 0;
    let midSum = 0;
    let trebleSum = 0;
    let total = 0;

    for (let i = 0; i < freq.length; i++) {
      const v = freq[i] / 255;
      total += v;
      if (i < bassEnd) bassSum += v;
      else if (i < midEnd) midSum += v;
      else trebleSum += v;
    }

    const bass = bassEnd > 0 ? bassSum / bassEnd : 0;
    const mid = midEnd > bassEnd ? midSum / (midEnd - bassEnd) : 0;
    const treble = freq.length > midEnd ? trebleSum / (freq.length - midEnd) : 0;
    const level = freq.length > 0 ? total / freq.length : 0;

    return {
      freq: new Uint8Array(freq),
      wave: new Uint8Array(wave),
      bass,
      mid,
      treble,
      level,
    };
  };

  return { analyze };
}
