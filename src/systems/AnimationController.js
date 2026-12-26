import * as THREE from 'three';

/**
 * Unified Skeletal Animation Controller for 43-bone CharacterArmature glTF rigs.
 * Supports weapon-class stances, smooth cross-fading, speed-matched locomotion playback
 * (eliminating foot sliding), one-shot combat/reaction clips, and Arena Duel states.
 */
export class AnimationController {
  constructor(modelRoot, clips = []) {
    this.root = modelRoot;
    this.mixer = new THREE.AnimationMixer(modelRoot);
    this.actions = new Map();
    this.currentName = null;
    this.oneShotTimer = 0;

    this.headBone = null;
    this.rightArmBone = null;
    this.leftArmBone = null;
    modelRoot.traverse((obj) => {
      if (!obj.isBone) return;
      if (obj.name === 'Head') this.headBone = obj;
      if (obj.name === 'LowerArm.R') this.rightArmBone = obj;
      if (obj.name === 'LowerArm.L') this.leftArmBone = obj;
    });

    for (const clip of clips) {
      const action = this.mixer.clipAction(clip);
      this.actions.set(clip.name, action);
    }

    if (this.actions.has('Idle')) {
      this.play('Idle', 0);
    }
  }

  // Layer a seated leg pose over the duck clip during the seat transfer.
  poseSeated(weight) {
    const forward = new THREE.Vector3(0, 0, 1).transformDirection(this.root.parent.matrixWorld);
    const down = new THREE.Vector3(0, -1, 0);
    const align = (bone, target) => {
      if (!bone) return;
      const parentRotation = bone.parent.getWorldQuaternion(new THREE.Quaternion());
      const localTarget = target.clone().applyQuaternion(parentRotation.invert());
      const current = new THREE.Vector3(0, 1, 0).applyQuaternion(bone.quaternion);
      const delta = new THREE.Quaternion().setFromUnitVectors(current, localTarget);
      bone.quaternion.slerp(delta.multiply(bone.quaternion), weight);
    };
    for (const side of ['L', 'R']) {
      align(this.root.getObjectByName('UpperLeg' + side), forward);
      align(this.root.getObjectByName('LowerLeg' + side), down);
    }
  }

  has(name) {
    return this.actions.has(name);
  }

  play(name, fadeDuration = 0.16, { loop = true, timeScale = 1.0, forceRestart = false } = {}) {
    const next = this.actions.get(name);
    if (!next) return false;
    if (this.currentName === name && !forceRestart) {
      next.timeScale = timeScale;
      return true;
    }

    const prev = this.currentName ? this.actions.get(this.currentName) : null;
    next.reset();
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    next.clampWhenFinished = !loop;
    next.timeScale = timeScale;
    next.enabled = true;
    next.setEffectiveWeight(1);
    next.play();

    if (prev && prev !== next && fadeDuration > 0) {
      prev.crossFadeTo(next, fadeDuration, true);
    } else if (prev && prev !== next) {
      prev.stop();
    }

    this.currentName = name;
    return true;
  }

  playOneShot(name, duration = 0.4, timeScale = 1.2) {
    if (!this.actions.has(name)) return false;
    this.oneShotTimer = duration;
    return this.play(name, 0.08, { loop: false, timeScale, forceRestart: true });
  }

  /**
   * Drives skeletal animation during in-place Arena Duel Mode.
   */
  updateDuel(dt, fighterState) {
    const st = fighterState.state;
    if (st === 'DIZZY' || fighterState.hp <= 0) {
      this.play('Death', 0.14, { loop: false, timeScale: 1.0 });
    } else if (st === 'HITSTUN') {
      this.play('HitReact', 0.06, { loop: false, timeScale: 1.3 });
    } else if (st === 'GUARD' || st === 'DODGE') {
      this.play('Duck', 0.08, { loop: true, timeScale: 1.0 });
    } else if (st === 'STARTUP' || st === 'ACTIVE') {
      this.play('Punch', 0.06, { loop: false, timeScale: 1.55 });
    } else if (st === 'MOVE') {
      this.play('Walk', 0.12, { loop: true, timeScale: 1.25 });
    } else {
      this.play('Idle', 0.14, { loop: true, timeScale: 1.0 });
    }
    this.mixer.update(dt);
  }

  update(dt, {
    speed = 0,
    sprinting = false,
    onGround = true,
    crouching = false,
    weaponProfile = 'unarmed',
    talking = false,
  } = {}) {
    if (this.oneShotTimer > 0) {
      this.oneShotTimer = Math.max(0, this.oneShotTimer - dt);
      this.mixer.update(dt);
      return;
    }

    const isFirearm =
      weaponProfile === 'pistol' ||
      weaponProfile === 'rifle' ||
      weaponProfile === 'sniper' ||
      weaponProfile === 'heavy';

    if (!onGround) {
      this.play('Jump_Idle', 0.12);
    } else if (crouching) {
      this.play('Duck', 0.14);
    } else if (speed > 0.35) {
      if (sprinting && this.has('Run')) {
        const name = isFirearm && this.has('Run_Gun') ? 'Run_Gun' : 'Run';
        this.play(name, 0.14, { timeScale: THREE.MathUtils.clamp(speed / 11.5, 0.85, 1.55) });
      } else {
        const name = isFirearm && this.has('Walk_Shoot') ? 'Walk_Shoot' : 'Walk';
        this.play(name, 0.14, { timeScale: THREE.MathUtils.clamp(speed / 5.2, 0.75, 1.6) });
      }
    } else if (talking && this.has('Wave')) {
      this.play('Wave', 0.2);
    } else if (isFirearm && this.has('Idle_Shoot')) {
      this.play('Idle_Shoot', 0.14);
    } else {
      this.play('Idle', 0.18);
    }

    this.mixer.update(dt);
  }
}
