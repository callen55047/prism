import './style.css';
import { SceneManager } from './core/SceneManager';
import { AudioEngine, createAudioAnalysis } from './audio/AudioEngine';
import { Environment } from './visuals/Environment';
import { Transport } from './ui/Transport';
import { SettingsPanel } from './ui/SettingsPanel';
import { DEFAULT_PALETTE, PALETTES } from './theme/palettes';

const container = document.getElementById('canvas-container')!;
const canvas = document.getElementById('three-canvas') as HTMLCanvasElement;
const vizCanvas = document.getElementById('viz-2d') as HTMLCanvasElement;
const controls = document.getElementById('controls')!;
const settingsEl = document.getElementById('settings-panel')!;
const overlayEl = document.getElementById('bg-image')!;
const dropOverlay = document.getElementById('drop-overlay')!;

const audioEngine = new AudioEngine();
const sceneManager = new SceneManager(container, canvas, DEFAULT_PALETTE);
const environment = new Environment(overlayEl);

sceneManager.addPersistent(environment);

environment.setOverlayOpacity(0.5);

let analysis: ReturnType<typeof createAudioAnalysis> | null = null;

sceneManager.setFrameProvider(() => {
  const analyser = audioEngine.analyserNode;
  if (!analyser) return null;
  if (!analysis) {
    analysis = createAudioAnalysis(analyser);
  }
  return analysis.analyze();
});

new SettingsPanel({
  container: settingsEl,
  sceneManager,
  environment,
  vizCanvas,
  onPaletteChange: (index) => {
    const palette = PALETTES[index] ?? DEFAULT_PALETTE;
    sceneManager.setPalette(palette);
    document.documentElement.style.setProperty('--accent', palette.primary);
    document.documentElement.style.setProperty('--accent-secondary', palette.secondary);
  },
});

const transport = new Transport(audioEngine, {
  container: controls,
  onFileDrop: () => {
    dropOverlay.classList.add('hidden');
  },
});

sceneManager.start();

const tick = () => {
  transport.tick();
  requestAnimationFrame(tick);
};
tick();
