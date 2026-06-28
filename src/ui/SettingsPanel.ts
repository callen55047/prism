import type { SceneManager } from '../core/SceneManager';
import type { Environment } from '../visuals/Environment';
import { TwoDVisualizer } from '../visuals/TwoDVisualizer';
import { PALETTES } from '../theme/palettes';

export interface SettingsPanelOptions {
  container: HTMLElement;
  sceneManager: SceneManager;
  environment: Environment;
  vizCanvas: HTMLCanvasElement;
  onPaletteChange: (index: number) => void;
}

export class SettingsPanel {
  private readonly sceneManager: SceneManager;
  private readonly environment: Environment;
  private readonly vizCanvas: HTMLCanvasElement;
  private readonly onPaletteChange: (index: number) => void;
  private collapsed = false;
  private vizEnabled = true;

  constructor(options: SettingsPanelOptions) {
    this.sceneManager = options.sceneManager;
    this.environment = options.environment;
    this.vizCanvas = options.vizCanvas;
    this.onPaletteChange = options.onPaletteChange;

    options.container.innerHTML = `
      <div class="settings-header">
        <span class="settings-title">Visual Settings</span>
        <button class="settings-toggle" id="settings-toggle" type="button" aria-label="Toggle settings">⚙</button>
      </div>

      <div class="settings-section">
        <div class="ctrl-label">Visualizer Modes</div>
        <div class="mode-toggles">
          <button class="toggle-btn active" id="viz-toggle" type="button">Visualizer</button>
        </div>
      </div>

      <div class="settings-section">
        <div class="ctrl-label">Label</div>
        <div class="settings-row">
          <label for="title-input">Title</label>
        </div>
        <input
          class="settings-text-input"
          id="title-input"
          type="text"
          value="PRISM"
          maxlength="48"
          autocomplete="off"
        />
        <div class="settings-row">
          <label for="subtitle-input">Subtitle</label>
        </div>
        <input
          class="settings-text-input"
          id="subtitle-input"
          type="text"
          value="audio visualizer"
          maxlength="72"
          autocomplete="off"
        />
      </div>

      <div class="settings-section">
        <div class="ctrl-label">Palette</div>
        <select id="palette-select">
          ${PALETTES.map((p, i) => `<option value="${i}">${p.name}</option>`).join('')}
        </select>
      </div>

      <div class="settings-section">
        <div class="settings-row">
          <label for="overlay-opacity">Overlay Opacity</label>
          <input type="range" id="overlay-opacity" min="0" max="1" step="0.01" value="0.5" />
        </div>
        <button class="file-btn" id="image-btn" type="button">Choose Background</button>
        <button class="file-btn" id="clear-image-btn" type="button">Clear Background</button>
        <input type="file" id="image-input" accept="image/*" />
      </div>
    `;

    this.bindEvents(options.container);
    this.applyInitialModes();
    this.setupAutoHide(options.container);
  }

  private bindEvents(container: HTMLElement): void {
    const vizToggle = container.querySelector<HTMLButtonElement>('#viz-toggle')!;
    const paletteSelect = container.querySelector<HTMLSelectElement>('#palette-select')!;
    const overlayOpacity = container.querySelector<HTMLInputElement>('#overlay-opacity')!;
    const imageInput = container.querySelector<HTMLInputElement>('#image-input')!;
    const imageBtn = container.querySelector<HTMLButtonElement>('#image-btn')!;
    const clearImageBtn = container.querySelector<HTMLButtonElement>('#clear-image-btn')!;
    const settingsToggle = container.querySelector<HTMLButtonElement>('#settings-toggle')!;
    const titleInput = container.querySelector<HTMLInputElement>('#title-input')!;
    const subtitleInput = container.querySelector<HTMLInputElement>('#subtitle-input')!;
    const vizTitle = document.getElementById('viz-title')!;
    const vizSubtitle = document.getElementById('viz-subtitle')!;

    vizToggle.addEventListener('click', () => {
      this.vizEnabled = !this.vizEnabled;
      vizToggle.classList.toggle('active', this.vizEnabled);
      this.syncVisualizerMode();
    });

    paletteSelect.addEventListener('change', () => {
      this.onPaletteChange(Number(paletteSelect.value));
    });

    overlayOpacity.addEventListener('input', () => {
      this.environment.setOverlayOpacity(Number(overlayOpacity.value));
    });

    imageBtn.addEventListener('click', () => imageInput.click());
    imageInput.addEventListener('change', (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) this.environment.setOverlayImage(file);
    });

    clearImageBtn.addEventListener('click', () => {
      this.environment.setOverlayImage(null);
      imageInput.value = '';
    });

    settingsToggle.addEventListener('click', () => {
      this.collapsed = !this.collapsed;
      container.classList.toggle('collapsed', this.collapsed);
    });

    titleInput.addEventListener('input', () => {
      vizTitle.textContent = titleInput.value || ' ';
    });

    subtitleInput.addEventListener('input', () => {
      vizSubtitle.textContent = subtitleInput.value || ' ';
    });
  }

  private setupAutoHide(container: HTMLElement): void {
    let hideTimer = 0;

    const show = () => {
      container.classList.remove('collapsed');
      this.collapsed = false;
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => {
        container.classList.add('collapsed');
        this.collapsed = true;
      }, 4000);
    };

    container.addEventListener('mouseenter', show);
    document.addEventListener('mousemove', (e) => {
      if (e.clientX > window.innerWidth - 300) {
        show();
      }
    });

    show();
  }

  private applyInitialModes(): void {
    this.syncVisualizerMode();
  }

  private syncVisualizerMode(): void {
    if (this.vizEnabled) {
      if (!this.sceneManager.hasModule('viz')) {
        this.sceneManager.addModule('viz', new TwoDVisualizer(this.vizCanvas));
      }
    } else {
      this.sceneManager.removeModule('viz');
    }
  }
}
