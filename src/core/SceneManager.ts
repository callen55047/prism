import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import type { AudioFrame, Palette, PersistentVisual, VisualModule } from './types';

export class SceneManager {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  readonly composer: EffectComposer;

  private readonly container: HTMLElement;
  private readonly modules = new Map<string, VisualModule>();
  private readonly persistent: PersistentVisual[] = [];
  private palette: Palette;
  private timer = new THREE.Timer();
  private animationId = 0;
  private getFrame: (() => AudioFrame | null) | null = null;

  constructor(container: HTMLElement, canvas: HTMLCanvasElement, palette: Palette) {
    this.container = container;
    this.palette = palette;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0a0014, 0.008);

    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 1000);
    this.camera.position.set(0, 18, 52);
    this.camera.lookAt(0, 4, 0);

    this.composer = new EffectComposer(this.renderer);
    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(container.clientWidth, container.clientHeight),
      0.85,
      0.4,
      0.15,
    );
    this.composer.addPass(bloomPass);
    this.composer.addPass(new OutputPass());

    this.resize();
    window.addEventListener('resize', this.resize);
    this.timer.connect(document);
  }

  addPersistent(visual: PersistentVisual): void {
    visual.init(this.scene);
    visual.setPalette(this.palette);
    this.persistent.push(visual);
  }

  addModule(id: string, module: VisualModule): void {
    if (this.modules.has(id)) return;
    module.init(this.scene);
    module.setPalette(this.palette);
    this.modules.set(id, module);
  }

  removeModule(id: string): void {
    const module = this.modules.get(id);
    if (!module) return;
    module.dispose();
    this.modules.delete(id);
  }

  hasModule(id: string): boolean {
    return this.modules.has(id);
  }

  setPalette(palette: Palette): void {
    this.palette = palette;
    for (const visual of this.persistent) {
      visual.setPalette(palette);
    }
    for (const module of this.modules.values()) {
      module.setPalette(palette);
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(palette.background);
    }
  }

  setFrameProvider(provider: () => AudioFrame | null): void {
    this.getFrame = provider;
  }

  start(): void {
    const animate = (timestamp: number) => {
      this.animationId = requestAnimationFrame(animate);
      this.timer.update(timestamp);
      const dt = this.timer.getDelta();
      const frame = this.getFrame?.() ?? null;
      const emptyFrame: AudioFrame = {
        freq: new Uint8Array(0),
        wave: new Uint8Array(0),
        bass: 0,
        mid: 0,
        treble: 0,
        level: 0,
      };
      const activeFrame = frame ?? emptyFrame;

      for (const visual of this.persistent) {
        visual.update(activeFrame, dt);
      }
      for (const module of this.modules.values()) {
        module.update(activeFrame, dt);
      }

      const t = performance.now() * 0.0004;
      this.camera.position.x = Math.sin(t * 0.3) * 1.5;
      this.camera.lookAt(0, 4, 0);

      this.composer.render();
    };
    this.animationId = requestAnimationFrame(animate);
  }

  stop(): void {
    cancelAnimationFrame(this.animationId);
    window.removeEventListener('resize', this.resize);
    this.timer.disconnect();
    for (const module of this.modules.values()) {
      module.dispose();
    }
    for (const visual of this.persistent) {
      visual.dispose();
    }
    this.modules.clear();
    this.persistent.length = 0;
    this.renderer.dispose();
  }

  private resize = (): void => {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };
}
