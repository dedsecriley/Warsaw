import * as THREE from 'three';

export const HALF_WORLD = 175;
export const GRID_SIZE = 7;
export const BLOCK_SIZE = 44;
export const ROAD_WIDTH = 14;
export const CHUNK_SPAN = BLOCK_SIZE + ROAD_WIDTH;

function createPbrSurfaceTexture(kind) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (kind === 'asphalt') {
    ctx.fillStyle = '#252a33';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4500; i++) {
      const v = 30 + Math.floor(Math.random() * 28);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    // Center dashed lane markings
    ctx.fillStyle = '#eab308';
    for (let y = 10; y < 256; y += 44) {
      ctx.fillRect(124, y, 8, 22);
    }
    // Side edge white lines
    ctx.fillStyle = 'rgba(241, 245, 249, 0.65)';
    ctx.fillRect(10, 0, 4, 256);
    ctx.fillRect(242, 0, 4, 256);
  } else if (kind === 'grass') {
    ctx.fillStyle = '#2f6234';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) {
      const g = 75 + Math.floor(Math.random() * 55);
      ctx.fillStyle = `rgb(${Math.floor(g * 0.45)},${g},${Math.floor(g * 0.42)})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 4);
    }
  } else if (kind === 'sand') {
    ctx.fillStyle = '#dfc184';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3500; i++) {
      const v = 195 + Math.floor(Math.random() * 40);
      ctx.fillStyle = `rgb(${v},${v - 22},${v - 72})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
    }
  } else if (kind === 'dirt') {
    ctx.fillStyle = '#735037';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4000; i++) {
      const v = 85 + Math.floor(Math.random() * 45);
      ctx.fillStyle = `rgb(${v},${Math.floor(v * 0.72)},${Math.floor(v * 0.5)})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSpanishSign(text, bgHex, fgHex, borderHex = fgHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 250, 58);
  ctx.fillStyle = fgHex;
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class CostaRicaWorld {
  constructor(scene) {
    this.scene = scene;
    this.colliders = []; // { minX, maxX, minY, maxY, minZ, maxZ }
    this.landmarks = []; // { type, name, x, z, radius }
    this.chunks = [];
    this.debugGridGroup = new THREE.Group();
    this.debugGridGroup.visible = false;
    this.scene.add(this.debugGridGroup);

    this.lampMats = [];
    this.palmCrowns = [];
    this.wetRoadMats = [];
    this.oceanMesh = null;
    this.safehouseInteractables = []; // { id, label, x, y, z, radius, inspected }
    this.destructibles = []; // { id, mesh, collider, x, z, hp, maxHp, broken }
    this.discoveries = []; // { id, kind, title, clue, x, y, z, radius, rewardWeaponIdx, rewardCash, found, mesh }

    this._buildTerrainAndWater();
    this._buildTownAndMarket();
    this._buildForestTrail();
    this._buildRiverCrossing();
    this._buildSafehouse();
    this._buildMangrovesAndHighlands();
    this._buildDestructibles();
    this._buildDiscoveries();
    this._buildRain();
    this._buildDebugGrid();
  }

  _regBox(cx, cz, w, d, minY, maxY) {
    this.colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minY,
      maxY,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      height: maxY,
    });
  }

  /**
   * Registers a tight 3D AABB collider for any streamed FBX/GLB building or furniture mesh
   * so Wilhelm, NPCs, and vehicles cannot pass through solid streamed models.
   */
  registerObjectCollider(object3D, shrinkXZ = 0.08) {
    object3D.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(object3D);
    if (box.isEmpty()) return null;
    const col = {
      minX: box.min.x + shrinkXZ,
      maxX: box.max.x - shrinkXZ,
      minY: Math.max(0, box.min.y),
      maxY: box.max.y,
      minZ: box.min.z + shrinkXZ,
      maxZ: box.max.z - shrinkXZ,
      height: box.max.y,
    };
    this.colliders.push(col);
    return col;
  }

  _addSign(text, x, y, z, rotY, bg = '#1e293b', fg = '#fef08a', w = 5.2, h = 1.3) {
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: createSpanishSign(text, bg, fg), side: THREE.DoubleSide })
    );
    sign.position.set(x, y, z);
    sign.rotation.y = rotY;
    this.scene.add(sign);
  }

  _addPalmTree(x, z, scale = 1.0) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * scale, 0.32 * scale, 5.5 * scale, 7),
      new THREE.MeshStandardMaterial({ color: 0x78553a, roughness: 0.9 })
    );
    trunk.position.y = 2.75 * scale;
    trunk.rotation.z = (Math.random() - 0.5) * 0.14;
    trunk.castShadow = true;
    g.add(trunk);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72, side: THREE.DoubleSide });
    const crownGroup = new THREE.Group();
    crownGroup.position.y = 5.4 * scale;
    for (let i = 0; i < 6; i++) {
      const frond = new THREE.Mesh(new THREE.BoxGeometry(0.65 * scale, 0.08, 2.8 * scale), leafMat);
      const a = (i / 6) * Math.PI * 2;
      frond.position.set(Math.sin(a) * 1.1 * scale, 0, Math.cos(a) * 1.1 * scale);
      frond.rotation.y = a;
      frond.rotation.x = 0.38;
      frond.castShadow = true;
      crownGroup.add(frond);
    }
    g.add(crownGroup);
    this.palmCrowns.push({ group: crownGroup, phase: x * 0.2 + z * 0.13 });
    g.position.set(x, 0, z);
    this.scene.add(g);
    this._regBox(x, z, 0.65 * scale, 0.65 * scale, 0, 5.5 * scale);
  }

  _addRainforestTree(x, z, scale = 1.0) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35 * scale, 0.55 * scale, 7.0 * scale, 7),
      new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.95 })
    );
    trunk.position.y = 3.5 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    const canopy = new THREE.Mesh(
      new THREE.DodecahedronGeometry(3.4 * scale, 1),
      new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 })
    );
    canopy.position.y = 7.4 * scale;
    canopy.scale.set(1.2, 0.75, 1.2);
    canopy.castShadow = true;
    g.add(canopy);

    g.position.set(x, 0, z);
    this.scene.add(g);
    this._regBox(x, z, 0.95 * scale, 0.95 * scale, 0, 7.0 * scale);
  }

  _buildTerrainAndWater() {
    // PBR Textured lush coastal ground
    const grassTex = createPbrSurfaceTexture('grass');
    grassTex.repeat.set(36, 36);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(420, 420),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92, metalness: 0.02 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Coastal sandy beach on the east side
    const sandTex = createPbrSurfaceTexture('sand');
    sandTex.repeat.set(4, 38);
    const beach = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 420),
      new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.88 })
    );
    beach.rotation.x = -Math.PI / 2;
    beach.position.set(42, 0.02, 0);
    beach.receiveShadow = true;
    this.scene.add(beach);

    // Reflective Pacific Ocean to the east
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 700),
      new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.12, metalness: 0.65 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(255, -0.25, 0);
    this.scene.add(ocean);
    this.oceanMesh = ocean;

    // PBR Textured asphalt town & market road (z: +20 to +130) with dynamic rain wetness
    const asphaltTex = createPbrSurfaceTexture('asphalt');
    asphaltTex.repeat.set(1, 14);
    const roadMat = new THREE.MeshStandardMaterial({
      map: asphaltTex,
      roughness: 0.65,
      metalness: 0.14,
    });
    this.wetRoadMats.push(roadMat);
    const townRoad = new THREE.Mesh(new THREE.PlaneGeometry(14, 115), roadMat);
    townRoad.rotation.x = -Math.PI / 2;
    townRoad.position.set(0, 0.03, 74);
    townRoad.receiveShadow = true;
    this.scene.add(townRoad);

    // Cross street in town
    const crossTex = createPbrSurfaceTexture('asphalt');
    crossTex.repeat.set(1, 8);
    const crossMat = new THREE.MeshStandardMaterial({
      map: crossTex,
      roughness: 0.65,
      metalness: 0.14,
    });
    this.wetRoadMats.push(crossMat);
    const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(12, 76), crossMat);
    crossRoad.rotation.x = -Math.PI / 2;
    crossRoad.rotation.z = Math.PI / 2;
    crossRoad.position.set(0, 0.032, 82);
    crossRoad.receiveShadow = true;
    this.scene.add(crossRoad);

    // PBR Dirt forest trail (z: -115 to +20)
    const dirtTex = createPbrSurfaceTexture('dirt');
    dirtTex.repeat.set(1, 18);
    const trail = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 136),
      new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 0.94 })
    );
    trail.rotation.x = -Math.PI / 2;
    trail.position.set(0, 0.025, -48);
    trail.receiveShadow = true;
    this.scene.add(trail);
  }

  _buildTownAndMarket() {
    const stuccoColors = [0xfef3c7, 0xfecdd3, 0xbae6fd, 0xfde68a, 0xd9f99d];
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75 });
    const lampMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.25 });
    this.lampMats.push(lampMat);

    // Town welcome arch / sign
    this._addSign('PUERTO SOLÍS • COSTA RICA', 0, 4.6, 114, 0, '#0f172a', '#fde047', 8.5, 1.8);

    // Coastal Town Buildings (z: +65 to +110)
    const townBuildings = [
      { x: -18, z: 98, w: 14, d: 12, h: 7.5, col: stuccoColors[0], sign: 'CLÍNICA SOLÍS', type: 'hospital' },
      { x: 18, z: 98, w: 14, d: 12, h: 8.0, col: stuccoColors[1], sign: 'ESCUELA DEL MAR', type: 'school' },
      { x: -18, z: 68, w: 12, d: 10, h: 6.5, col: stuccoColors[2], sign: 'CAFÉ BRISA', type: 'cafe' },
      { x: 18, z: 68, w: 12, d: 10, h: 7.0, col: stuccoColors[3], sign: 'HOTEL PALMA', type: null },
    ];

    for (const b of townBuildings) {
      const mat = new THREE.MeshStandardMaterial({ color: b.col, roughness: 0.75 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
      mesh.position.set(b.x, b.h / 2, b.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this._regBox(b.x, b.z, b.w, b.d, 0, b.h);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.72, 2.8, 4), roofMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(b.x, b.h + 1.4, b.z);
      this.scene.add(roof);

      const faceX = b.x < 0 ? b.x + b.w / 2 + 0.15 : b.x - b.w / 2 - 0.15;
      const rotY = b.x < 0 ? Math.PI / 2 : -Math.PI / 2;
      this._addSign(b.sign, faceX, 4.4, b.z, rotY, '#1e293b', '#fef08a', 5.6, 1.3);

      if (b.type) {
        this.landmarks.push({
          type: b.type,
          name: b.sign,
          x: b.x < 0 ? b.x + b.w / 2 + 3.2 : b.x - b.w / 2 - 3.2,
          z: b.z,
          radius: 5.5,
        });
      }
    }

    // Market Street (Calle del Mercado, z: +25 to +58)
    this._addSign('CALLE DEL MERCADO', -8.5, 3.6, 56, Math.PI / 2, '#7c2d12', '#fef08a', 5.2, 1.2);
    const stallColors = [0xef4444, 0xf59e0b, 0x10b981, 0x3b82f6, 0xec4899, 0x8b5cf6];
    const stallLabels = ['FRUTAS', 'PESCADO', 'CAFÉ', 'ARTESANÍAS', 'ESPECIAS', 'JUGOS'];

    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const sx = side * 10.5;
      const sz = 50 - Math.floor(i / 2) * 11;

      const base = new THREE.Mesh(
        new THREE.BoxGeometry(4.2, 1.2, 5.2),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
      );
      base.position.set(sx, 0.6, sz);
      base.castShadow = true;
      this.scene.add(base);
      this._regBox(sx, sz, 4.2, 5.2, 0, 2.8);

      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(4.8, 0.25, 5.6),
        new THREE.MeshStandardMaterial({ color: stallColors[i], roughness: 0.6 })
      );
      awning.position.set(sx, 3.1, sz);
      awning.rotation.z = side * 0.16;
      this.scene.add(awning);

      this._addSign(stallLabels[i], sx - side * 2.2, 2.3, sz, side > 0 ? -Math.PI / 2 : Math.PI / 2, '#1e293b', '#ffffff', 3.4, 0.85);
    }

    // Palm trees along the beach
    for (let z = -120; z <= 120; z += 18) {
      this._addPalmTree(28 + (z % 7), z, 0.9 + ((Math.abs(z) % 5) * 0.08));
    }

    // Wooden Fishing Pier extending into the Pacific (with walkable solid deck collider)
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(22, 0.4, 5.5),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
    );
    pier.position.set(48, 0.4, 82);
    this.scene.add(pier);
    this._regBox(48, 82, 22, 5.5, 0, 0.6);
  }

  _buildForestTrail() {
    this._addSign('SENDERO VERDE → RÍO CLARO', 6.5, 2.6, 18, -Math.PI / 3, '#14532d', '#bbf7d0', 5.4, 1.2);

    // Dense rainforest corridor flanking the trail (z: -56 to +16)
    for (let z = -54; z <= 16; z += 9) {
      for (const side of [-1, 1]) {
        const offset = 8.5 + (Math.abs(z * 7) % 9);
        this._addRainforestTree(side * offset, z, 0.9 + (Math.abs(z) % 3) * 0.18);
        this._addRainforestTree(side * (offset + 12), z + 3, 1.15);
      }
    }

    // Trail boulders for cover & natural landmarks
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
    const rocks = [
      [-6.5, 4, 2.4],
      [6.8, -14, 2.8],
      [-7.2, -32, 3.0],
      [6.5, -46, 2.2],
    ];
    for (const [rx, rz, r] of rocks) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
      rock.position.set(rx, r * 0.45, rz);
      rock.castShadow = true;
      this.scene.add(rock);
      this._regBox(rx, rz, r * 1.6, r * 1.6, 0, r * 1.1);
    }
  }

  _buildRiverCrossing() {
    // Flowing Río Claro cutting across z = -68
    const river = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 14),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        roughness: 0.15,
        metalness: 0.4,
        transparent: true,
        opacity: 0.88,
      })
    );
    river.rotation.x = -Math.PI / 2;
    river.position.set(-15, 0.05, -68);
    this.scene.add(river);

    // Walkable Wooden Bridge across Río Claro (x: -4 to +4, z: -76 to -60)
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.85 });
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.45, 16.5), woodMat);
    bridgeDeck.position.set(0, 0.45, -68);
    bridgeDeck.castShadow = true;
    bridgeDeck.receiveShadow = true;
    this.scene.add(bridgeDeck);
    // Register bridge as walkable elevated surface!
    this._regBox(0, -68, 7.2, 16.5, 0, 0.68);

    // Bridge side rails
    for (const sx of [-3.4, 3.4]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.0, 16.5), woodMat);
      rail.position.set(sx, 1.1, -68);
      this.scene.add(rail);
    }

    this._addSign('RÍO CLARO', -5.5, 2.8, -59, 0.3, '#0c4a6e', '#e0f2fe', 4.2, 1.1);
  }

  _buildSafehouse() {
    // Casa Segura Compound at z = -115
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.78 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 });

    const cx = 0;
    const cz = -116;

    // Floor slab
    const floor = new THREE.Mesh(new THREE.BoxGeometry(16, 0.3, 14), woodMat);
    floor.position.set(cx, 0.15, cz);
    floor.receiveShadow = true;
    this.scene.add(floor);
    this._regBox(cx, cz, 16, 14, 0, 0.3);

    // Back wall, Left wall, Right wall, Front wall with 5m open doorway!
    const h = 4.6;
    // Back wall
    const back = new THREE.Mesh(new THREE.BoxGeometry(16, h, 0.6), wallMat);
    back.position.set(cx, h / 2 + 0.3, cz - 6.7);
    back.castShadow = true;
    this.scene.add(back);
    this._regBox(cx, cz - 6.7, 16, 0.6, 0.3, h + 0.3);

    // Left & Right walls
    for (const sx of [-7.7, 7.7]) {
      const sideW = new THREE.Mesh(new THREE.BoxGeometry(0.6, h, 14), wallMat);
      sideW.position.set(cx + sx, h / 2 + 0.3, cz);
      sideW.castShadow = true;
      this.scene.add(sideW);
      this._regBox(cx + sx, cz, 0.6, 14, 0.3, h + 0.3);
    }

    // Front left & front right wall segments leaving central doorway (x: -2.5 to +2.5)
    for (const fx of [-5.25, 5.25]) {
      const fw = new THREE.Mesh(new THREE.BoxGeometry(5.5, h, 0.6), wallMat);
      fw.position.set(cx + fx, h / 2 + 0.3, cz + 6.7);
      fw.castShadow = true;
      this.scene.add(fw);
      this._regBox(cx + fx, cz + 6.7, 5.5, 0.6, 0.3, h + 0.3);
    }

    // Roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.5, 15.5), roofMat);
    roof.position.set(cx, h + 0.55, cz);
    roof.castShadow = true;
    this.scene.add(roof);
    this._regBox(cx, cz, 17.5, 15.5, h + 0.3, h + 0.8);

    this._addSign('CASA SEGURA • WILHELM', 0, 4.1, cz + 7.1, 0, '#1e293b', '#4ade80', 6.2, 1.2);

    // Interior Props to Inspect & Collect Supplies!
    // 1. Supply Crate (glowing green accent)
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.0, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x15803d, emissiveIntensity: 0.45 })
    );
    crate.position.set(-4.8, 0.8, cz - 3.5);
    this.scene.add(crate);

    // 2. Radio & Map Table
    const table = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 1.2), woodMat);
    table.position.set(4.4, 0.8, cz - 4.0);
    this.scene.add(table);

    this.safehouseInteractables = [
      { id: 'supplies', label: 'Collect Supplies (Medkit + Ammo)', x: -4.8, y: 0.3, z: cz - 3.5, radius: 3.0, done: false },
      { id: 'radio', label: 'Inspect Coastal Map & Radio Desk', x: 4.4, y: 0.3, z: cz - 4.0, radius: 3.2, done: false },
    ];

    this.landmarks.push({ type: 'safehouse', name: 'CASA SEGURA', x: cx, z: cz, radius: 9 });
  }

  _buildMangrovesAndHighlands() {
    // 1. Mangroves Delta (West along Río Claro: x = -78 to -26, z = -82 to -48)
    const mudMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.95 });
    const mangroveFloor = new THREE.Mesh(new THREE.PlaneGeometry(58, 42), mudMat);
    mangroveFloor.rotation.x = -Math.PI / 2;
    mangroveFloor.position.set(-55, 0.02, -66);
    this.scene.add(mangroveFloor);

    const rootMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
    for (let i = 0; i < 12; i++) {
      const mx = -75 + (i % 4) * 14;
      const mz = -80 + Math.floor(i / 4) * 13;
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 4.5, 6), rootMat);
      trunk.position.y = 2.25;
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.5, 1), leafMat);
      crown.position.y = 4.8;
      g.add(trunk, crown);
      g.position.set(mx, 0, mz);
      this.scene.add(g);
      this._regBox(mx, mz, 0.8, 0.8, 0, 4.5);
    }

    // Wooden Mangrove Boat Landing
    const dock = new THREE.Mesh(new THREE.BoxGeometry(10, 0.45, 7), rootMat);
    dock.position.set(-48, 0.35, -60);
    this.scene.add(dock);
    this._addSign('EMBARCADERO MANGLAR', -48, 2.4, -56, 0, '#14532d', '#fde047', 5.2, 1.1);
    this.landmarks.push({ type: 'cafe', name: 'MANGLAR LANDING', x: -48, z: -60, radius: 7 });

    // 2. Highlands Volcanic Plateau (North-West: x = -65, z = 62)
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
    const plateau = new THREE.Mesh(new THREE.BoxGeometry(34, 8, 34), rockMat);
    plateau.position.set(-65, 4, 62);
    plateau.castShadow = true;
    plateau.receiveShadow = true;
    this.scene.add(plateau);
    this._regBox(-65, 62, 34, 34, 0, 8.0);

    // Ramp leading up to Highlands Overlook from the east (-48 to -34)
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(18, 0.8, 8), rockMat);
    ramp.position.set(-40, 3.8, 62);
    ramp.rotation.z = -0.38;
    this.scene.add(ramp);

    this._addSign('MIRADOR VOLCÁN (HIGHLANDS)', -65, 10.6, 62, Math.PI / 2, '#1e293b', '#38bdf8', 6.4, 1.3);
  }

  _buildDestructibles() {
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5, metalness: 0.3 });

    // Placed off-center so they provide environmental feedback without ever blocking routes
    const spots = [
      { id: 'crate_town_1', x: -10, z: 92, kind: 'crate' },
      { id: 'crate_town_2', x: 10, z: 92, kind: 'barrel' },
      { id: 'crate_mkt_1', x: -6.5, z: 42, kind: 'crate' },
      { id: 'crate_mkt_2', x: 6.5, z: 36, kind: 'barrel' },
      { id: 'crate_trail_1', x: -5.2, z: -10, kind: 'crate' },
      { id: 'crate_safe_1', x: -6.8, z: -104, kind: 'barrel' },
      { id: 'crate_safe_2', x: 6.8, z: -104, kind: 'crate' },
    ];

    for (const s of spots) {
      const mesh =
        s.kind === 'barrel'
          ? new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.3, 10), barrelMat)
          : new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), crateMat);
      mesh.position.set(s.x, 0.65, s.z);
      mesh.castShadow = true;
      this.scene.add(mesh);

      const collider = {
        minX: s.x - 0.65,
        maxX: s.x + 0.65,
        minY: 0,
        maxY: 1.4,
        minZ: s.z - 0.65,
        maxZ: s.z + 0.65,
        height: 1.4,
      };
      this.colliders.push(collider);
      this.destructibles.push({
        id: s.id,
        mesh,
        collider,
        x: s.x,
        z: s.z,
        hp: 40,
        maxHp: 40,
        broken: false,
      });
    }
  }

  damageDestructibleInRadius(pos, radius, dmg, onBreak = null) {
    for (const d of this.destructibles) {
      if (d.broken) continue;
      if (Math.hypot(d.x - pos.x, d.z - pos.z) <= radius + 0.8) {
        d.hp -= dmg;
        if (d.hp <= 0) {
          d.broken = true;
          d.mesh.visible = false;
          d.collider.maxY = -10; // Disable collision cleanly
          onBreak?.(new THREE.Vector3(d.x, 0.7, d.z));
        }
      }
    }
  }

  resetDestructibles() {
    for (const d of this.destructibles) {
      d.broken = false;
      d.hp = d.maxHp;
      d.mesh.visible = true;
      d.collider.maxY = 1.4;
    }
  }

  _buildDiscoveries() {
    const items = [
      {
        id: 'mural_town',
        kind: 'MURAL',
        title: 'Mural of the Volcano',
        clue: 'A painted mural points northwest: "Climb the Highlands Overlook for a sniper cache."',
        x: -11.5,
        y: 1.5,
        z: 68,
        radius: 4.0,
        rewardCash: 100,
        rewardWeaponIdx: null,
        color: 0xf472b6,
      },
      {
        id: 'viewpoint_highlands',
        kind: 'SECRET CACHE',
        title: 'Highlands Overlook Cache',
        clue: 'Found the hidden Sniper & Gadget Stash overlooking Puerto Solís! (+$350 & Ammo)',
        x: -65,
        y: 8.5,
        z: 62,
        radius: 5.5,
        rewardCash: 350,
        rewardWeaponIdx: 22, // Scoped Sniper
        color: 0x38bdf8,
      },
      {
        id: 'shrine_mangrove',
        kind: 'SECRET ROUTE',
        title: 'Mangrove Smuggler Shrine',
        clue: 'Discovered the Mangrove boat landing! (+$250 & Katana Unlocked)',
        x: -56,
        y: 1.0,
        z: -74,
        radius: 5.0,
        rewardCash: 250,
        rewardWeaponIdx: 7, // Katana
        color: 0x34d399,
      },
      {
        id: 'easter_pier',
        kind: 'EASTER EGG',
        title: 'Golden Pelican Statue',
        clue: 'An old Costa Rican sea legend! (+$200 & Frag Grenades)',
        x: 56,
        y: 1.2,
        z: 82,
        radius: 4.2,
        rewardCash: 200,
        rewardWeaponIdx: 25, // Frag Grenade
        color: 0xfacc15,
      },
    ];

    for (const it of items) {
      const marker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.65, 0),
        new THREE.MeshStandardMaterial({ color: it.color, emissive: it.color, emissiveIntensity: 0.7 })
      );
      marker.position.set(it.x, it.y, it.z);
      this.scene.add(marker);
      this.discoveries.push({ ...it, found: false, mesh: marker });
    }
  }

  _buildRain() {
    const count = 900;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 90;
      positions[i * 3 + 1] = Math.random() * 32;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xbae6fd,
      size: 0.22,
      transparent: true,
      opacity: 0.55,
    });
    this.rainPoints = new THREE.Points(geo, mat);
    this.scene.add(this.rainPoints);
  }

  updateRain(dt, playerPos, rainIntensity = 0.55) {
    const t = performance.now() * 0.001;
    // Animate tropical palm frond wind sway
    for (const p of this.palmCrowns) {
      p.group.rotation.z = Math.sin(t * 1.4 + p.phase) * 0.06;
      p.group.rotation.x = Math.cos(t * 1.1 + p.phase) * 0.04;
    }
    // Dynamic road wetness reflections during tropical rain
    const targetRoughness = THREE.MathUtils.clamp(0.75 - rainIntensity * 0.48, 0.22, 0.78);
    for (const m of this.wetRoadMats) {
      m.roughness += (targetRoughness - m.roughness) * Math.min(1, dt * 2);
    }
    if (this.oceanMesh) {
      this.oceanMesh.position.y = -0.25 + Math.sin(t * 1.5) * 0.06;
    }

    for (const d of this.discoveries) {
      if (!d.found && d.mesh) {
        d.mesh.rotation.y += dt * 1.8;
      }
    }
    if (!this.rainPoints) return;
    this.rainPoints.position.set(playerPos.x, 0, playerPos.z);
    const pos = this.rainPoints.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i) - 26 * dt;
      if (y < 0) y = 30 + Math.random() * 4;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
  }

  _buildDebugGrid() {
    const lineMat = new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.5 });
    for (let z = -140; z <= 140; z += 35) {
      const g = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-80, 0.3, z),
        new THREE.Vector3(80, 0.3, z),
      ]);
      this.debugGridGroup.add(new THREE.Line(g, lineMat));
    }
  }

  toggleDebugGrid() {
    this.debugGridGroup.visible = !this.debugGridGroup.visible;
  }

  updateStreaming() {
    return 1;
  }

  getDistrictAt(x, z) {
    if (x < -42 && z > 35) return 'MIRADOR VOLCÁN (HIGHLANDS)';
    if (x < -30 && z < -40) return 'MANGLARES (MANGROVES)';
    if (x > 32) return 'PLAYA SOLÍS (COAST)';
    if (z > 60) return 'PUERTO SOLÍS';
    if (z > 18) return 'CALLE DEL MERCADO';
    if (z > -58) return 'SENDERO VERDE (FOREST)';
    if (z > -82) return 'RÍO CLARO';
    return 'CASA SEGURA';
  }

  getZoneLightingType(z) {
    if (z > 18) return 'TOWN';
    if (z > -85) return 'FOREST';
    return 'SAFEHOUSE';
  }

  getSupportHeight(x, z, currentY, radius = 0.5) {
    let supportY = 0;

    // Walkable sloped ramp to Highlands Plateau (x: -48 to -31, z: 58 to 66)
    if (x >= -48 && x <= -31 && z >= 58 && z <= 66) {
      const rampT = THREE.MathUtils.clamp((-31 - x) / 17, 0, 1);
      const rampY = rampT * 8.0;
      if (currentY >= rampY - 1.2 && rampY > supportY) {
        supportY = rampY;
      }
    }

    for (const box of this.colliders) {
      if (
        x + radius > box.minX &&
        x - radius < box.maxX &&
        z + radius > box.minZ &&
        z - radius < box.maxZ
      ) {
        if (currentY >= box.maxY - 0.65 && box.maxY > supportY) {
          supportY = box.maxY;
        }
      }
    }
    return supportY;
  }

  resolveCollisions(pos, radius, entityHeight = 1.8) {
    let hit = false;
    const limit = HALF_WORLD - radius;
    if (pos.x < -limit) { pos.x = -limit; hit = true; }
    if (pos.x > limit) { pos.x = limit; hit = true; }
    if (pos.z < -limit) { pos.z = -limit; hit = true; }
    if (pos.z > limit) { pos.z = limit; hit = true; }

    for (const box of this.colliders) {
      if (pos.y >= box.maxY - 0.45 || pos.y + entityHeight <= box.minY) {
        continue;
      }
      const closestX = Math.max(box.minX, Math.min(pos.x, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(pos.z, box.maxZ));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        hit = true;
        const dist = Math.sqrt(distSq) || 0.001;
        const overlap = radius - dist;
        pos.x += (dx / dist) * overlap;
        pos.z += (dz / dist) * overlap;
      }
    }
    return hit;
  }

  setNightMode(nightAmount) {
    for (const m of this.lampMats) {
      m.emissiveIntensity = 0.25 + nightAmount * 2.0;
    }
  }
}
