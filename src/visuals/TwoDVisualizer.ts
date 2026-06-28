import type * as THREE from 'three';
import type { AudioFrame, Palette, VisualModule } from '../core/types';

const BAR_COUNT = 64;

export class TwoDVisualizer implements VisualModule {
  private readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null = null;
  private palette: Palette | null = null;
  private enabled = true;
  private resizeObserver: ResizeObserver | null = null;
  private barHeights = new Float32Array(BAR_COUNT);
  private waveBuffer = new Float32Array(0);

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
  }

  init(_scene: THREE.Scene): void {
    this.ctx = this.canvas.getContext('2d');
    this.resize();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.canvas.parentElement ?? this.canvas);
  }

  update(frame: AudioFrame, _dt: number): void {
    if (!this.ctx || !this.enabled) return;

    const { width, height } = this.canvas;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, width, height);

    const hasAudio = frame.freq.length > 0 && frame.level > 0.001;
    const barAreaHeight = height * 0.55;
    const waveCenterY = height * 0.72;

    this.drawBars(ctx, frame, width, height, barAreaHeight, hasAudio);
    this.drawWave(ctx, frame, width, waveCenterY, hasAudio);
  }

  setPalette(palette: Palette): void {
    this.palette = palette;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled && this.ctx) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  dispose(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    if (this.ctx) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    this.ctx = null;
  }

  private resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio, 2);
    this.canvas.width = Math.floor(rect.width * dpr);
    this.canvas.height = Math.floor(rect.height * dpr);
    if (this.ctx) {
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  private drawBars(
    ctx: CanvasRenderingContext2D,
    frame: AudioFrame,
    width: number,
    height: number,
    barAreaHeight: number,
    hasAudio: boolean,
  ): void {
    const primary = this.palette?.primary ?? '#ff2d95';
    const secondary = this.palette?.secondary ?? '#00f0ff';
    const barWidth = width / BAR_COUNT;
    const drawWidth = Math.max(1.5, barWidth * 0.25);

    for (let i = 0; i < BAR_COUNT; i++) {
      const bin = Math.min(i, frame.freq.length - 1);
      const raw = hasAudio && frame.freq.length > 0 ? frame.freq[bin] / 255 : 0;
      const target = raw * barAreaHeight;
      this.barHeights[i] += (target - this.barHeights[i]) * 0.18;

      const barH = Math.max(2, this.barHeights[i]);
      const x = i * barWidth + (barWidth - drawWidth) / 2;
      const y = height - barH;

      const gradient = ctx.createLinearGradient(x, y, x, height);
      gradient.addColorStop(0, secondary);
      gradient.addColorStop(1, primary);

      ctx.fillStyle = gradient;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x, y, drawWidth, barH);
    }

    ctx.globalAlpha = 1;
  }

  private drawWave(
    ctx: CanvasRenderingContext2D,
    frame: AudioFrame,
    width: number,
    centerY: number,
    hasAudio: boolean,
  ): void {
    const wave = frame.wave;
    if (wave.length === 0) return;

    if (this.waveBuffer.length !== wave.length) {
      this.waveBuffer = new Float32Array(wave.length);
      for (let i = 0; i < wave.length; i++) {
        this.waveBuffer[i] = wave[i];
      }
    }

    const accent = this.palette?.accent ?? '#ff6b35';
    const amplitude = hasAudio ? 28 + frame.level * 40 : 8;

    ctx.beginPath();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 12;
    ctx.globalAlpha = 0.9;

    const step = width / (wave.length - 1);
    for (let i = 0; i < wave.length; i++) {
      this.waveBuffer[i] += (wave[i] - this.waveBuffer[i]) * 0.1;
      const normalized = (this.waveBuffer[i] - 128) / 128;
      const x = i * step;
      const y = centerY + normalized * amplitude;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }

    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}
