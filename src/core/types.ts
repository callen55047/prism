import type * as THREE from 'three';

export interface AudioFrame {
  freq: Uint8Array;
  wave: Uint8Array;
  bass: number;
  mid: number;
  treble: number;
  level: number;
}

export interface Palette {
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  sun: string;
  grid: string;
}

export interface VisualModule {
  init(scene: THREE.Scene): void;
  update(frame: AudioFrame, dt: number): void;
  setPalette(palette: Palette): void;
  dispose(): void;
}

export interface PersistentVisual {
  init(scene: THREE.Scene): void;
  update(frame: AudioFrame, dt: number): void;
  setPalette(palette: Palette): void;
  dispose(): void;
}
