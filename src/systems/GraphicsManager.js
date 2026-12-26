import * as THREE from 'three';

export const GRAPHICS_PRESETS = {
  Low: {
    name: 'Low',
    pixelRatio: 0.85,
    shadows: false,
    shadowSize: 512,
    exposure: 1.0,
    fogDensity: 0.0052,
    rainCount: 250,
    maxParticles: 80,
    maxDecals: 12,
  },
  Medium: {
    name: 'Medium',
    pixelRatio: 1.0,
    shadows: true,
    shadowSize: 1024,
    exposure: 1.05,
    fogDensity: 0.0044,
    rainCount: 550,
    maxParticles: 150,
    maxDecals: 24,
  },
  High: {
    name: 'High',
    pixelRatio: 1.5,
    shadows: true,
    shadowSize: 2048,
    exposure: 1.1,
    fogDensity: 0.0038,
    rainCount: 900,
    maxParticles: 260,
    maxDecals: 36,
  },
  Ultra: {
    name: 'Ultra',
    pixelRatio: 2.0,
    shadows: true,
    shadowSize: 2048,
    exposure: 1.15,
    fogDensity: 0.0032,
    rainCount: 1200,
    maxParticles: 320,
    maxDecals: 48,
  },
  Cinematic: {
    name: 'Cinematic',
    pixelRatio: 2.0,
    shadows: true,
    shadowSize: 4096,
    exposure: 1.22,
    fogDensity: 0.0028,
    rainCount: 1400,
    maxParticles: 400,
    maxDecals: 48,
  },
};

export class GraphicsManager {
  constructor(renderer, scene, dirLight) {
    this.renderer = renderer;
    this.scene = scene;
    this.dirLight = dirLight;
    this.currentPreset = 'High';
    this.customSettings = { ...GRAPHICS_PRESETS.High };

    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this._buildProceduralEnvMap();
    this.applyPreset('High');
  }

  _buildProceduralEnvMap() {
    // Lightweight procedural sky-ground equirectangular reflection texture for PBR metals/glass/water
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, '#1d4ed8');
    grad.addColorStop(0.45, '#7dd3fc');
    grad.addColorStop(0.5, '#fef3c7');
    grad.addColorStop(0.55, '#1e293b');
    grad.addColorStop(1.0, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);

    const tex = new THREE.CanvasTexture(canvas);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    this.scene.environment = tex;
  }

  applyPreset(name) {
    const preset = GRAPHICS_PRESETS[name] || GRAPHICS_PRESETS.High;
    this.currentPreset = name;
    this.customSettings = { ...preset };

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatio));
    this.renderer.shadowMap.enabled = preset.shadows;
    this.renderer.toneMappingExposure = preset.exposure;

    if (this.dirLight) {
      this.dirLight.castShadow = preset.shadows;
      if (this.dirLight.shadow.mapSize.width !== preset.shadowSize) {
        this.dirLight.shadow.mapSize.set(preset.shadowSize, preset.shadowSize);
        if (this.dirLight.shadow.map) {
          this.dirLight.shadow.map.dispose();
          this.dirLight.shadow.map = null;
        }
      }
    }

    if (this.scene.fog) {
      this.scene.fog.density = preset.fogDensity;
    }
    return this.customSettings;
  }
}
