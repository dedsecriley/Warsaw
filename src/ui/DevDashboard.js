import * as THREE from 'three';

export class DevDashboard {
  constructor({ assetManager, graphics, injury, audio, renderer }) {
    this.assetManager = assetManager;
    this.graphics = graphics;
    this.injury = injury;
    this.audio = audio;
    this.renderer = renderer;

    this.root = document.getElementById('dev-dashboard');
    this.assetListEl = document.getElementById('dev-asset-list');
    this.assetMetaEl = document.getElementById('dev-asset-meta');
    this.categoryEl = document.getElementById('dev-asset-cat');
    this.presetSelectEl = document.getElementById('dev-gfx-preset');
    this.bloodBtnEl = document.getElementById('dev-blood-btn');
    this.injuryEl = document.getElementById('dev-injury-log');
    this.profilerEl = document.getElementById('dev-profiler');
    this.previewCanvas = document.getElementById('dev-preview-canvas');

    this.isOpen = false;
    this.previewScene = null;
    this.previewCam = null;
    this.previewRenderer = null;
    this.previewObj = null;

    this._bindEvents();
  }

  _bindEvents() {
    document.getElementById('btn-dev-tools')?.addEventListener('click', () => this.toggle());
    document.getElementById('btn-close-dev')?.addEventListener('click', () => this.toggle(false));

    this.categoryEl?.addEventListener('change', () => this.renderAssetList());
    this.presetSelectEl?.addEventListener('change', (e) => {
      this.graphics.applyPreset(e.target.value);
    });
    this.bloodBtnEl?.addEventListener('click', () => {
      const m = this.injury.cycleBloodMode();
      this.bloodBtnEl.textContent = `Blood FX: ${m.toUpperCase()}`;
    });
  }

  toggle(forceState = null) {
    this.isOpen = forceState !== null ? forceState : !this.isOpen;
    this.root.classList.toggle('hidden', !this.isOpen);
    if (this.isOpen) {
      if (document.pointerLockElement) document.exitPointerLock?.();
      this._initPreviewRenderer();
      this.renderAssetList();
      this.updateLivePanels(60);
    }
  }

  _initPreviewRenderer() {
    if (this.previewRenderer || !this.previewCanvas) return;
    this.previewRenderer = new THREE.WebGLRenderer({ canvas: this.previewCanvas, antialias: true, alpha: true });
    this.previewRenderer.setSize(260, 190);
    this.previewScene = new THREE.Scene();
    this.previewScene.add(new THREE.HemisphereLight(0xffffff, 0x334155, 1.2));
    const dl = new THREE.DirectionalLight(0xffffff, 1.4);
    dl.position.set(3, 5, 4);
    this.previewScene.add(dl);
    this.previewCam = new THREE.PerspectiveCamera(45, 260 / 190, 0.1, 100);
    this.previewCam.position.set(0, 1.4, 3.8);
    this.previewCam.lookAt(0, 0.8, 0);
  }

  renderAssetList() {
    if (!this.assetListEl) return;
    const cat = this.categoryEl?.value || 'ALL';
    const items = cat === 'ALL' ? this.assetManager.registry : this.assetManager.getByCategory(cat);
    this.assetListEl.innerHTML = '';

    for (const item of items.slice(0, 80)) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dev-asset-item';
      btn.textContent = `[${item.format}] ${item.name}`;
      btn.addEventListener('click', () => this.selectAsset(item));
      this.assetListEl.appendChild(btn);
    }
  }

  async selectAsset(item) {
    if (this.assetMetaEl) {
      this.assetMetaEl.innerHTML = `
        <b>${item.name}</b> (${item.format})<br/>
        Category: ${item.category}<br/>
        License: ${item.license}<br/>
        Physics: ${item.physicsType} • Scale: ${item.targetHeightMeters}m<br/>
        Est. Memory: ${item.estimatedMemoryKB} KB<br/>
        Platforms: ${item.platformCompatibility.join(', ')}
      `;
    }

    if (item.format === 'OGG') {
      this.audio?.unlock?.();
      this.audio?._playSample?.(`${item.name}.ogg`, 0.7, 0);
      return;
    }

    const model = await this.assetManager.loadModel(item);
    if (model && this.previewScene) {
      if (this.previewObj) this.previewScene.remove(this.previewObj);
      this.previewObj = model;
      const box = new THREE.Box3().setFromObject(model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z, 0.5);
      this.previewCam.position.set(0, maxDim * 0.65, maxDim * 2.1);
      this.previewCam.lookAt(0, maxDim * 0.45, 0);
      this.previewScene.add(model);
    }
  }

  updateLivePanels(fps) {
    if (!this.isOpen) return;

    if (this.previewRenderer && this.previewScene && this.previewCam) {
      if (this.previewObj) this.previewObj.rotation.y += 0.015;
      this.previewRenderer.render(this.previewScene, this.previewCam);
    }

    if (this.profilerEl && this.renderer) {
      const info = this.renderer.info;
      this.profilerEl.innerHTML = `
        FPS: <b>${Math.round(fps)}</b> | Draw Calls: <b>${info.render.calls}</b> | Triangles: <b>${info.render.triangles.toLocaleString()}</b><br/>
        Geometries: ${info.memory.geometries} | Textures: ${info.memory.textures} | Preset: <b>${this.graphics.currentPreset}</b>
      `;
    }

    if (this.injuryEl && this.injury) {
      const l = this.injury.limbs;
      const logs = this.injury.damageLog
        .slice(0, 4)
        .map((e) => `• [${e.time}] ${e.category} -> ${e.location} (-${e.intensity})`)
        .join('<br/>');
      this.injuryEl.innerHTML = `
        Status: <b>${this.injury.statusState}</b> | Head:${Math.round(l.head)} Torso:${Math.round(l.torso)} Arms:${Math.round(l.arms)} Legs:${Math.round(l.legs)}<br/>
        ${logs || 'No recent damage events.'}
      `;
    }
  }
}
