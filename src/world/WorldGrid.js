import * as THREE from 'three';

export const GRID_SIZE = 7;
export const BLOCK_SIZE = 44;
export const ROAD_WIDTH = 14;
export const CHUNK_SPAN = BLOCK_SIZE + ROAD_WIDTH;
export const HALF_WORLD = (GRID_SIZE * CHUNK_SPAN) / 2;

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createBuildingTexture(baseHex, style, seed) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rng = seededRandom(seed);

  ctx.fillStyle = `#${baseHex.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, 128, 256);

  if (style === 'glass') {
    // Curtain-wall glass grid
    ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    for (let x = 0; x < 128; x += 16) ctx.fillRect(x, 0, 2, 256);
    for (let y = 0; y < 256; y += 16) ctx.fillRect(0, y, 128, 2);
  } else if (style === 'artdeco') {
    // Vertical ribs
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    for (let x = 0; x < 128; x += 12) ctx.fillRect(x, 0, 3, 256);
  } else {
    // Concrete / brick horizontal bands
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (let y = 0; y < 256; y += 18) ctx.fillRect(0, y, 128, 2);
  }

  const cols = 6;
  const rows = 14;
  const padX = 6;
  const padY = 6;
  const cellW = (128 - padX * 2) / cols;
  const cellH = (256 - padY * 2) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = rng() > 0.42;
      ctx.fillStyle = lit
        ? (rng() > 0.25 ? '#fef08a' : '#7dd3fc')
        : 'rgba(15, 23, 42, 0.78)';
      ctx.fillRect(
        padX + c * cellW + 2,
        padY + r * cellH + 2,
        cellW - 4,
        cellH - 5
      );
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSignTexture(text, bgHex, fgHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = fgHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(3, 3, 250, 58);
  ctx.fillStyle = fgHex;
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHelipadTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(64, 64, 48, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 58px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('H', 64, 68);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function getDistrictName(gx, gz) {
  const cx = Math.floor(GRID_SIZE / 2);
  const cz = Math.floor(GRID_SIZE / 2);
  const dist = Math.abs(gx - cx) + Math.abs(gz - cz);
  if (dist <= 1) return 'DOWNTOWN';
  if (gx === 0 || gz === 0) return 'INDUSTRIAL DOCKS';
  if (gx === GRID_SIZE - 1 && gz >= 2 && gz <= 4) return 'OCEAN PARK';
  if (gx >= 4 && gz <= 5) return 'NEON STRIP';
  return 'MIDTOWN';
}

export class WorldGrid {
  constructor(scene) {
    this.scene = scene;
    this.chunks = [];
    this.colliders = []; // { minX, maxX, minY, maxY, minZ, maxZ, height, chunkIndex }
    this.landmarks = []; // { type: 'hospital'|'school'|'cafe', name, x, z, radius }
    this.buildingMats = [];
    this.debugGridGroup = new THREE.Group();
    this.debugGridGroup.visible = false;
    this.scene.add(this.debugGridGroup);

    this.roadCentersX = [];
    this.roadCentersZ = [];
    for (let i = 0; i <= GRID_SIZE; i++) {
      const pos = -HALF_WORLD + i * CHUNK_SPAN;
      this.roadCentersX.push(pos);
      this.roadCentersZ.push(pos);
    }

    this._buildGroundAndRoads();
    this._buildChunks();
    this._buildDebugGrid();
  }

  _buildGroundAndRoads() {
    const totalSize = GRID_SIZE * CHUNK_SPAN + ROAD_WIDTH * 2;
    const roadGeo = new THREE.PlaneGeometry(totalSize, totalSize);
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x1e242d,
      roughness: 0.9,
      metalness: 0.06,
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.receiveShadow = true;
    this.scene.add(roadMesh);

    const waterGeo = new THREE.PlaneGeometry(totalSize + 900, totalSize + 900);
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0c4a6e,
      roughness: 0.2,
      metalness: 0.45,
    });
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = -0.35;
    this.scene.add(waterMesh);

    const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const dashGeo = new THREE.PlaneGeometry(0.35, 3.2);
    const dashInst = [];

    for (let i = 0; i <= GRID_SIZE; i++) {
      const rx = this.roadCentersX[i];
      for (let z = -HALF_WORLD; z <= HALF_WORLD; z += 7) {
        const nearZ = this.roadCentersZ.some((rz) => Math.abs(z - rz) < ROAD_WIDTH * 0.55);
        if (!nearZ) dashInst.push({ x: rx, z, rotY: 0 });
      }
      const rz = this.roadCentersZ[i];
      for (let x = -HALF_WORLD; x <= HALF_WORLD; x += 7) {
        const nearX = this.roadCentersX.some((rx2) => Math.abs(x - rx2) < ROAD_WIDTH * 0.55);
        if (!nearX) dashInst.push({ x, z: rz, rotY: Math.PI / 2 });
      }
    }

    const instMesh = new THREE.InstancedMesh(dashGeo, dashMat, dashInst.length);
    const dummy = new THREE.Object3D();
    dashInst.forEach((d, idx) => {
      dummy.position.set(d.x, 0.03, d.z);
      dummy.rotation.set(-Math.PI / 2, 0, d.rotY);
      dummy.updateMatrix();
      instMesh.setMatrixAt(idx, dummy.matrix);
    });
    this.scene.add(instMesh);
  }

  _buildChunks() {
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x2f6f3e, roughness: 0.9 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x2e8b57, roughness: 0.8 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
    const lobbyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.7 });
    const roofPropMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7, metalness: 0.3 });
    const helipadMat = new THREE.MeshStandardMaterial({ map: createHelipadTexture(), roughness: 0.8 });

    this.lampMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.1,
    });

    const palette = [0x475569, 0x64748b, 0x52525b, 0x78716c, 0x3b4d63, 0x8a6d56, 0x4b5563];
    const styles = ['glass', 'artdeco', 'concrete'];
    const facadeTextures = palette.map((col, idx) =>
      createBuildingTexture(col, styles[idx % styles.length], idx * 997 + 13)
    );

    for (let gx = 0; gx < GRID_SIZE; gx++) {
      for (let gz = 0; gz < GRID_SIZE; gz++) {
        const chunkIndex = gx * GRID_SIZE + gz;
        const centerX = -HALF_WORLD + ROAD_WIDTH / 2 + BLOCK_SIZE / 2 + gx * CHUNK_SPAN;
        const centerZ = -HALF_WORLD + ROAD_WIDTH / 2 + BLOCK_SIZE / 2 + gz * CHUNK_SPAN;
        const district = getDistrictName(gx, gz);
        const rng = seededRandom((gx + 1) * 73856093 ^ (gz + 1) * 19349663);

        const group = new THREE.Group();
        group.position.set(centerX, 0, centerZ);

        const padGeo = new THREE.BoxGeometry(BLOCK_SIZE, 0.25, BLOCK_SIZE);
        const pad = new THREE.Mesh(padGeo, district === 'OCEAN PARK' ? grassMat : sidewalkMat);
        pad.position.y = 0.125;
        pad.receiveShadow = true;
        group.add(pad);

        const lampOffsets = [
          [-BLOCK_SIZE / 2 + 1.2, -BLOCK_SIZE / 2 + 1.2],
          [BLOCK_SIZE / 2 - 1.2, BLOCK_SIZE / 2 - 1.2],
        ];
        for (const [lx, lz] of lampOffsets) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 5.2, 6), poleMat);
          pole.position.set(lx, 2.6, lz);
          group.add(pole);

          const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), this.lampMat);
          bulb.position.set(lx, 5.3, lz);
          group.add(bulb);
        }

        if (district === 'OCEAN PARK') {
          const plaza = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.2, 0.3, 16), sidewalkMat);
          plaza.position.y = 0.25;
          group.add(plaza);

          for (let t = 0; t < 10; t++) {
            const tx = (rng() - 0.5) * (BLOCK_SIZE - 8);
            const tz = (rng() - 0.5) * (BLOCK_SIZE - 8);
            if (Math.hypot(tx, tz) < 8) continue;
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 3, 6), trunkMat);
            trunk.position.set(tx, 1.5, tz);
            trunk.castShadow = true;
            group.add(trunk);

            const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 1), foliageMat);
            crown.position.set(tx, 4.0, tz);
            crown.castShadow = true;
            group.add(crown);
          }
        } else if (gx === 3 && gz === 2) {
          this._buildHospital(group, centerX, centerZ, chunkIndex, helipadMat);
        } else if (gx === 2 && gz === 3) {
          this._buildSchool(group, centerX, centerZ, chunkIndex);
        } else if ((gx === 4 && gz === 3) || (gx === 2 && gz === 4)) {
          this._buildCafeBlock(group, centerX, centerZ, chunkIndex, facadeTextures, lobbyMat, rng);
        } else {
          const plotSize = (BLOCK_SIZE - 8) / 2;
          for (let px = 0; px < 2; px++) {
            for (let pz = 0; pz < 2; pz++) {
              const localX = (px === 0 ? -1 : 1) * (plotSize / 2 + 1.5);
              const localZ = (pz === 0 ? -1 : 1) * (plotSize / 2 + 1.5);

              const w = plotSize * (0.74 + rng() * 0.22);
              const d = plotSize * (0.74 + rng() * 0.22);
              let h = 11 + rng() * 14;
              if (district === 'DOWNTOWN') h = 26 + rng() * 38;
              else if (district === 'NEON STRIP') h = 15 + rng() * 20;
              else if (district === 'INDUSTRIAL DOCKS') h = 8 + rng() * 9;

              const texIdx = Math.floor(rng() * facadeTextures.length);
              const tex = facadeTextures[texIdx];
              const bMat = new THREE.MeshStandardMaterial({
                map: tex,
                emissiveMap: tex,
                emissive: new THREE.Color(0xffffff),
                emissiveIntensity: 0.15,
                roughness: 0.68,
                metalness: 0.18,
              });
              this.buildingMats.push(bMat);

              // Ground floor lobby podium
              const podiumH = Math.min(4.2, h * 0.25);
              const podium = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, podiumH, d + 0.5), lobbyMat);
              podium.position.set(localX, podiumH / 2 + 0.25, localZ);
              podium.castShadow = true;
              podium.receiveShadow = true;
              group.add(podium);

              // Main tower shaft
              const mainH = h - podiumH;
              const bMesh = new THREE.Mesh(new THREE.BoxGeometry(w, mainH, d), bMat);
              bMesh.position.set(localX, podiumH + mainH / 2 + 0.25, localZ);
              bMesh.castShadow = true;
              bMesh.receiveShadow = true;
              group.add(bMesh);

              let topY = h + 0.25;
              const wx = centerX + localX;
              const wz = centerZ + localZ;

              this.colliders.push({
                minX: wx - w / 2,
                maxX: wx + w / 2,
                minY: 0,
                maxY: topY,
                minZ: wz - d / 2,
                maxZ: wz + d / 2,
                height: topY,
                chunkIndex,
              });

              // Setback upper penthouse tier on tall buildings
              if (h > 24 && rng() > 0.35) {
                const pw = w * 0.66;
                const pd = d * 0.66;
                const ph = 5 + rng() * 7;
                const pent = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, pd), bMat);
                pent.position.set(localX, topY + ph / 2, localZ);
                pent.castShadow = true;
                pent.receiveShadow = true;
                group.add(pent);

                this.colliders.push({
                  minX: wx - pw / 2,
                  maxX: wx + pw / 2,
                  minY: topY,
                  maxY: topY + ph,
                  minZ: wz - pd / 2,
                  maxZ: wz + pd / 2,
                  height: topY + ph,
                  chunkIndex,
                });
                topY += ph;

                // Helipad or spire
                if (district === 'DOWNTOWN' && rng() > 0.5) {
                  const padMesh = new THREE.Mesh(
                    new THREE.BoxGeometry(pw * 0.72, 0.2, pd * 0.72),
                    helipadMat
                  );
                  padMesh.position.set(localX, topY + 0.1, localZ);
                  group.add(padMesh);
                } else {
                  const spire = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.08, 0.22, 6, 6),
                    poleMat
                  );
                  spire.position.set(localX, topY + 3, localZ);
                  group.add(spire);
                }
              } else if (rng() > 0.3) {
                // Rooftop AC unit or water tower
                const ac = new THREE.Mesh(new THREE.BoxGeometry(w * 0.28, 1.4, d * 0.28), roofPropMat);
                ac.position.set(localX + w * 0.15, topY + 0.7, localZ - d * 0.15);
                group.add(ac);
              }

              // Neon trim on Downtown / Neon Strip
              if (district === 'NEON STRIP' || district === 'DOWNTOWN') {
                const neonColor = rng() > 0.5 ? 0x38bdf8 : 0xf43f5e;
                const trimMat = new THREE.MeshStandardMaterial({
                  color: neonColor,
                  emissive: neonColor,
                  emissiveIntensity: 0.9,
                });
                const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.4, d + 0.25), trimMat);
                trim.position.set(localX, h + 0.25, localZ);
                group.add(trim);
              }
            }
          }
        }

        this.scene.add(group);
        this.chunks.push({
          index: chunkIndex,
          gx,
          gz,
          centerX,
          centerZ,
          district,
          group,
          active: true,
        });
      }
    }
  }

  _registerBox(wx, wz, w, d, minY, maxY, chunkIndex) {
    this.colliders.push({
      minX: wx - w / 2,
      maxX: wx + w / 2,
      minY,
      maxY,
      minZ: wz - d / 2,
      maxZ: wz + d / 2,
      height: maxY,
      chunkIndex,
    });
  }

  _buildHospital(group, centerX, centerZ, chunkIndex, helipadMat) {
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x991b1b, emissiveIntensity: 0.4 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.7 });

    const w = 30;
    const d = 24;
    const h = 18;
    const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), whiteMat);
    main.position.set(0, h / 2 + 0.25, -3);
    main.castShadow = true;
    main.receiveShadow = true;
    group.add(main);
    this._registerBox(centerX, centerZ - 3, w, d, 0, h + 0.25, chunkIndex);

    // Emergency canopy
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(10, 1.2, 6), redMat);
    canopy.position.set(0, 4.2, 12);
    group.add(canopy);
    const glassDoor = new THREE.Mesh(new THREE.BoxGeometry(7, 3.6, 0.5), glassMat);
    glassDoor.position.set(0, 2.0, 9.1);
    group.add(glassDoor);

    // Red Cross Emblem
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.3, 0.4), redMat);
    crossH.position.set(0, 12.5, 9.15);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(1.3, 4.5, 0.4), redMat);
    crossV.position.set(0, 12.5, 9.15);
    group.add(crossH, crossV);

    // Sign
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 2.6),
      new THREE.MeshBasicMaterial({ map: createSignTexture('HOSPITAL', '#ffffff', '#dc2626') })
    );
    sign.position.set(0, 16.2, 9.15);
    group.add(sign);

    // Rooftop helipad
    const pad = new THREE.Mesh(new THREE.BoxGeometry(12, 0.25, 12), helipadMat);
    pad.position.set(0, h + 0.38, -3);
    group.add(pad);

    this.landmarks.push({ type: 'hospital', name: 'VICE GENERAL HOSPITAL', x: centerX, z: centerZ + 13, radius: 7 });
  }

  _buildSchool(group, centerX, centerZ, chunkIndex) {
    const brickMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.8 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });

    // Main U-wing school building
    const main = new THREE.Mesh(new THREE.BoxGeometry(32, 10, 14), brickMat);
    main.position.set(0, 5.25, -6);
    main.castShadow = true;
    main.receiveShadow = true;
    group.add(main);
    this._registerBox(centerX, centerZ - 6, 32, 14, 0, 10.25, chunkIndex);

    for (const sx of [-11.5, 11.5]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(9, 9, 12), brickMat);
      wing.position.set(sx, 4.75, 7);
      wing.castShadow = true;
      group.add(wing);
      this._registerBox(centerX + sx, centerZ + 7, 9, 12, 0, 9.25, chunkIndex);
    }

    // Clock tower
    const tower = new THREE.Mesh(new THREE.BoxGeometry(5, 7, 5), trimMat);
    tower.position.set(0, 13.75, -6);
    tower.castShadow = true;
    group.add(tower);
    this._registerBox(centerX, centerZ - 6, 5, 5, 10.25, 17.25, chunkIndex);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.8, 4.5, 4), roofMat);
    spire.rotation.y = Math.PI / 4;
    spire.position.set(0, 19.5, -6);
    group.add(spire);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(13, 2.8),
      new THREE.MeshBasicMaterial({ map: createSignTexture('VICE HIGH SCHOOL', '#78350f', '#fef08a') })
    );
    sign.position.set(0, 8.6, 1.15);
    group.add(sign);

    this.landmarks.push({ type: 'school', name: 'VICE HIGH SCHOOL', x: centerX, z: centerZ + 11, radius: 7 });
  }

  _buildCafeBlock(group, centerX, centerZ, chunkIndex, facadeTextures, lobbyMat, rng) {
    const cafeWall = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.75 });
    const awningMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.5 });
    const tableMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const umbrellaMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.5 });

    // Cozy 2-story Cafe on front plot
    const cw = 18;
    const cd = 14;
    const ch = 8.5;
    const cafe = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), cafeWall);
    cafe.position.set(-7, ch / 2 + 0.25, -4);
    cafe.castShadow = true;
    cafe.receiveShadow = true;
    group.add(cafe);
    this._registerBox(centerX - 7, centerZ - 4, cw, cd, 0, ch + 0.25, chunkIndex);

    const awning = new THREE.Mesh(new THREE.BoxGeometry(cw - 2, 0.4, 3.2), awningMat);
    awning.position.set(-7, 3.8, 4.4);
    awning.rotation.x = 0.25;
    group.add(awning);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 2.2),
      new THREE.MeshBasicMaterial({ map: createSignTexture('NEON CAFE', '#1e293b', '#f472b6') })
    );
    sign.position.set(-7, 6.8, 3.15);
    group.add(sign);

    // Outdoor patio tables & umbrellas
    for (const tx of [-12, -7, -2]) {
      const table = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 10), tableMat);
      table.position.set(tx, 1.0, 9.5);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6), lobbyMat);
      pole.position.set(tx, 1.3, 9.5);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.7, 8), umbrellaMat);
      umb.position.set(tx, 2.6, 9.5);
      group.add(table, pole, umb);
    }

    // Companion building on the other half of the block
    const bMat = new THREE.MeshStandardMaterial({
      map: facadeTextures[Math.floor(rng() * facadeTextures.length)],
      roughness: 0.7,
    });
    const bMesh = new THREE.Mesh(new THREE.BoxGeometry(15, 16, 18), bMat);
    bMesh.position.set(11, 8.25, -2);
    bMesh.castShadow = true;
    group.add(bMesh);
    this._registerBox(centerX + 11, centerZ - 2, 15, 18, 0, 16.25, chunkIndex);

    this.landmarks.push({ type: 'cafe', name: 'NEON CAFE', x: centerX - 7, z: centerZ + 11, radius: 6.5 });
  }

  _buildDebugGrid() {
    const lineMat = new THREE.LineBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.6 });
    for (let i = 0; i <= GRID_SIZE; i++) {
      const pos = -HALF_WORLD + i * CHUNK_SPAN;
      const g1 = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(pos, 0.4, -HALF_WORLD),
        new THREE.Vector3(pos, 0.4, HALF_WORLD),
      ]);
      const g2 = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-HALF_WORLD, 0.4, pos),
        new THREE.Vector3(HALF_WORLD, 0.4, pos),
      ]);
      this.debugGridGroup.add(new THREE.Line(g1, lineMat));
      this.debugGridGroup.add(new THREE.Line(g2, lineMat));
    }
  }

  toggleDebugGrid() {
    this.debugGridGroup.visible = !this.debugGridGroup.visible;
  }

  updateStreaming(playerPos, streamRadius = 210) {
    let activeCount = 0;
    for (const chunk of this.chunks) {
      const dist = Math.hypot(chunk.centerX - playerPos.x, chunk.centerZ - playerPos.z);
      const isActive = dist <= streamRadius;
      chunk.active = isActive;
      chunk.group.visible = dist <= streamRadius + 75;
      if (isActive) activeCount++;
    }
    return activeCount;
  }

  getDistrictAt(x, z) {
    const gx = THREE.MathUtils.clamp(Math.floor((x + HALF_WORLD) / CHUNK_SPAN), 0, GRID_SIZE - 1);
    const gz = THREE.MathUtils.clamp(Math.floor((z + HALF_WORLD) / CHUNK_SPAN), 0, GRID_SIZE - 1);
    return getDistrictName(gx, gz);
  }

  // Returns highest rooftop or ground Y beneath (x, z) that is at or below currentY + stepHeight
  getSupportHeight(x, z, currentY, radius = 0.5) {
    let supportY = 0;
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

  // True 3D circle-vs-AABB collision: ignores boxes whose roof is below pos.y
  resolveCollisions(pos, radius, entityHeight = 1.8) {
    let hit = false;
    const limit = HALF_WORLD + ROAD_WIDTH / 2 - radius;
    if (pos.x < -limit) { pos.x = -limit; hit = true; }
    if (pos.x > limit) { pos.x = limit; hit = true; }
    if (pos.z < -limit) { pos.z = -limit; hit = true; }
    if (pos.z > limit) { pos.z = limit; hit = true; }

    for (const box of this.colliders) {
      // Vertical overlap check so flying/rooftop entities clear lower roofs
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
    this.lampMat.emissiveIntensity = 0.1 + nightAmount * 2.2;
    const windowGlow = 0.08 + nightAmount * 0.65;
    for (const mat of this.buildingMats) {
      mat.emissiveIntensity = windowGlow;
    }
  }
}
