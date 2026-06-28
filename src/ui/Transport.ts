import { AudioEngine } from '../audio/AudioEngine';

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export interface TransportOptions {
  container: HTMLElement;
  onFileDrop: (file: File) => void;
}

export class Transport {
  private readonly engine: AudioEngine;
  private readonly onFileDrop: (file: File) => void;
  private playBtn: HTMLButtonElement;
  private playIcon: SVGSVGElement;
  private progressFill: HTMLDivElement;
  private timeDisplay: HTMLDivElement;
  private trackName: HTMLDivElement;
  private loopBtn: HTMLButtonElement;
  private audioInput: HTMLInputElement;

  constructor(engine: AudioEngine, options: TransportOptions) {
    this.engine = engine;
    this.onFileDrop = options.onFileDrop;

    options.container.innerHTML = `
      <button class="play-btn" id="play-btn" type="button" disabled aria-label="Play">
        <svg id="play-icon" viewBox="0 0 24 24"><polygon points="5,3 19,12 5,21"/></svg>
      </button>

      <div class="ctrl-group">
        <div class="ctrl-label">Track</div>
        <div id="track-name">No file loaded</div>
      </div>

      <div id="progress-wrap">
        <div id="progress-bar" role="slider" aria-label="Seek" aria-valuemin="0" aria-valuemax="100">
          <div id="progress-fill"></div>
        </div>
        <div id="time-display">0:00 / 0:00</div>
      </div>

      <div class="ctrl-group">
        <div class="ctrl-label">Audio</div>
        <button class="file-btn" id="audio-btn" type="button">Choose Audio</button>
        <input type="file" id="audio-input" accept="audio/*" />
      </div>

      <button class="toggle-btn" id="loop-btn" type="button" title="Loop">Loop</button>
    `;

    this.playBtn = options.container.querySelector('#play-btn')!;
    this.playIcon = options.container.querySelector('#play-icon')!;
    this.progressFill = options.container.querySelector('#progress-fill')!;
    this.timeDisplay = options.container.querySelector('#time-display')!;
    this.trackName = options.container.querySelector('#track-name')!;
    this.loopBtn = options.container.querySelector('#loop-btn')!;
    this.audioInput = options.container.querySelector('#audio-input')!;

    this.bindEvents();
    this.engine.onProgress((current, duration) => this.updateProgress(current, duration));
    this.engine.onStateChange((playing) => this.updatePlayIcon(playing));
  }

  private bindEvents(): void {
    this.playBtn.addEventListener('click', () => {
      void this.engine.togglePlay();
    });

    this.loopBtn.addEventListener('click', () => {
      const next = !this.engine.loop;
      this.engine.setLoop(next);
      this.loopBtn.classList.toggle('active', next);
    });

    optionsContainerClick(this.audioInput);
    this.audioInput.addEventListener('change', (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) void this.handleAudioFile(file);
    });

    const progressBar = document.getElementById('progress-bar')!;
    progressBar.addEventListener('click', (e) => {
      const buffer = this.engine.buffer;
      if (!buffer) return;
      const rect = progressBar.getBoundingClientRect();
      const pct = (e.clientX - rect.left) / rect.width;
      this.engine.seek(pct * buffer.duration);
    });

    document.addEventListener('dragover', (e) => {
      e.preventDefault();
    });

    document.addEventListener('drop', (e) => {
      e.preventDefault();
      const file = e.dataTransfer?.files[0];
      if (file?.type.startsWith('audio/')) {
        void this.handleAudioFile(file);
      }
    });
  }

  private async handleAudioFile(file: File): Promise<void> {
    try {
      await this.engine.loadFile(file);
      this.trackName.textContent = this.engine.name;
      this.playBtn.disabled = false;
      this.onFileDrop(file);
      await this.engine.play(0);
    } catch (error) {
      console.error('Failed to load audio:', error);
    }
  }

  private updatePlayIcon(playing: boolean): void {
    if (playing) {
      this.playIcon.innerHTML =
        '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>';
    } else {
      this.playIcon.innerHTML = '<polygon points="5,3 19,12 5,21"/>';
    }
  }

  private updateProgress(current: number, duration: number): void {
    const pct = duration > 0 ? (current / duration) * 100 : 0;
    this.progressFill.style.width = `${pct}%`;
    this.timeDisplay.textContent = `${formatTime(current)} / ${formatTime(duration)}`;
  }

  tick(): void {
    this.engine.updateProgress();
  }
}

function optionsContainerClick(audioInput: HTMLInputElement): void {
  const audioBtn = document.getElementById('audio-btn');
  audioBtn?.addEventListener('click', () => audioInput.click());
}
