import * as THREE from 'three';

export const WEAPONS = [
  // 1-4: Hand Combat
  { id: 'fists', name: 'FISTS', category: 'HAND', type: 'melee', anim: 'fists', model: 'none', damage: 32, range: 3.1, arc: 1.5, cooldown: 0.30, ammoPerMag: Infinity, reserveAmmo: Infinity, knockback: 11 },
  { id: 'knuckles', name: 'BRASS KNUCKLES', category: 'HAND', type: 'melee', anim: 'knuckles', model: 'none', damage: 46, range: 3.2, arc: 1.5, cooldown: 0.28, ammoPerMag: Infinity, reserveAmmo: Infinity, knockback: 15 },
  { id: 'boxing', name: 'BOXING GLOVES', category: 'HAND', type: 'melee', anim: 'boxing', model: 'boxing', damage: 40, range: 3.3, arc: 1.6, cooldown: 0.23, ammoPerMag: Infinity, reserveAmmo: Infinity, knockback: 16 },
  { id: 'kick', name: 'MARTIAL KICK', category: 'HAND', type: 'melee', anim: 'kick', model: 'none', damage: 55, range: 3.6, arc: 1.7, cooldown: 0.42, ammoPerMag: Infinity, reserveAmmo: Infinity, knockback: 24 },

  // 5-11: Melee Weapons
  { id: 'bat', name: 'BASEBALL BAT', category: 'MELEE', type: 'melee', anim: 'melee', model: 'bat', damage: 60, range: 4.0, arc: 1.9, cooldown: 0.48, ammoPerMag: Infinity, reserveAmmo: Infinity, knockback: 18 },
  { id: 'crowbar', name: 'CROWBAR', category: 'MELEE', type: 'melee', anim: 'melee', model: 'crowbar', damage: 58, range: 3.8, arc: 1.8, cooldown: 0.42, ammoPerMag: Infinity, reserveAmmo: Infinity, knockback: 16 },
  { id: 'machete', name: 'MACHETE', category: 'MELEE', type: 'melee', anim: 'melee', model: 'blade', damage: 72, range: 3.9, arc: 1.9, cooldown: 0.38, ammoPerMag: Infinity, reserveAmmo: Infinity, knockback: 13 },
  { id: 'katana', name: 'KATANA', category: 'MELEE', type: 'melee', anim: 'melee', model: 'katana', damage: 95, range: 4.6, arc: 2.1, cooldown: 0.34, ammoPerMag: Infinity, reserveAmmo: Infinity, knockback: 15 },
  { id: 'axe', name: 'FIRE AXE', category: 'MELEE', type: 'melee', anim: 'melee', model: 'axe', damage: 105, range: 4.2, arc: 1.9, cooldown: 0.56, ammoPerMag: Infinity, reserveAmmo: Infinity, knockback: 22 },
  { id: 'hammer', name: 'SLEDGEHAMMER', category: 'MELEE', type: 'melee', anim: 'melee', model: 'hammer', damage: 130, range: 4.3, arc: 2.0, cooldown: 0.68, ammoPerMag: Infinity, reserveAmmo: Infinity, knockback: 32 },
  { id: 'chainsaw', name: 'CHAINSAW', category: 'MELEE', type: 'melee', anim: 'melee', model: 'chainsaw', damage: 45, range: 3.9, arc: 1.7, cooldown: 0.12, ammoPerMag: Infinity, reserveAmmo: Infinity, knockback: 8 },

  // 12-15: Pistols
  { id: 'pistol', name: '9MM PISTOL', category: 'PISTOL', type: 'hitscan', anim: 'gun', model: 'pistol', damage: 36, range: 65, pellets: 1, spread: 0.018, cooldown: 0.24, ammoPerMag: 12, reserveAmmo: 120, knockback: 9 },
  { id: 'silenced', name: 'SILENCED 9MM', category: 'PISTOL', type: 'hitscan', anim: 'gun', model: 'silenced', damage: 34, range: 68, pellets: 1, spread: 0.012, cooldown: 0.22, ammoPerMag: 15, reserveAmmo: 120, knockback: 7, silent: true },
  { id: 'revolver', name: 'REVOLVER .357', category: 'PISTOL', type: 'hitscan', anim: 'gun', model: 'revolver', damage: 72, range: 75, pellets: 1, spread: 0.012, cooldown: 0.42, ammoPerMag: 6, reserveAmmo: 72, knockback: 16 },
  { id: 'deagle', name: 'DESERT EAGLE', category: 'PISTOL', type: 'hitscan', anim: 'gun', model: 'deagle', damage: 85, range: 78, pellets: 1, spread: 0.015, cooldown: 0.38, ammoPerMag: 7, reserveAmmo: 70, knockback: 18 },

  // 16-20: SMGs & Shotguns
  { id: 'smg', name: 'MICRO SMG', category: 'SMG', type: 'hitscan', anim: 'gun', model: 'smg', damage: 20, range: 55, pellets: 1, spread: 0.055, cooldown: 0.085, ammoPerMag: 32, reserveAmmo: 256, knockback: 5 },
  { id: 'mp5', name: 'MP5 TACTICAL', category: 'SMG', type: 'hitscan', anim: 'gun', model: 'mp5', damage: 24, range: 64, pellets: 1, spread: 0.032, cooldown: 0.095, ammoPerMag: 30, reserveAmmo: 240, knockback: 6 },
  { id: 'p90', name: 'P90 PDW', category: 'SMG', type: 'hitscan', anim: 'gun', model: 'p90', damage: 21, range: 62, pellets: 1, spread: 0.038, cooldown: 0.072, ammoPerMag: 50, reserveAmmo: 300, knockback: 5 },
  { id: 'shotgun', name: 'PUMP SHOTGUN', category: 'SHOTGUN', type: 'hitscan', anim: 'gun', model: 'shotgun', damage: 18, range: 36, pellets: 7, spread: 0.095, cooldown: 0.72, ammoPerMag: 8, reserveAmmo: 64, knockback: 14 },
  { id: 'sawedoff', name: 'SAWED-OFF', category: 'SHOTGUN', type: 'hitscan', anim: 'gun', model: 'sawedoff', damage: 22, range: 26, pellets: 8, spread: 0.135, cooldown: 0.58, ammoPerMag: 2, reserveAmmo: 48, knockback: 20 },

  // 21-27: Rifles, Heavy & Gadgets/Throwables
  { id: 'ak47', name: 'AK-47', category: 'RIFLE', type: 'hitscan', anim: 'gun', model: 'ak47', damage: 34, range: 90, pellets: 1, spread: 0.028, cooldown: 0.11, ammoPerMag: 30, reserveAmmo: 240, knockback: 9 },
  { id: 'm4', name: 'M4 CARBINE', category: 'RIFLE', type: 'hitscan', anim: 'gun', model: 'm4', damage: 31, range: 95, pellets: 1, spread: 0.019, cooldown: 0.095, ammoPerMag: 30, reserveAmmo: 240, knockback: 8 },
  { id: 'sniper', name: 'SCOPED SNIPER', category: 'RIFLE', type: 'hitscan', anim: 'gun', model: 'sniper', damage: 175, range: 210, pellets: 1, spread: 0.001, cooldown: 1.05, ammoPerMag: 5, reserveAmmo: 40, knockback: 26, hasScope: true },
  { id: 'minigun', name: 'M134 MINIGUN', category: 'HEAVY', type: 'hitscan', anim: 'gun', model: 'minigun', damage: 22, range: 85, pellets: 1, spread: 0.062, cooldown: 0.045, ammoPerMag: 200, reserveAmmo: 600, knockback: 6 },
  { id: 'rpg', name: 'RPG-7 LAUNCHER', category: 'HEAVY', type: 'projectile', anim: 'gun', model: 'rpg', damage: 220, blastRadius: 13.5, speed: 62, range: 140, cooldown: 1.2, ammoPerMag: 1, reserveAmmo: 12, knockback: 30 },
  { id: 'frag', name: 'FRAG GRENADE', category: 'THROWABLE', type: 'throwable', anim: 'throw', model: 'grenade', damage: 160, blastRadius: 11.0, speed: 24, cooldown: 0.7, ammoPerMag: 1, reserveAmmo: 8, knockback: 26 },
  { id: 'molotov', name: 'MOLOTOV COCKTAIL', category: 'INCENDIARY', type: 'incendiary', anim: 'throw', model: 'molotov', damage: 95, blastRadius: 8.5, speed: 22, cooldown: 0.75, ammoPerMag: 1, reserveAmmo: 6, knockback: 10 },
  { id: 'c4', name: 'REMOTE CHARGE (C4)', category: 'GADGET', type: 'remote', anim: 'throw', model: 'c4', damage: 240, blastRadius: 14.0, cooldown: 0.5, ammoPerMag: 1, reserveAmmo: 6, knockback: 32 },
];

