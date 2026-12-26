import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from '../../vendor/jsm/loaders/FBXLoader.js';
import { clone as cloneSkinned } from '../../vendor/jsm/utils/SkeletonUtils.js';
import { AnimationController } from './AnimationController.js';

export const BUILTIN_CHAR_WEAPONS = [
  'AK', 'GrenadeLauncher', 'Knife_1', 'Knife_2', 'Pistol', 'Revolver',
  'Revolver_Small', 'RocketLauncher', 'ShortCannon', 'Shotgun', 'Shovel',
  'SMG', 'Sniper', 'Sniper_2',
];

export class AssetManager {
  constructor() {
    this.registry = [];
    this.cache = new Map();
    this.gltfRawCache = new Map();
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

  /**
   * Loads a rigged glTF/glb character with an independent skeleton (via SkeletonUtils.clone)
   * and returns { root, clips, controller } ready for real-time AnimationMixer playback.
   */
  async loadSkinnedCharacter(assetId, targetHeight = 1.85) {
    const entry = this.getById(assetId);
    if (!entry) return null;

    try {
      let gltf = this.gltfRawCache.get(entry.id);
      if (!gltf) {
        gltf = await this.gltfLoader.loadAsync(entry.sourcePath);
        this.gltfRawCache.set(entry.id, gltf);
        this.totalLoadedBytes += entry.sizeBytes || 0;
      }

      const cloned = cloneSkinned(gltf.scene);
      const box = new THREE.Box3().setFromObject(cloned);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      const h = Math.max(size.y, 0.001);
      const scale = targetHeight / h;
      cloned.scale.multiplyScalar(scale);

      box.setFromObject(cloned);
      box.getCenter(center);
      cloned.position.x -= center.x;
      cloned.position.z -= center.z;
      cloned.position.y -= box.min.y;

      const weaponNodes = new Map();
      cloned.traverse((obj) => {
        if (BUILTIN_CHAR_WEAPONS.includes(obj.name)) {
          obj.visible = false; // Hide all 14 built-in weapons by default!
          weaponNodes.set(obj.name, obj);
        }
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });

      const wrapper = new THREE.Group();
      wrapper.add(cloned);
      const clips = gltf.animations || [];
      const controller = new AnimationController(cloned, clips);
      return { root: wrapper, clips, controller, weaponNodes };
    } catch (err) {
      console.warn(`AssetManager skinned character fallback for ${assetId}:`, err);
      return null;
    }
  }

  async loadModel(assetOrId, customTargetDim = null) {
    const entry = typeof assetOrId === 'string' ? this.getById(assetOrId) : assetOrId;
    if (!entry) return null;

    const cacheKey = `${entry.id}:${customTargetDim || 'default'}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey).clone(true);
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

      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const maxDim = Math.max(size.x, size.y, size.z, 0.001);
      const scale = (customTargetDim || entry.targetHeightMeters || 1.8) / maxDim;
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
      this.cache.set(cacheKey, wrapper);
      return wrapper.clone(true);
    } catch (err) {
      console.warn(`AssetManager fallback for ${entry.id}:`, err);
      return null;
    }
  }
}
