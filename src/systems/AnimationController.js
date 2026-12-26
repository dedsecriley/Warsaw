import * as THREE from 'three';

/**
 * Unified Skeletal Animation Controller for 43-bone CharacterArmature glTF rigs.
 * Supports smooth cross-fading, speed-matched locomotion playback (preventing foot sliding),
 * one-shot combat/reaction clips, and procedural neck/head look-at during conversations.
 */
export class AnimationController {
  constructor(modelRoot, clips = []) {
    this.root = modelRoot;
    this.mixer = new THREE.AnimationMixer(modelRoot);
    this.actions = new Map();
    this.currentName = null;
    this.oneShotTimer = 0;

    // Cache neck/head bone for subtle procedural look-at
    this.headBone = null;
    modelRoot.traverse((obj) => {
      if (obj.isBone && (obj.name === 'Head' || obj.name === 'Neck')) {
        if (obj.name === 'Head') this.headBone = obj;
      }
    });

    for (const clip of clips) {
      const action = this.mixer.clipAction(clip);
      this.actions.set(clip.name, action);
    }

    if (this.actions.has('Idle')) {
      this.play('Idle', 0);
    }
  }

  has(name) {
    return this.actions.has(name);
  }

  play(name, fadeDuration = 0.18, { loop = true, timeScale = 1.0, forceRestart = false } = {}) {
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

  playOneShot(name, duration = 0.45, timeScale = 1.15) {
    if (!this.actions.has(name)) return false;
    this.oneShotTimer = duration;
    return this.play(name, 0.1, { loop: false, timeScale, forceRestart: true });
  }

  update(dt, { speed = 0, sprinting = false, onGround = true, crouching = false, aiming = false, talking = false } = {}) {
    if (this.oneShotTimer > 0) {
      this.oneShotTimer = Math.max(0, this.oneShotTimer - dt);
      this.mixer.update(dt);
      return;
    }

    if (!onGround) {
      this.play('Jump_Idle', 0.12);
    } else if (crouching) {
      this.play('Duck', 0.15);
    } else if (speed > 0.35) {
      if (sprinting && this.has('Run')) {
        const name = aiming && this.has('Run_Shoot') ? 'Run_Shoot' : 'Run';
        // Match playback speed to actual world movement speed to eliminate foot sliding
        this.play(name, 0.16, { timeScale: THREE.MathUtils.clamp(speed / 11.5, 0.85, 1.55) });
      } else {
        const name = aiming && this.has('Walk_Shoot') ? 'Walk_Shoot' : 'Walk';
        this.play(name, 0.16, { timeScale: THREE.MathUtils.clamp(speed / 5.2, 0.75, 1.6) });
      }
    } else if (talking && this.has('Wave')) {
      this.play('Wave', 0.2);
    } else if (aiming && this.has('Idle_Shoot')) {
      this.play('Idle_Shoot', 0.16);
    } else {
      this.play('Idle', 0.2);
    }

    this.mixer.update(dt);
  }
}
