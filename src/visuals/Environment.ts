import * as THREE from 'three';
import type { AudioFrame, Palette, PersistentVisual } from '../core/types';

const SKY_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAGMENT = /* glsl */ `
  uniform vec3 topColor;
  uniform vec3 bottomColor;
  uniform vec3 sunColor;
  varying vec2 vUv;

  void main() {
    float h = vUv.y;
    vec3 sky = mix(bottomColor, topColor, pow(h, 0.6));

    vec2 sunCenter = vec2(0.5, 0.72);
    float dist = distance(vUv, sunCenter);
    float sun = smoothstep(0.18, 0.0, dist);
    float glow = smoothstep(0.35, 0.0, dist) * 0.5;
    sky += sunColor * (sun + glow);

    float horizon = smoothstep(0.35, 0.42, h);
    sky = mix(sky, bottomColor, horizon * 0.3);

    gl_FragColor = vec4(sky, 1.0);
  }
`;

const GRID_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GRID_FRAGMENT = /* glsl */ `
  uniform float time;
  uniform vec3 gridColor;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv * vec2(40.0, 20.0);
    uv.y -= time * 2.0;

    vec2 grid = abs(fract(uv - 0.5) - 0.5) / fwidth(uv);
    float line = min(grid.x, grid.y);
    float alpha = 1.0 - min(line, 1.0);
    alpha *= smoothstep(1.0, 0.0, vUv.y) * 0.85;

    gl_FragColor = vec4(gridColor, alpha * 0.6);
  }
`;

const SUN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SUN_FRAGMENT = /* glsl */ `
  uniform float time;
  uniform vec3 sunColor;
  varying vec2 vUv;

  void main() {
    vec2 centered = vUv - 0.5;
    float dist = length(centered) * 2.0;
    if (dist > 1.0) discard;

    vec3 color = sunColor;

    float stripeZone = 1.0 - smoothstep(0.58, 0.62, vUv.y);
    float warpedY = pow(max(vUv.y, 0.001), 2.0);
    warpedY += time * 2.0;

    float stripeCoord = warpedY * 30.0;
    float stripe = abs(fract(stripeCoord - 0.5) - 0.5) / fwidth(stripeCoord);
    float line = 1.0 - min(stripe, 1.0);
    color = mix(color * 0.15, color, 1.0 - line * stripeZone);

    gl_FragColor = vec4(color, 1.0);
  }
`;

const GLOW_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const GLOW_FRAGMENT = /* glsl */ `
  uniform vec3 glowColor;
  varying vec2 vUv;

  void main() {
    vec2 centered = vUv - 0.5;
    float dist = length(centered) * 2.0;
    float alpha = pow(max(1.0 - dist, 0.0), 2.5);
    gl_FragColor = vec4(glowColor, alpha);
  }
`;

export class Environment implements PersistentVisual {
  private skyMesh: THREE.Mesh | null = null;
  private gridMesh: THREE.Mesh | null = null;
  private sunMesh: THREE.Mesh | null = null;
  private glowMesh: THREE.Mesh | null = null;
  private skyMaterial: THREE.ShaderMaterial | null = null;
  private gridMaterial: THREE.ShaderMaterial | null = null;
  private sunShaderMaterial: THREE.ShaderMaterial | null = null;
  private glowMaterial: THREE.ShaderMaterial | null = null;
  private overlayEl: HTMLElement | null = null;
  private overlayUrl: string | null = null;
  private overlayOpacity = 0.5;

  constructor(overlayEl: HTMLElement) {
    this.overlayEl = overlayEl;
  }

