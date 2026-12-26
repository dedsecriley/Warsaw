import * as THREE from 'three';

/**
 * Real-Time Multi-Camera Cinematic Sequencer.
 * Drives animated camera splines, letterbox framing, character animation tracks,
 * and synchronized bottom subtitles — replacing static text-only story modals.
 */
export class CinematicSequencer {
  constructor() {
    this.active = false;
    this.title = '';
    this.shots = [];
    this.shotIndex = 0;
    this.shotElapsed = 0;
    this.paused = false;
    this.onComplete = null;
    this.tmpPos = new THREE.Vector3();
    this.tmpLook = new THREE.Vector3();
  }

  start({ title, shots, onComplete }) {
    this.active = true;
    this.title = title;
    this.shots = shots;
    this.shotIndex = 0;
    this.shotElapsed = 0;
    this.paused = false;
    this.onComplete = onComplete;
    this._triggerShotAnim();
  }

  _triggerShotAnim() {
    const shot = this.shots[this.shotIndex];
    if (shot?.onEnter) shot.onEnter();
  }

  advance() {
    if (!this.active) return;
    this.shotIndex++;
    this.shotElapsed = 0;
    if (this.shotIndex >= this.shots.length) {
      this.finish();
    } else {
      this._triggerShotAnim();
    }
  }

  skip() {
    if (!this.active) return;
    this.finish();
  }

  finish() {
    if (!this.active) return;
    this.active = false;
    const cb = this.onComplete;
    this.onComplete = null;
    cb?.();
  }

  getCurrentSubtitle() {
    if (!this.active) return null;
    const shot = this.shots[this.shotIndex];
    if (!shot) return null;
    return {
      title: this.title,
      speaker: shot.speaker,
      text: shot.text,
    };
  }

  update(dt, camera) {
    if (!this.active || this.paused) return;
    const shot = this.shots[this.shotIndex];
    if (!shot) {
      this.finish();
      return;
    }

    this.shotElapsed += dt;
    const dur = shot.duration || 4.8;
    const t = THREE.MathUtils.clamp(this.shotElapsed / dur, 0, 1);
    // Smoothstep easing for cinematic camera motion
    const ease = t * t * (3 - 2 * t);

    this.tmpPos.lerpVectors(shot.camStart, shot.camEnd, ease);
    this.tmpLook.lerpVectors(shot.lookStart, shot.lookEnd, ease);

    // Subtle handheld breathing feel
    const now = performance.now() * 0.001;
    this.tmpPos.y += Math.sin(now * 1.4) * 0.04;
    this.tmpPos.x += Math.cos(now * 0.9) * 0.03;

    camera.position.copy(this.tmpPos);
    camera.lookAt(this.tmpLook);

    if (this.shotElapsed >= dur) {
      this.advance();
    }
  }
}