// Quick-number keys 1-9 map across Hand, Melee, Pistol, Shotgun, Sniper, Frag, Molotov, C4, RPG
export const QUICK_SLOTS = [0, 7, 11, 18, 22, 25, 26, 27, 24];

export const WEAPON_NODE_MAP = {
  fists: null,
  knuckles: null,
  boxing: null,
  kick: null,
  bat: 'Shovel',
  crowbar: 'Shovel',
  machete: 'Knife_1',
  katana: 'Knife_2',
  axe: 'Shovel',
  hammer: 'Shovel',
  chainsaw: 'ShortCannon',
  pistol: 'Pistol',
  silenced: 'Pistol',
  revolver: 'Revolver',
  deagle: 'Revolver_Small',
  smg: 'SMG',
  mp5: 'SMG',
  p90: 'SMG',
  shotgun: 'Shotgun',
  sawedoff: 'ShortCannon',
  ak47: 'AK',
  m4: 'AK',
  sniper: 'Sniper',
  minigun: 'GrenadeLauncher',
  rpg: 'RocketLauncher',
  frag: 'GrenadeLauncher',
  molotov: 'Knife_1',
  c4: 'Revolver_Small',
};

export const WEAPON_FBX_MAP = {
  pistol: 'weapons_pistol_1',
  silenced: 'weapons_pistol_2',
  revolver: 'weapons_revolver_1',
  deagle: 'weapons_pistol_5',
  smg: 'weapons_submachinegun_1',
  mp5: 'weapons_submachinegun_2',
  p90: 'weapons_submachinegun_4',
  shotgun: 'weapons_shotgun_1',
  sawedoff: 'weapons_shotgun_sawedoff',
  ak47: 'weapons_assaultrifle_1',
  m4: 'weapons_assaultrifle2_1',
  sniper: 'weapons_sniperrifle_1',
  minigun: 'weapons_bullpup_1',
};

export function getWeaponProfile(weapon) {
  if (!weapon) return 'unarmed';
  if (weapon.category === 'HAND') return 'unarmed';
  if (weapon.category === 'MELEE') return 'melee';
  if (weapon.category === 'PISTOL') return 'pistol';
  if (weapon.category === 'SMG' || weapon.category === 'SHOTGUN' || weapon.category === 'RIFLE') {
    return weapon.hasScope ? 'sniper' : 'rifle';
  }
  if (weapon.category === 'HEAVY') return 'heavy';
  return 'throwable';
}

export function canDriveBy(vehicle) {
  return Boolean(vehicle && !vehicle.isTank && !vehicle.isAir);
}

export function isDriveByWeapon(weapon) {
  return weapon.category === 'PISTOL' || weapon.category === 'SMG';
}

// Normalized device coordinates, shared with the HUD.
export const SIGHT_Y = 0.32;

export class CombatSystem {
  constructor(scene, world, audio, dialogue, wanted, assetManager = null, combatGate = null) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.dialogue = dialogue;
    this.wanted = wanted;
    this.assetManager = assetManager;
    this.combatGate = combatGate;
    this.fbxWeaponCache = new Map();

    this.currentIndex = 0;
    this.ammoState = WEAPONS.map((w) => ({
      mag: w.ammoPerMag,
      reserve: w.reserveAmmo,
    }));

    this.cooldown = 0;
    this.reloadTimer = 0;
    this.hitMarkerTimer = 0;
    this.comboStep = 0;
    this.comboResetTimer = 0;

    this.tracers = [];
    this.rockets = [];
    this.throwables = [];
    this.fireZones = [];
    this.remoteCharges = [];
    this.scorchMarks = [];
    this.explosions = [];
    this.particles = [];
    this.muzzleFlashTimer = 0;

    // Sniper scope state
    this.scoped = false;
    this.scopeZoom = 2; // 2x or 4x