  init(scene: THREE.Scene): void {
    const skyGeo = new THREE.SphereGeometry(400, 32, 16);
    this.skyMaterial = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color('#1a0033') },
        bottomColor: { value: new THREE.Color('#0a0014') },
        sunColor: { value: new THREE.Color('#ff6b35') },
      },
      vertexShader: SKY_VERTEX,
      fragmentShader: SKY_FRAGMENT,
      side: THREE.BackSide,
      depthWrite: false,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, this.skyMaterial);
    scene.add(this.skyMesh);

    const glowGeo = new THREE.CircleGeometry(30, 64);
    this.glowMaterial = new THREE.ShaderMaterial({
      uniforms: {
        glowColor: { value: new THREE.Color('#ff6b35') },
      },
      vertexShader: GLOW_VERTEX,
      fragmentShader: GLOW_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.glowMesh = new THREE.Mesh(glowGeo, this.glowMaterial);
    this.glowMesh.position.set(0, 28, -80.1);
    scene.add(this.glowMesh);

    const sunGeo = new THREE.CircleGeometry(12, 64);
    this.sunShaderMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        sunColor: { value: new THREE.Color('#ff6b35') },
      },
      vertexShader: SUN_VERTEX,
      fragmentShader: SUN_FRAGMENT,
    });
    this.sunMesh = new THREE.Mesh(sunGeo, this.sunShaderMaterial);
    this.sunMesh.position.set(0, 28, -80);
    scene.add(this.sunMesh);

    const gridGeo = new THREE.PlaneGeometry(200, 120);
    this.gridMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        gridColor: { value: new THREE.Color('#ff2d95') },
      },
      vertexShader: GRID_VERTEX,
      fragmentShader: GRID_FRAGMENT,
      transparent: true,
      depthWrite: false,
    });
    this.gridMesh = new THREE.Mesh(gridGeo, this.gridMaterial);
    this.gridMesh.rotation.x = -Math.PI / 2;
    this.gridMesh.position.y = -0.02;
    scene.add(this.gridMesh);

    const ambient = new THREE.AmbientLight(0xffffff, 0.25);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xff2d95, 0.8);
    keyLight.position.set(0, 30, 20);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x00f0ff, 0.4);
    rimLight.position.set(-20, 5, -10);
    scene.add(rimLight);
  }

  update(_frame: AudioFrame, dt: number): void {
    if (this.gridMaterial) {
      this.gridMaterial.uniforms.time.value += dt;
    }
    if (this.sunShaderMaterial) {
      this.sunShaderMaterial.uniforms.time.value += dt;
    }
  }

  setPalette(palette: Palette): void {
    if (this.skyMaterial) {
      this.skyMaterial.uniforms.topColor.value.set(palette.accent);
      this.skyMaterial.uniforms.bottomColor.value.set(palette.background);
      this.skyMaterial.uniforms.sunColor.value.set(palette.sun);
    }
    if (this.gridMaterial) {
      this.gridMaterial.uniforms.gridColor.value.set(palette.grid);
    }
    if (this.sunShaderMaterial) {
      this.sunShaderMaterial.uniforms.sunColor.value.set(palette.sun);
    }
    if (this.glowMaterial) {
      this.glowMaterial.uniforms.glowColor.value.set(palette.sun);
    }
  }

  setOverlayOpacity(opacity: number): void {
    this.overlayOpacity = opacity;
    if (!this.overlayEl) return;
    this.overlayEl.style.setProperty('--overlay-opacity', String(opacity));
    if (this.overlayEl.classList.contains('loaded')) {
      this.overlayEl.style.opacity = String(opacity);
    }
  }

  private isImageFile(file: File): boolean {
    if (file.type.startsWith('image/')) return true;
    return /\.(jpe?g|png|gif|webp|bmp|svg|avif)$/i.test(file.name);
  }

  setOverlayImage(file: File | null): void {
    if (!this.overlayEl) return;

    if (this.overlayUrl) {
      URL.revokeObjectURL(this.overlayUrl);
      this.overlayUrl = null;
    }

    if (!file) {
      this.overlayEl.style.backgroundImage = '';
      this.overlayEl.style.opacity = '0';
      this.overlayEl.classList.remove('loaded');
      return;
    }

    if (!this.isImageFile(file)) {
      return;
    }

    this.overlayUrl = URL.createObjectURL(file);
    this.overlayEl.style.backgroundImage = `url("${this.overlayUrl}")`;
    this.overlayEl.classList.add('loaded');
    this.overlayEl.style.opacity = String(this.overlayOpacity);
    this.overlayEl.style.setProperty('--overlay-opacity', String(this.overlayOpacity));
  }

  dispose(): void {
    this.skyMesh?.geometry.dispose();
    this.skyMaterial?.dispose();
    this.gridMesh?.geometry.dispose();
    this.gridMaterial?.dispose();
    this.sunMesh?.geometry.dispose();
    this.sunShaderMaterial?.dispose();
    this.glowMesh?.geometry.dispose();
    this.glowMaterial?.dispose();
    if (this.overlayUrl) {
      URL.revokeObjectURL(this.overlayUrl);
    }
  }
}
