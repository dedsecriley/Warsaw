import * as THREE from 'three';

export const BLOOD_MODES = ['disabled', 'reduced', 'standard', 'cinematic'];

export class InjurySystem {
  constructor(scene) {
    this.scene = scene;
    this.bloodModeIndex = 2; // 'standard'
    this.maxDecals = 36;
    this.bloodDecals = [];
    this.damageLog = []; // Recent DamageEvent records for Dev Inspector

    this.limbs = {
      head: 100,
      torso: 100,
      arms: 100,
      hands: 100,
      legs: 100,
      feet: 100,
    };

    this.statusState = 'Healthy'; // Healthy | Lightly Injured | Injured | Staggered | Exhausted | Defeated
    this.staggerTimer = 0;
    this.screenFlashTimer = 0;
    this.lastDamageDir = 0; // Angle for directional damage indicator
  }

  getBloodMode() {
    return BLOOD_MODES[this.bloodModeIndex];
  }

  cycleBloodMode() {
    this.bloodModeIndex = (this.bloodModeIndex + 1) % BLOOD_MODES.length;
    if (this.getBloodMode() === 'disabled') this.clearBloodDecals();
    return this.getBloodMode();
  }

  resetAll() {
    for (const k of Object.keys(this.limbs)) this.limbs[k] = 100;
    this.statusState = 'Healthy';
    this.staggerTimer = 0;
    this.screenFlashTimer = 0;
  }

  heal(amount) {
    for (const k of Object.keys(this.limbs)) {
      this.limbs[k] = Math.min(100, this.limbs[k] + amount);
    }
    this._updateStatusState(100);
  }

  recordDamage({
    attackerId = 'unknown',
    targetId = 'wilhelm',
    category = 'melee',
    location = 'torso',
    intensity = 10,
    playerHealth = 100,
    hitPos = null,
    directionAngle = 0,
  }) {
    const loc = this.limbs[location] !== undefined ? location : 'torso';
    this.limbs[loc] = Math.max(0, this.limbs[loc] - intensity * 1.15);
    this.lastDamageDir = directionAngle;
    this.screenFlashTimer = 0.35;

    if (intensity >= 14) {
      this.staggerTimer = 0.45;
    }

    const evt = {
      time: new Date().toLocaleTimeString(),
      attackerId,
      targetId,
      category,
      location: loc,
      intensity: Math.round(intensity),
    };
    this.damageLog.unshift(evt);
    if (this.damageLog.length > 20) this.damageLog.pop();

    this._updateStatusState(playerHealth);

    if (hitPos && this.getBloodMode() !== 'disabled' && (category === 'melee' || category === 'projectile' || category === 'unarmed')) {
      this._spawnBloodDecal(hitPos);
    }
    return evt;
  }

  _updateStatusState(hp) {
    if (hp <= 0) this.statusState = 'Defeated';
    else if (this.staggerTimer > 0) this.statusState = 'Staggered';
    else if (hp < 35 || this.limbs.legs < 40) this.statusState = 'Injured';
    else if (hp < 75) this.statusState = 'Lightly Injured';
    else this.statusState = 'Healthy';
  }

  getMovementMultiplier() {
    if (this.limbs.legs < 35 || this.limbs.feet < 35) return 0.72; // Limping
    if (this.limbs.legs < 65) return 0.88;
    return 1.0;
  }

  _spawnBloodDecal(pos) {
    const mode = this.getBloodMode();
    const scale = mode === 'cinematic' ? 1.35 : mode === 'reduced' ? 0.55 : 0.9;
    const decal = new THREE.Mesh(
      new THREE.CircleGeometry(0.42 * scale, 8),
      new THREE.MeshBasicMaterial({ color: 0x7f1d1d, transparent: true, opacity: 0.72 })
    );
    decal.rotation.x = -Math.PI / 2;
    decal.position.set(pos.x, 0.04, pos.z);
    this.scene.add(decal);
    this.bloodDecals.push({ mesh: decal, life: mode === 'cinematic' ? 28 : 16 });

    if (this.bloodDecals.length > this.maxDecals) {
      const old = this.bloodDecals.shift();
      this.scene.remove(old.mesh);
    }
  }

  clearBloodDecals() {
    for (const d of this.bloodDecals) this.scene.remove(d.mesh);
    this.bloodDecals = [];
  }

  update(dt, playerHealth) {
    if (this.staggerTimer > 0) this.staggerTimer = Math.max(0, this.staggerTimer - dt);
    if (this.screenFlashTimer > 0) this.screenFlashTimer = Math.max(0, this.screenFlashTimer - dt);
    this._updateStatusState(playerHealth);

    for (let i = this.bloodDecals.length - 1; i >= 0; i--) {
      this.bloodDecals[i].life -= dt;
      if (this.bloodDecals[i].life <= 0) {
        this.scene.remove(this.bloodDecals[i].mesh);
        this.bloodDecals.splice(i, 1);
      }
    }
  }
}