    this.flashGeo = new THREE.SphereGeometry(0.28, 8, 8);
    this.flashMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9 });
    this.muzzleFlash = new THREE.Mesh(this.flashGeo, this.flashMat);
    this.muzzleFlash.visible = false;
    this.scene.add(this.muzzleFlash);

    this.weaponMeshes = {};
    this._attachedPlayer = null;
  }

  attachToPlayer(player) {
    if (this._attachedPlayer === player) return;
    this._attachedPlayer = player;
    const mount = player.rig.rightArmPivot;
    const leftMount = player.rig.leftArmPivot;

    const gunMetal = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.78, roughness: 0.28 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.7 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.18 });

    const makeGun = (len, h, col = 0x1f2937, barrelLen = 0.22, stock = false) => {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: col, metalness: 0.7, roughness: 0.3 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.12, h, len), mat);
      body.position.set(0, 0.06, len * 0.4);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.22, 0.11), darkMat);
      grip.position.set(0, -0.07, 0.02);
      grip.rotation.x = 0.2;
      g.add(body, grip);
      if (barrelLen > 0) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, barrelLen, 8), gunMetal);
        b.rotation.x = Math.PI / 2;
        b.position.set(0, 0.08, len * 0.85 + barrelLen * 0.4);
        g.add(b);
      }
      if (stock) {
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.28), woodMat);
        st.position.set(0, 0.03, -0.15);
        g.add(st);
      }
      g.position.set(0, -0.46, 0.18);
      g.rotation.x = Math.PI * 0.5;
      g.visible = false;
      mount.add(g);
      return g;
    };

    // Melee models
    const bat = new THREE.Group();
    const batShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.028, 1.05, 8), woodMat);
    batShaft.position.y = 0.35;
    bat.add(batShaft);
    bat.position.set(0, -0.48, 0.14);
    bat.rotation.x = Math.PI * 0.48;
    bat.visible = false;
    mount.add(bat);
    this.weaponMeshes.bat = bat;

    const crowbar = new THREE.Group();
    const cbar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.95, 8), new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.6 }));
    cbar.position.y = 0.32;
    crowbar.add(cbar);
    crowbar.position.set(0, -0.48, 0.14);
    crowbar.rotation.x = Math.PI * 0.48;
    crowbar.visible = false;
    mount.add(crowbar);
    this.weaponMeshes.crowbar = crowbar;

    const blade = new THREE.Group();
    const bMetal = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.72, 0.12), steelMat);
    bMetal.position.y = 0.28;
    blade.add(bMetal);
    blade.position.set(0, -0.48, 0.14);
    blade.rotation.x = Math.PI * 0.48;
    blade.visible = false;
    mount.add(blade);
    this.weaponMeshes.blade = blade;

    const katana = new THREE.Group();
    const kBlade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.25, 0.08), steelMat);
    kBlade.position.y = 0.55;
    katana.add(kBlade);
    katana.position.set(0, -0.48, 0.14);
    katana.rotation.x = Math.PI * 0.48;
    katana.visible = false;
    mount.add(katana);
    this.weaponMeshes.katana = katana;

    const axe = new THREE.Group();
    const aH = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 8), woodMat);
    aH.position.y = 0.35;
    const aHead = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.32), new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.5 }));
    aHead.position.set(0, 0.75, 0.12);
    axe.add(aH, aHead);
    axe.position.set(0, -0.48, 0.14);
    axe.rotation.x = Math.PI * 0.48;
    axe.visible = false;
    mount.add(axe);
    this.weaponMeshes.axe = axe;

    const hammer = new THREE.Group();
    const hShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.05, 8), woodMat);
    hShaft.position.y = 0.35;
    const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.38), gunMetal);
    hHead.position.y = 0.82;
    hammer.add(hShaft, hHead);
    hammer.position.set(0, -0.48, 0.14);
    hammer.rotation.x = Math.PI * 0.48;
    hammer.visible = false;
    mount.add(hammer);
    this.weaponMeshes.hammer = hammer;

    const chainsaw = makeGun(0.55, 0.22, 0xf97316, 0.55, false);
    this.weaponMeshes.chainsaw = chainsaw;

    // Boxing gloves on both hands
    const boxingR = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshToonMaterial({ color: 0xef4444 }));
    boxingR.position.set(0, -0.48, 0);
    boxingR.visible = false;
    mount.add(boxingR);
    this.boxingLeft = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), new THREE.MeshToonMaterial({ color: 0xef4444 }));
    this.boxingLeft.position.set(0, -0.48, 0);
    this.boxingLeft.visible = false;
    leftMount.add(this.boxingLeft);
    this.weaponMeshes.boxing = boxingR;

    // Guns
    this.weaponMeshes.pistol = makeGun(0.36, 0.13, 0x1f2937, 0.08);
    this.weaponMeshes.silenced = makeGun(0.36, 0.13, 0x111827, 0.24);
    this.weaponMeshes.revolver = makeGun(0.42, 0.15, 0x94a3b8, 0.16);
    this.weaponMeshes.deagle = makeGun(0.46, 0.16, 0xcbd5e1, 0.12);
    this.weaponMeshes.smg = makeGun(0.48, 0.18, 0x1f2937, 0.22);
    this.weaponMeshes.mp5 = makeGun(0.56, 0.18, 0x111827, 0.28, true);
    this.weaponMeshes.p90 = makeGun(0.58, 0.2, 0x334155, 0.16, true);
    this.weaponMeshes.shotgun = makeGun(0.68, 0.15, 0x334155, 0.42, true);
    this.weaponMeshes.sawedoff = makeGun(0.46, 0.15, 0x78350f, 0.22, false);
    this.weaponMeshes.ak47 = makeGun(0.68, 0.18, 0x92400e, 0.42, true);
    this.weaponMeshes.m4 = makeGun(0.68, 0.18, 0x1e293b, 0.4, true);
    this.weaponMeshes.sniper = makeGun(0.75, 0.16, 0x365314, 0.65, true);
    this.weaponMeshes.minigun = makeGun(0.72, 0.28, 0x334155, 0.52, false);

    // Throwable / Gadget models
    const gren = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshStandardMaterial({ color: 0x3f6212 }));
    gren.position.set(0, -0.46, 0.14);
    gren.visible = false;
    mount.add(gren);
    this.weaponMeshes.grenade = gren;

    const mol = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.26, 8), new THREE.MeshStandardMaterial({ color: 0xd97706, transparent: true, opacity: 0.85 }));
    mol.position.set(0, -0.46, 0.14);
    mol.visible = false;
    mount.add(mol);
    this.weaponMeshes.molotov = mol;

    const c4m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.22), new THREE.MeshStandardMaterial({ color: 0x334155 }));
    c4m.position.set(0, -0.46, 0.14);
    c4m.visible = false;
    mount.add(c4m);
    this.weaponMeshes.c4 = c4m;

    // RPG-7
    const rpg = new THREE.Group();
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.35, 10), new THREE.MeshStandardMaterial({ color: 0x365314 }));
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0.05, 0.16, 0.3);
    const warhead = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.36, 8), new THREE.MeshStandardMaterial({ color: 0x991b1b }));
    warhead.rotation.x = Math.PI / 2;
    warhead.position.set(0.05, 0.16, 1.1);
    rpg.add(tube, warhead);
    rpg.position.set(0.04, -0.36, 0.2);
    rpg.rotation.x = Math.PI * 0.46;
    rpg.visible = false;
    mount.add(rpg);
    this.weaponMeshes.rpg = rpg;

    this._syncWeaponVisibility();
  }

  getCurrentWeapon() {
    return WEAPONS[this.currentIndex];
  }

  getAmmoInfo() {
    const w = WEAPONS[this.currentIndex];
    const st = this.ammoState[this.currentIndex];
    return {
      weapon: w,
      index: this.currentIndex,
      total: WEAPONS.length,
      mag: st.mag,
      reserve: st.reserve,
      reloading: this.reloadTimer > 0,
      hitMarker: this.hitMarkerTimer > 0,
    };
  }

  toggleScope() {
    const w = this.getCurrentWeapon();
    if (!w.hasScope) {
      this.scoped = false;
      return false;
    }
    this.scoped = !this.scoped;
    this.audio?.playBlip?.(this.scoped ? 620 : 420, 0.04);
    return this.scoped;
  }

  cycleScopeZoom() {
    if (!this.scoped) return;
    this.scopeZoom = this.scopeZoom === 2 ? 4 : 2;
    this.audio?.playBlip?.(740, 0.035);
  }

  exitScope() {
    this.scoped = false;
  }

  selectWeapon(index) {
    const wrapped = ((index % WEAPONS.length) + WEAPONS.length) % WEAPONS.length;
    if (wrapped === this.currentIndex) return;
    this.currentIndex = wrapped;
    this.reloadTimer = 0;
    if (!WEAPONS[this.currentIndex].hasScope) this.scoped = false;
    this._syncWeaponVisibility();
    const w = WEAPONS[this.currentIndex];
    if (w.type === 'melee') this.audio?.playWeaponDraw?.();
    else this.audio?.playReload?.();
  }

  cycleDriveByWeapon(delta) {
    let index = this.currentIndex;
    do {
      index = (index + delta + WEAPONS.length) % WEAPONS.length;
    } while (!isDriveByWeapon(WEAPONS[index]));
    this.selectWeapon(index);
  }

  cycleWeapon(delta) {
    this.selectWeapon(this.currentIndex + delta);
  }

  _syncWeaponVisibility() {
    const w = WEAPONS[this.currentIndex];
    const activeModel = w.model;
    for (const [id, mesh] of Object.entries(this.weaponMeshes)) {
      mesh.visible = id === activeModel;
    }
    if (this.boxingLeft) {
      this.boxingLeft.visible = activeModel === 'boxing';
    }

    // Update Wilhelm's real 43-bone skeletal stance & hand-gripped glTF weapon node
    if (this._attachedPlayer) {
      const profile = getWeaponProfile(w);
      this._attachedPlayer.setWeaponProfile?.(profile);
      const nodeName = WEAPON_NODE_MAP[w.id] ?? null;
      this._attachedPlayer.setBuiltinWeapon?.(nodeName);
    }
  }

  startReload() {
    const w = WEAPONS[this.currentIndex];
    const st = this.ammoState[this.currentIndex];
    if (w.ammoPerMag === Infinity || this.reloadTimer > 0) return;
    if (st.mag >= w.ammoPerMag || st.reserve <= 0) return;
    this.reloadTimer = w.id === 'rpg' || w.id === 'minigun' ? 1.5 : 0.95;
    this.audio?.playReload?.();
  }

  _finishReload() {
    const w = WEAPONS[this.currentIndex];
    const st = this.ammoState[this.currentIndex];
    const needed = w.ammoPerMag - st.mag;
    const load = Math.min(needed, st.reserve);
    st.mag += load;
    st.reserve -= load;
  }

  // Dedicated quick martial-arts kick (K key)
  performQuickKick(player, traffic, peds, nemesis, mission = null) {
    if (player.vehicle || this.cooldown > 0) return;
    const kickWeapon = WEAPONS[3]; // MARTIAL KICK
    this.cooldown = kickWeapon.cooldown;
    this._performMelee(kickWeapon, player, traffic, peds, nemesis, true, mission);
  }

  // Tank 120mm cannon shot when driving RHINO TANK
  fireTankCannon(tank, cameraYaw) {
    if (!tank || !tank.isTank || tank.cannonCooldown > 0) return;
    tank.cannonCooldown = 1.1;
    this.audio?.playExplosion?.();

    const worldYaw = tank.yaw + tank.turretYaw;
    const dir = new THREE.Vector3(Math.sin(worldYaw), 0.06, Math.cos(worldYaw)).normalize();
    const start = tank.position.clone().add(new THREE.Vector3(0, 1.8, 0)).addScaledVector(dir, 3.8);

    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    shell.position.copy(start);
    this.scene.add(shell);

    this.rockets.push({
      mesh: shell,
      pos: start,
      vel: dir.multiplyScalar(78),
      gravity: 9.5,
      damage: 260,
      blastRadius: 15,
      life: 2.5,
      fromTank: true,
    });
  }

  tryAttack(player, cameraYaw, cameraPitch, traffic, peds, nemesis, mission = null) {
    if (player.vehicle) {
      if (player.vehicle.isTank) {
        this.fireTankCannon(player.vehicle, cameraYaw);
        return;
      }
      if (!canDriveBy(player.vehicle) || !isDriveByWeapon(this.getCurrentWeapon())) return;
    }
    if (this.cooldown > 0 || this.reloadTimer > 0) return;

    const w = WEAPONS[this.currentIndex];
    const st = this.ammoState[this.currentIndex];

    if (w.ammoPerMag !== Infinity && st.mag <= 0) {
      if (st.reserve > 0) this.startReload();
      else {
        this.audio?.playDryFire?.();
        this.cooldown = 0.25;
      }
      return;
    }

    this.cooldown = w.cooldown;
    if (w.ammoPerMag !== Infinity) {
      st.mag -= 1;
      if (st.mag === 0 && st.reserve > 0) this.startReload();
    }

    const aimForward = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
    if (!player.vehicle && w.type !== 'melee') {
      player.yaw = Math.atan2(aimForward.x, aimForward.z);
    }

    if (w.type === 'melee') {
      this._performMelee(w, player, traffic, peds, nemesis, false, mission);
    } else if (w.type === 'hitscan') {
      this._performHitscan(w, player, cameraYaw, traffic, peds, nemesis, mission);
    } else if (w.type === 'projectile') {
      this._launchRocket(w, player, traffic, peds, nemesis, mission);
    } else if (w.type === 'throwable' || w.type === 'incendiary') {
      this._throwItem(w, player, cameraYaw, cameraPitch);
    } else if (w.type === 'remote') {
      this._placeRemoteCharge(w, player);
    }
  }

  _throwItem(w, player, cameraYaw, cameraPitch) {
    player.triggerAttackAnim('melee', 0);
    this.audio?.playBatSwing?.();

    const dir = new THREE.Vector3(
      -Math.sin(cameraYaw) * Math.cos(cameraPitch * 0.4),
      0.38 - Math.sin((cameraPitch - 0.2) * 0.5) * 0.45,
      -Math.cos(cameraYaw) * Math.cos(cameraPitch * 0.4)
    ).normalize();
    const start = player.position.clone().add(new THREE.Vector3(0, 1.5, 0)).addScaledVector(dir, 0.9);

    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 8),
      new THREE.MeshStandardMaterial({ color: w.type === 'incendiary' ? 0xf97316 : 0x3f6212, emissive: w.type === 'incendiary' ? 0xea580c : 0x000000 })
    );
    mesh.position.copy(start);
    this.scene.add(mesh);

    this.throwables.push({
      mesh,
      kind: w.type,
      pos: start,
      vel: dir.multiplyScalar(w.speed),
      damage: w.damage,
      blastRadius: w.blastRadius,
      fuse: w.type === 'incendiary' ? 3.5 : 1.65,
    });
  }

  _placeRemoteCharge(w, player) {
    player.triggerAttackAnim('melee', 0);
    this.audio?.playReload?.();
    const forward = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
    const pos = player.position.clone().addScaledVector(forward, 1.1);
    pos.y += 0.12;

    const grp = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.36), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    led.position.y = 0.08;
    grp.add(box, led);
    grp.position.copy(pos);
    this.scene.add(grp);

    this.remoteCharges.push({
      mesh: grp,
      pos,
      damage: w.damage,
      blastRadius: w.blastRadius,
    });
  }

  detonateRemoteCharges(player, traffic, peds, nemesis, mission = null) {
    if (this.remoteCharges.length === 0) return false;
    while (this.remoteCharges.length > 0) {
      const c = this.remoteCharges.pop();
      this.scene.remove(c.mesh);
      this._explode(c.pos, c.blastRadius, c.damage, player, traffic, peds, nemesis, mission);
    }
    return true;
  }

  _performMelee(w, player, traffic, peds, nemesis, forceKick = false, mission = null) {
    this.comboStep = (this.comboStep + 1) % 3;
    this.comboResetTimer = 0.95;
    const animName = forceKick ? 'kick' : w.anim;
    player.triggerAttackAnim(animName, this.comboStep);

    if (w.category === 'HAND' || forceKick) {
      this.audio?.playPunch?.();
    } else if (w.id === 'katana' || w.id === 'machete') {
      this.audio?.playBladeSwing?.();
    } else {
      this.audio?.playBatSwing?.();
    }

    const forward = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
    const origin = player.position.clone().add(new THREE.Vector3(0, 1.1, 0));
    let landedHit = false;

    for (let i = peds.peds.length - 1; i >= 0; i--) {
      const ped = peds.peds[i];
      const to = ped.position.clone().sub(player.position);
      const dist = Math.hypot(to.x, to.z);
      if (dist > w.range) continue;
      to.y = 0;
      if (dist > 0.01) to.normalize();
      if (to.dot(forward) < Math.cos(w.arc * 0.5)) continue;

      landedHit = true;
      this._spawnSparks(ped.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xfde047, 5);
      const killed = peds.damagePed(i, w.damage, to.multiplyScalar(w.knockback), player, this.wanted, this.dialogue);
      if (killed) this.wanted.reportCrime(1);
    }

    // Hit Mission 01 Goons
    if (mission?.goons?.length) {
      for (let i = mission.goons.length - 1; i >= 0; i--) {
        const g = mission.goons[i];
        const to = g.position.clone().sub(player.position);
        const dist = Math.hypot(to.x, to.z);
        if (dist > w.range + g.radius) continue;
        to.y = 0;
        if (dist > 0.01) to.normalize();
        if (to.dot(forward) < Math.cos(w.arc * 0.55)) continue;
        landedHit = true;
        this._spawnSparks(g.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xfbbf24, 6);
        mission.damageGoon(i, w.damage, to.multiplyScalar(w.knockback * 0.8), forceKick || w.id === 'kick', player);
      }
    }

    // Hit on-foot Nemesis NPC
    if (nemesis?.activeNemesis) {
      const n = nemesis.activeNemesis;
      const to = n.position.clone().sub(player.position);
      const dist = Math.hypot(to.x, to.z);
      if (dist <= w.range + n.radius) {
        to.y = 0;
        if (dist > 0.01) to.normalize();
        if (to.dot(forward) >= Math.cos(w.arc * 0.55)) {
          landedHit = true;
          this._spawnSparks(n.position.clone().add(new THREE.Vector3(0, 1.3, 0)), 0xc084fc, 7);
          nemesis.damageNemesis(w.damage, player, to.multiplyScalar(w.knockback * 0.7));
        }
      }
    }

    for (const v of traffic.vehicles) {
      const to = v.position.clone().sub(player.position);
      const dist = Math.hypot(to.x, to.z);
      if (dist > w.range + v.radius) continue;
      to.y = 0;
      if (dist > 0.01) to.normalize();
      if (to.dot(forward) < Math.cos(w.arc * 0.6)) continue;

      landedHit = true;
      const hitPos = origin.clone().addScaledVector(forward, Math.min(dist, w.range * 0.85));
      this._spawnSparks(hitPos, 0xfbbf24, 6);
      this.audio?.playMetalHit?.();
      this._damageVehicle(v, w.damage);
    }

    if (landedHit) {
      this.hitMarkerTimer = 0.14;
      this.audio?.playHitMarker?.();
    }
  }

  _traceShot(origin, dir, range, player, traffic, peds, nemesis, mission) {
    let bestT = range;
    let hitTarget = null;

    for (const box of this.world.colliders) {
      const t = this._rayAABB(origin, dir, box);
      if (t !== null && t > 0 && t < bestT) {
        bestT = t;
        hitTarget = { kind: 'wall' };
      }
    }

    for (let i = 0; i < peds.peds.length; i++) {
      const ped = peds.peds[i];
      const center = ped.position.clone().add(new THREE.Vector3(0, 1.05, 0));
      const t = this._raySphere(origin, dir, center, 0.85);
      if (t !== null && t > 0 && t < bestT) {
        bestT = t;
        hitTarget = { kind: 'ped', index: i };
      }
    }

    for (const v of traffic.vehicles) {
      if (v === player.vehicle) continue;
      // Test the visible body, not the much larger traffic collision sphere.
      const t = v.rayDistance(origin, dir, bestT);
      if (t !== null && t > 0 && t < bestT) {
        bestT = t;
        hitTarget = { kind: 'vehicle', vehicle: v };
      }
    }

    if (nemesis?.activeNemesis) {
      const n = nemesis.activeNemesis;
      const center = n.position.clone().add(new THREE.Vector3(0, 1.2, 0));
      const t = this._raySphere(origin, dir, center, 1.0);
      if (t !== null && t > 0 && t < bestT) {
        bestT = t;
        hitTarget = { kind: 'nemesis' };
      }
    }

    if (mission?.goons?.length) {
      for (let i = 0; i < mission.goons.length; i++) {
        const g = mission.goons[i];
        const center = g.position.clone().add(new THREE.Vector3(0, 1.15, 0));
        const t = this._raySphere(origin, dir, center, 0.9);
        if (t !== null && t > 0 && t < bestT) {
          bestT = t;
          hitTarget = { kind: 'goon', index: i };
        }
      }
    }

    if (dir.y < 0 && origin.y >= 0 && -origin.y / dir.y < bestT) {
      return { bestT: -origin.y / dir.y, hitTarget: { kind: 'ground' } };
    }
    return { bestT, hitTarget };
  }

  get sightY() {
    if (this.scoped) return 0;
    // Preserve the sight angle as the chase camera zooms from its 62° FOV.
    return SIGHT_Y * Math.tan(THREE.MathUtils.degToRad(31)) /
      Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
  }

  _aimDirection(origin, range, player, traffic, peds, nemesis, mission) {
    const camera = this.camera;
    camera.updateMatrixWorld();
    const ray = new THREE.Raycaster();
    ray.setFromCamera({ x: 0, y: this.sightY }, camera);
    const { direction, origin: eye } = ray.ray;
    const { bestT } = this._traceShot(eye, direction, range + eye.distanceTo(origin),
      player, traffic, peds, nemesis, mission);
    const toTarget = ray.ray.at(bestT, new THREE.Vector3()).sub(origin);
    // Never turn a shot backwards if the chase camera is behind a wall.
    return toTarget.dot(direction) > 0 ? toTarget.normalize() : direction;
  }

  _performHitscan(w, player, cameraYaw, traffic, peds, nemesis, mission = null) {
    if (!player.vehicle) player.triggerAttackAnim(w.anim, 0);
    this.audio?.playGunshot?.(w.id);

    const right = new THREE.Vector3(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));
    const origin = player.position.clone().addScaledVector(right, 0.28);
    origin.y += 1.38;
    const baseDir = this._aimDirection(origin, w.range, player, traffic, peds, nemesis, mission);
    const muzzlePos = origin.clone().addScaledVector(baseDir, 0.65);
    if (!w.silent) {
      this.muzzleFlash.position.copy(muzzlePos);
      this.muzzleFlash.scale.setScalar(w.category === 'SHOTGUN' ? 1.5 : 1.0);
      this.muzzleFlash.visible = true;
      this.muzzleFlashTimer = 0.045;
    }

    let hitSomething = false;
    const pellets = w.pellets || 1;

    for (let p = 0; p < pellets; p++) {
      const dir = baseDir.clone();
      // Keep single bullets on the sight. Shotguns retain their pellet cone.
      if (pellets > 1) {
        const theta = Math.random() * Math.PI * 2;
        const radius = Math.sqrt(Math.random()) * w.spread * 0.5;
        const up = right.clone().cross(baseDir).normalize();
        dir.addScaledVector(right, Math.cos(theta) * radius)
          .addScaledVector(up, Math.sin(theta) * radius).normalize();
      }

      const { bestT, hitTarget } = this._traceShot(origin, dir, w.range, player, traffic, peds, nemesis, mission);
      const hitPoint = origin.clone().addScaledVector(dir, bestT);
      this._spawnTracer(muzzlePos, hitPoint, w.id === 'sniper' ? 0x38bdf8 : 0xfef08a);

      if (hitTarget?.kind === 'ped') {
        hitSomething = true;
        this._spawnSparks(hitPoint, 0xef4444, 4);
        const push = dir.clone().setY(0).normalize().multiplyScalar(w.knockback);
        peds.damagePed(hitTarget.index, w.damage, push, player, this.wanted, this.dialogue);
        if (!w.silent) this.wanted.reportCrime(1);
      } else if (hitTarget?.kind === 'goon') {
        hitSomething = true;
        this._spawnSparks(hitPoint, 0xfbbf24, 5);
        const push = dir.clone().setY(0).normalize().multiplyScalar(w.knockback * 0.5);
        mission.damageGoon(hitTarget.index, w.damage, push, false, player);
      } else if (hitTarget?.kind === 'nemesis') {
        hitSomething = true;
        this._spawnSparks(hitPoint, 0xc084fc, 6);
        const push = dir.clone().setY(0).normalize().multiplyScalar(w.knockback * 0.5);
        nemesis.damageNemesis(w.damage, player, push);
      } else if (hitTarget?.kind === 'vehicle') {
        hitSomething = true;
        this._spawnSparks(hitPoint, 0xfbbf24, 5);
        this._damageVehicle(hitTarget.vehicle, w.damage);
      } else if (hitTarget?.kind === 'wall') {
        this._spawnSparks(hitPoint, 0xe2e8f0, 3);
        this.world.damageDestructibleInRadius?.(hitPoint, 1.5, w.damage, (p) => {
          this._spawnSparks(p, 0x92400e, 8);
        });
      }
    }

    if (hitSomething) {
      this.hitMarkerTimer = 0.14;
      this.audio?.playHitMarker?.();
    }
  }

  _launchRocket(w, player, traffic, peds, nemesis, mission) {
    player.triggerAttackAnim('gun', 0);
    this.audio?.playRocketLaunch?.();
    const start = player.position.clone().add(new THREE.Vector3(0, 1.45, 0));
    const dir = this._aimDirection(start, w.range || 150, player, traffic, peds, nemesis, mission);

    const mesh = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.75, 8), new THREE.MeshStandardMaterial({ color: 0x3f6212 }));
    body.rotation.x = Math.PI / 2;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.5;
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    glow.position.z = -0.45;
    mesh.add(body, tip, glow);
    mesh.position.copy(start);
    mesh.lookAt(start.clone().add(dir));
    this.scene.add(mesh);

    this.rockets.push({
      mesh,
      pos: start,
      vel: dir.multiplyScalar(w.speed),
      gravity: 0,
      damage: w.damage,
      blastRadius: w.blastRadius,
      life: 3.2,
    });
  }

  _explode(pos, radius, damage, player, traffic, peds, nemesis, mission = null) {
    this.audio?.playExplosion?.();

    // Persistent scorch decal on ground
    const scorch = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.45, 14),
      new THREE.MeshBasicMaterial({ color: 0x09090b, transparent: true, opacity: 0.65 })
    );
    scorch.rotation.x = -Math.PI / 2;
    scorch.position.set(pos.x, 0.05, pos.z);
    this.scene.add(scorch);
    this.scorchMarks.push(scorch);
    if (this.scorchMarks.length > 24) {
      const old = this.scorchMarks.shift();
      this.scene.remove(old);
    }

    // Damage destructible environment props
    this.world.damageDestructibleInRadius?.(pos, radius, damage, (p) => {
      this._spawnSparks(p, 0x92400e, 10);
      this._spawnSparks(p, 0x94a3b8, 6);
    });

    const wave = new THREE.Mesh(
      new THREE.SphereGeometry(1, 16, 14),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 })
    );
    wave.position.copy(pos);
    this.scene.add(wave);
    this.explosions.push({ mesh: wave, age: 0, maxAge: 0.55, maxRadius: radius });

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.8, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 1.0 })
    );
    core.position.copy(pos);
    this.scene.add(core);
    this.explosions.push({ mesh: core, age: 0, maxAge: 0.25, maxRadius: radius * 0.55 });

    this._spawnSparks(pos, 0xfb923c, 20);
    this._spawnSparks(pos, 0x334155, 14);

    let hitAny = false;
    for (let i = peds.peds.length - 1; i >= 0; i--) {
      const ped = peds.peds[i];
      const d = ped.position.distanceTo(pos);
      if (d <= radius) {
        hitAny = true;
        const falloff = 1 - d / radius;
        const push = ped.position.clone().sub(pos).setY(0).normalize().multiplyScalar(24 * falloff);
        peds.damagePed(i, damage * falloff, push, player, this.wanted, this.dialogue);
      }
    }

    for (let i = traffic.vehicles.length - 1; i >= 0; i--) {
      const v = traffic.vehicles[i];
      if (v.disabled) continue;
      const d = v.position.distanceTo(pos);
      if (d <= radius + v.radius) {
        hitAny = true;
        const falloff = Math.max(0.25, 1 - d / (radius + v.radius));
        this._damageVehicle(v, damage * falloff);
      }
    }

    if (nemesis?.activeNemesis) {
      const n = nemesis.activeNemesis;
      const d = n.position.distanceTo(pos);
      if (d <= radius + n.radius) {
        hitAny = true;
        const falloff = Math.max(0.3, 1 - d / (radius + n.radius));
        const push = n.position.clone().sub(pos).setY(0).normalize().multiplyScalar(22 * falloff);
        nemesis.damageNemesis(damage * falloff, player, push);
      }
    }

    if (mission?.goons?.length) {
      for (let i = mission.goons.length - 1; i >= 0; i--) {
        const g = mission.goons[i];
        const d = g.position.distanceTo(pos);
        if (d <= radius + g.radius) {
          hitAny = true;
          const falloff = Math.max(0.3, 1 - d / (radius + g.radius));
          const push = g.position.clone().sub(pos).setY(0).normalize().multiplyScalar(20 * falloff);
          mission.damageGoon(i, damage * falloff, push, true, player);
        }
      }
    }

    if (hitAny) {
      this.hitMarkerTimer = 0.22;
      this.wanted.reportCrime(2);
    }
  }

  fireOfficerShot(officer, player, traffic) {
    if (!this.combatGate.canRetaliate('police') || !this.wanted.level || this.wanted.policeDisabled) return;
    const start = officer.position.clone();
    start.y += 1.34;
    const end = player.position.clone();
    end.y += player.vehicle ? 0.85 : 1.05;
    const dir = end.clone().sub(start);
    const range = dir.length();
    dir.normalize();
    for (const box of this.world.colliders) {
      const t = this._rayAABB(start, dir, box);
      if (t !== null && t < range) return;
    }
    for (const car of traffic.vehicles) {
      if (car !== player.vehicle && car.rayDistance(start, dir, range) !== null) return;
    }
    this.audio?.playGunshot?.('pistol');
    this._spawnTracer(start, end, 0xff9955);
    if (player.vehicle) {
      player.vehicle.applyDamage(9);
      this._spawnSparks(end, 0xffaa44, 3);
    } else if (player.invulnerableTimer <= 0) {
      player.health = Math.max(0, player.health - 6);
      player.invulnerableTimer = 0.32;
    }
  }

  _damageVehicle(v, dmg) {
    if (v.disabled) return;
    v.applyDamage(dmg);
    if (v.isPolice) {
      this.wanted.reportCrime(1);
      this.combatGate?.registerDeliberatePlayerAttack('police');
    }
  }

  _updateVehicleDamage(dt, player, traffic, peds, nemesis, mission) {
    for (let i = traffic.vehicles.length - 1; i >= 0; i--) {
      const v = traffic.vehicles[i];
      const event = v.updateDamage(dt);
      if (v.disabled && player.vehicle === v) player.exitVehicle();
      if (event === 'blast') {
        player.cash += v.isPolice ? 150 : 75;
        this.audio?.playCoins?.();
        const center = v.position.clone();
        center.y += 0.85;
        this._explode(center, 6, 110, player, traffic, peds, nemesis, mission);
      } else if (event === 'remove') {
        traffic.vehicles.splice(i, 1);
        v.dispose();
      }
    }
  }

  _spawnFireZone(pos, radius) {
    this.audio?.playExplosion?.();
    const fireMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.65, radius * 0.75, 0.25, 12),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.65 })
    );
    fireMesh.position.set(pos.x, 0.14, pos.z);
    this.scene.add(fireMesh);
    this.fireZones.push({ mesh: fireMesh, pos: pos.clone(), radius: radius * 0.75, life: 6.0, tick: 0.2 });
    this._spawnSparks(pos, 0xfb923c, 14);
  }

  _spawnTracer(start, end, color) {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, age: 0, maxAge: 0.08 });
  }

  _spawnSparks(pos, color, count) {
    const geo = new THREE.BoxGeometry(0.16, 0.16, 0.16);
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(pos);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          3 + Math.random() * 10,
          (Math.random() - 0.5) * 14
        ),
        age: 0,
        maxAge: 0.35 + Math.random() * 0.35,
      });
    }
  }

  _raySphere(origin, dir, center, radius) {
    const oc = origin.clone().sub(center);
    const b = oc.dot(dir);
    const c = oc.dot(oc) - radius * radius;
    const disc = b * b - c;
    if (disc < 0) return null;
    const t = -b - Math.sqrt(disc);
    return t >= 0 ? t : null;
  }

  _rayAABB(origin, dir, box) {
    const invX = dir.x !== 0 ? 1 / dir.x : 1e9;
    const invY = dir.y !== 0 ? 1 / dir.y : 1e9;
    const invZ = dir.z !== 0 ? 1 / dir.z : 1e9;

    const t1 = (box.minX - origin.x) * invX;
    const t2 = (box.maxX - origin.x) * invX;
    const t3 = (box.minY - origin.y) * invY;
    const t4 = (box.maxY - origin.y) * invY;
    const t5 = (box.minZ - origin.z) * invZ;
    const t6 = (box.maxZ - origin.z) * invZ;

    const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4), Math.min(t5, t6));
    const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4), Math.max(t5, t6));
    if (tmax < 0 || tmin > tmax) return null;
    return tmin >= 0 ? tmin : null;
  }

  update(dt, player, traffic, peds, nemesis, mission = null) {
    this._updateVehicleDamage(dt, player, traffic, peds, nemesis, mission);
    if (this.cooldown > 0) this.cooldown -= dt;
    if (this.hitMarkerTimer > 0) this.hitMarkerTimer -= dt;
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }

    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) this._finishReload();
    }

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) this.muzzleFlash.visible = false;
    }

    if (player.vehicle) {
      for (const mesh of Object.values(this.weaponMeshes)) mesh.visible = false;
      this.weaponsHiddenInVehicle = true;
      if (this.boxingLeft) this.boxingLeft.visible = false;
      if (player.weaponSocket) player.weaponSocket.visible = false;
    } else {
      if (player.weaponSocket) player.weaponSocket.visible = true;
      if (this.weaponsHiddenInVehicle) {
        this.weaponsHiddenInVehicle = false;
        this._syncWeaponVisibility();
      }
    }

    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.age += dt;
      if (t.age >= t.maxAge) {
        this.scene.remove(t.line);
        t.line.geometry.dispose();
        this.tracers.splice(i, 1);
      } else {
        t.line.material.opacity = 1 - t.age / t.maxAge;
      }
    }

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.life -= dt;
      if (r.gravity) r.vel.y -= r.gravity * dt;
      // Sweep the whole frame so fast rockets cannot skip thin cover.
      const dir = r.vel.clone().normalize();
      const { bestT, hitTarget } = this._traceShot(r.pos, dir, r.vel.length() * dt,
        player, traffic, peds, nemesis, mission);
      r.pos.addScaledVector(dir, bestT);
      r.mesh.position.copy(r.pos);

      const hit = hitTarget || r.life <= 0 || r.pos.y <= 0.1;
      if (hit) {
        this.scene.remove(r.mesh);
        this.rockets.splice(i, 1);
        this._explode(r.pos, r.blastRadius, r.damage, player, traffic, peds, nemesis, mission);
      }
    }

    // Update throwables (Frag & Molotov)
    for (let i = this.throwables.length - 1; i >= 0; i--) {
      const th = this.throwables[i];
      th.fuse -= dt;
      th.vel.y -= 20 * dt;
      th.pos.addScaledVector(th.vel, dt);
      if (th.pos.y <= 0.14) {
        th.pos.y = 0.14;
        if (th.kind === 'incendiary') {
          // Molotov shatters immediately on ground impact
          this.scene.remove(th.mesh);
          this.throwables.splice(i, 1);
          this._spawnFireZone(th.pos, th.blastRadius);
          continue;
        }
        th.vel.y *= -0.45;
        th.vel.x *= 0.65;
        th.vel.z *= 0.65;
      }
      th.mesh.position.copy(th.pos);

      if (th.fuse <= 0) {
        this.scene.remove(th.mesh);
        this.throwables.splice(i, 1);
        if (th.kind === 'incendiary') {
          this._spawnFireZone(th.pos, th.blastRadius);
        } else {
          this._explode(th.pos, th.blastRadius, th.damage, player, traffic, peds, nemesis, mission);
        }
      }
    }

    // Update lingering fire hazard zones
    for (let i = this.fireZones.length - 1; i >= 0; i--) {
      const fz = this.fireZones[i];
      fz.life -= dt;
      fz.tick -= dt;
      fz.mesh.rotation.y += dt * 2;
      if (fz.tick <= 0) {
        fz.tick = 0.35;
        this._spawnSparks(fz.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, 0.3, (Math.random() - 0.5) * 3)), 0xf97316, 2);
        for (let pi = peds.peds.length - 1; pi >= 0; pi--) {
          if (peds.peds[pi].position.distanceTo(fz.pos) < fz.radius) {
            peds.damagePed(pi, 18, new THREE.Vector3(0, 0, 0), player);
          }
        }
        if (mission?.goons?.length) {
          for (let gi = mission.goons.length - 1; gi >= 0; gi--) {
            if (mission.goons[gi].position.distanceTo(fz.pos) < fz.radius) {
              mission.damageGoon(gi, 18, new THREE.Vector3(0, 0, 0), false, player);
            }
          }
        }
      }
      if (fz.life <= 0) {
        this.scene.remove(fz.mesh);
        this.fireZones.splice(i, 1);
      }
    }

    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const e = this.explosions[i];
      e.age += dt;
      if (e.age >= e.maxAge) {
        this.scene.remove(e.mesh);
        this.explosions.splice(i, 1);
      } else {
        const p = e.age / e.maxAge;
        e.mesh.scale.setScalar(0.5 + p * e.maxRadius);
        e.mesh.material.opacity = (1 - p) * 0.9;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.age += dt;
      if (pt.age >= pt.maxAge) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      } else {
        pt.vel.y -= 24 * dt;
        pt.mesh.position.addScaledVector(pt.vel, dt);
        if (pt.mesh.position.y < 0.08) {
          pt.mesh.position.y = 0.08;
          pt.vel.y *= -0.35;
        }
        pt.mesh.scale.setScalar(1 - pt.age / pt.maxAge);
      }
    }
  }
}
