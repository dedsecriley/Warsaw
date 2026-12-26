import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from '../../vendor/jsm/loaders/FBXLoader.js';

export class AssetManager {
  constructor() {
    this.registry = [];
    this.cache = new Map();
    this.gltfLoader = new GLTFLoader();
    this.fbxLoader = new FBXLoader();
    this.totalLoadedBytes = 0;
  }

  async init() {
    try {
      const res = await fetch('./assets/asset-registry.json');
      if (!res.ok) return [];
      const data = await res.json();
      this.registry = data.assets || [];
      return this.registry;
    } catch {
      return [];
    }
  }

  getByCategory(category) {
    return this.registry.filter((a) => a.category === category);
  }

  getById(id) {
    return this.registry.find((a) => a.id === id) || null;
  }

  async loadModel(assetOrId) {
    const entry = typeof assetOrId === 'string' ? this.getById(assetOrId) : assetOrId;
    if (!entry) return null;

    if (this.cache.has(entry.id)) {
      return this.cache.get(entry.id).clone(true);
    }

    try {
      let root = null;
      let animations = [];
      if (entry.format === 'GLTF' || entry.format === 'GLB') {
        const gltf = await this.gltfLoader.loadAsync(entry.sourcePath);
        root = gltf.scene;
        animations = gltf.animations || [];
      } else if (entry.format === 'FBX') {
        root = await this.fbxLoader.loadAsync(entry.sourcePath);
        animations = root.animations || [];
      }

      if (!root) return null;

      // Normalize scale & bottom-center pivot
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const maxDim = Math.max(size.x, size.y, size.z, 0.001);
      const scale = (entry.targetHeightMeters || 1.8) / maxDim;
      root.scale.multiplyScalar(scale);

      box.setFromObject(root);
      box.getCenter(center);
      root.position.x -= center.x;
      root.position.z -= center.z;
      root.position.y -= box.min.y;

      let polyCount = 0;
      root.traverse((obj) => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
          if (obj.geometry?.attributes?.position) {
            polyCount += obj.geometry.attributes.position.count / 3;
          }
        }
      });

      entry.polyCount = Math.round(polyCount);
      entry.animations = animations.map((a) => a.name || 'clip');
      this.totalLoadedBytes += entry.sizeBytes || 0;

      const wrapper = new THREE.Group();
      wrapper.add(root);
      this.cache.set(entry.id, wrapper);
      return wrapper.clone(true);
    } catch (err) {
      console.warn(`AssetManager fallback for ${entry.id}:`, err);
      return null;
    }
  }
}
