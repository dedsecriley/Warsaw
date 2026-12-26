import * as THREE from 'three';
import { FIGHT_STYLES, STYLE_ORDER, NAMED_OPPONENTS } from './MartialArtsRoster.js';

const ARENA_LOCATIONS = [
  { name: 'PUERTO SOLÍS STREET', x: 0, z: 82, yaw: 0 },
  { name: 'CALLE DEL MERCADO', x: 0, z: 44, yaw: 0 },
  { name: 'HARBOR DOCK', x: 32, z: 82, yaw: 0 },
  { name: 'FOREST CLEARING', x: 0, z: -22, yaw: 0 },
  { name: 'SAFEHOUSE YARD', x: 0, z: -96, yaw: 0 },
];

export class ArenaDuelSystem {
  constructor(scene, world, audio) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;

    this.active = false;
    this.phase = 'IDLE'; // IDLE | TRANSITION_IN | INTRO | FIGHT | FINISH_WINDOW | FINISHER | RESULT | TRANSITION_OUT
    this.phaseTimer = 0;
    this.reducedGore = false;

    this.playerStyleIndex = 0;
    this.unlockedStyles = ['kungfu', 'karate', 'jiujitsu', 'kickboxing'];

    // Arena geometry (side-on boundary markers)
    this.arenaGroup = new THREE.Group();
    this.arenaGroup.visible = false;
    this.scene.add(this.arenaGroup);
    this._buildArenaBoundaries();

    this.arenaCenter = new THREE.Vector3();
    this.arenaAxis = new THREE.Vector3(1, 0, 0); // Fight left-right axis
    this.arenaNormal = new THREE.Vector3(0, 0, 1); // Camera side-on offset axis
    this.halfWidth = 8.5;

    // Fighters state
    this.p1 = null; // Wilhelm
    this.p2 = null; // Opponent
    this.opponentMesh = null;
    this.opponentProfile = null;
    this.onComplete = null;
    this.savedPlayerPos = new THREE.Vector3();
    this.outcome = null; // 'win' | 'finisher' | 'lose' | 'arrested'

    // VFX
    this.particles = [];
    this.screenShake = 0;
    this.hitStop = 0;

    // Input buffer (150ms)
    this.bufferedAction = null;
    this.bufferTimer = 0;
  }

  _buildArenaBoundaries() {
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    const lineGeo = new THREE.PlaneGeometry(17.5, 0.16);
    for (const zOff of [-2.4, 2.4]) {
      const line = new THREE.Mesh(lineGeo, ringMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(0, 0.08, zOff);
      this.arenaGroup.add(line);
    }

    const postMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.7,
    });
    for (const xOff of [-8.8, 8.8]) {
      for (const zOff of [-2.4, 2.4]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.5, 8), postMat);
        post.position.set(xOff, 0.75, zOff);
        this.arenaGroup.add(post);
      }
    }
  }

  getPlayerStyle() {
    return FIGHT_STYLES[STYLE_ORDER[this.playerStyleIndex]];
  }

  cyclePlayerStyle(delta = 1) {
    this.playerStyleIndex = (this.playerStyleIndex + delta + STYLE_ORDER.length) % STYLE_ORDER.length;
    this.audio?.playBlip?.(540, 0.05);
    return this.getPlayerStyle();
  }

  toggleReducedGore() {
    this.reducedGore = !this.reducedGore;
    return this.reducedGore;
  }

  // Uses the actual surrounding environment in-place, nudging clear of solid walls if cramped
  _selectBestArena(originPos) {
    const center = new THREE.Vector3(originPos.x, 0, originPos.z);
    // Keep within clear street/yard corridor if inside a building wall
    this.world.resolveCollisions(center, 3.6, 1.8);
    const name = this.world.getDistrictAt ? this.world.getDistrictAt(center.x, center.z) : 'COASTAL ARENA';
    return { name, x: center.x, z: center.z };
  }

  startDuel({ player, opponentRig, opponentAnimController = null, opponentProfile, originPos, onComplete }) {
    if (this.active) return;
    if (player.vehicle) player.exitVehicle();

    this.active = true;
    this.phase = 'TRANSITION_IN';
    this.phaseTimer = 0.55;
    this.outcome = null;
    this.onComplete = onComplete;
    this.opponentProfile = opponentProfile || NAMED_OPPONENTS.crewLeader;
    this.opponentMesh = opponentRig.group;
    this.savedPlayerPos.copy(player.position);

    const loc = this._selectBestArena(originPos || player.position);
    this.arenaName = loc.name;
    this.arenaCenter.set(loc.x, 0, loc.z);
    this.arenaAxis.set(1, 0, 0);
    this.arenaNormal.set(0, 0, 1);

    this.arenaGroup.position.copy(this.arenaCenter);
    this.arenaGroup.visible = true;

    const p1Style = this.getPlayerStyle();
    const p2Style = FIGHT_STYLES[this.opponentProfile.styleId] || FIGHT_STYLES.karate;

    this.p1 = this._createFighterState({
      name: 'WILHELM',
      style: p1Style,
      rig: player.rig,
      animController: player.animController || null,
      hp: Math.max(40, player.health),
      maxHp: 100,
      xOffset: -2.6,
      facing: 1,
      isPlayer: true,
    });

    this.p2 = this._createFighterState({
      name: this.opponentProfile.name.toUpperCase(),
      style: p2Style,
      rig: opponentRig,
      animController: opponentAnimController,
      hp: this.opponentProfile.maxHp,
      maxHp: this.opponentProfile.maxHp,
      xOffset: 2.6,
      facing: -1,
      isPlayer: false,
      difficulty: this.opponentProfile.difficulty || 0.7,
    });

    this._syncFighterTransforms(0.016);
    this.audio?.playWeaponDraw?.();
  }

  _createFighterState({ name, style, rig, animController = null, hp, maxHp, xOffset, facing, isPlayer, difficulty = 0.7 }) {
    return {
      name,
      style,
      rig,
      animController,
      hp,
      maxHp,
      stamina: 100,
      maxStamina: 100,
      meter: 25,
      maxMeter: 100,
      xOffset,
      vx: 0,
      facing, // +1 right, -1 left
      isPlayer,
      difficulty,
      state: 'IDLE', // IDLE | MOVE | STARTUP | ACTIVE | RECOVERY | GUARD | DODGE | HITSTUN | KNOCKDOWN | DIZZY
      stateTimer: 0,
      activeMove: null,
      moveHitApplied: false,
      guardCounterWindow: 0,
      comboCount: 0,
      comboTimer: 0,
      aiThinkTimer: 0.25,
      aiAction: null,
    };
  }

  bufferInput(action) {
    if (!this.active) return;
    if (this.phase === 'FINISH_WINDOW' && action === 'finisher') {
      this._triggerFinisher();
      return;
    }
    if (this.phase !== 'FIGHT') return;
    this.bufferedAction = action;
    this.bufferTimer = 0.16;
  }

  skipFinisherOrIntro() {
    if (!this.active) return;
    if (this.phase === 'INTRO') {
      this.phase = 'FIGHT';
      this.phaseTimer = 0;
    } else if (this.phase === 'FINISH_WINDOW' || this.phase === 'FINISHER') {
      this.outcome = this.phase === 'FINISHER' ? 'finisher' : 'win';
      this._finishDuel();
    }
  }

  _tryExecuteAction(f, action) {
    if (action === 'dodge') {
      if (f.state === 'IDLE' || f.state === 'MOVE' || f.state === 'GUARD') {
        if (f.stamina < 14) return false;
        f.stamina -= 14;
        f.state = 'DODGE';
        f.stateTimer = 0.26;
        f.vx = -f.facing * 12.5;
        this.audio?.playBatSwing?.();
        return true;
      }
      return false;
    }

    if (action === 'guard') {
      if (f.state === 'IDLE' || f.state === 'MOVE') {
        f.state = 'GUARD';
        f.guardCounterWindow = 0.22; // Perfect counter window!
        return true;
      }
      return false;
    }

    const moveMap = {
      light: f.style.moves.light,
      heavy: f.style.moves.heavy,
      throwMove: f.style.moves.throwMove,
      signature: f.style.moves.signature,
    };
    const move = moveMap[action];
    if (!move) return false;

    // Check cancel window from active/recovery of current move
    const canCancel =
      (f.state === 'ACTIVE' || f.state === 'RECOVERY') &&
      f.activeMove?.cancelInto?.includes(action);

    if (f.state !== 'IDLE' && f.state !== 'MOVE' && f.state !== 'GUARD' && !canCancel) {
      return false;
    }

    if (move.meterCost && f.meter < move.meterCost) return false;
    if (f.stamina < move.staminaCost) return false;

    f.stamina -= move.staminaCost;
    if (move.meterCost) f.meter -= move.meterCost;

    f.state = 'STARTUP';
    f.stateTimer = move.startup;
    f.activeMove = move;
    f.moveHitApplied = false;
    f.vx = f.facing * (action === 'signature' ? 5.0 : 2.2);

    if (action === 'signature') this.audio?.playWeaponDraw?.();
    else this.audio?.playBatSwing?.();
    return true;
  }

  _triggerFinisher() {
    if (this.phase !== 'FINISH_WINDOW') return;
    this.phase = 'FINISHER';
    this.phaseTimer = 2.1;
    this.outcome = 'finisher';
    this.screenShake = 0.45;
    this.audio?.playExplosion?.();
    this._spawnHitParticles(this.p2, this.reducedGore ? 0x38bdf8 : 0xef4444, 18);
  }

  _finishDuel() {
    this.phase = 'TRANSITION_OUT';
    this.phaseTimer = 0.4;
  }

  _endAndRestore() {
    this.active = false;
    this.phase = 'IDLE';
    this.arenaGroup.visible = false;

    const cb = this.onComplete;
    this.onComplete = null;
    cb?.({
      outcome: this.outcome || 'win',
      playerHp: Math.max(0, Math.round(this.p1.hp)),
      savedPos: this.savedPlayerPos.clone(),
      opponentProfile: this.opponentProfile,
    });
  }

  _spawnHitParticles(target, color, count = 8) {
    const pos = this.arenaCenter.clone().addScaledVector(this.arenaAxis, target.xOffset);
    pos.y = 1.25;
    const geo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(pos);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 9, 2 + Math.random() * 6, (Math.random() - 0.5) * 5),
        age: 0,
        maxAge: 0.4,
      });
    }
  }

  update(dt, input, camera, player) {
    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.age += dt;
      if (pt.age >= pt.maxAge) {
        this.scene.remove(pt.mesh);
        this.particles.splice(i, 1);
      } else {
        pt.vel.y -= 20 * dt;
        pt.mesh.position.addScaledVector(pt.vel, dt);
        pt.mesh.scale.setScalar(1 - pt.age / pt.maxAge);
      }
    }

    if (!this.active) return;

    if (this.hitStop > 0) {
      this.hitStop -= dt;
      this._updateArenaCamera(dt, camera);
      return;
    }

    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt * 2.5);

    this.phaseTimer -= dt;
    if (this.phase === 'TRANSITION_IN') {
      if (this.phaseTimer <= 0) {
        this.phase = 'INTRO';
        this.phaseTimer = 1.25;
      }
    } else if (this.phase === 'INTRO') {
      if (this.phaseTimer <= 0) {
        this.phase = 'FIGHT';
      }
    } else if (this.phase === 'FIGHT') {
      this._updateFighter(this.p1, this.p2, dt, input);
      this._updateFighterAI(this.p2, this.p1, dt);
      this._updateFighter(this.p2, this.p1, dt, null);
      this._resolveFighterSpacing();

      if (this.p2.hp <= 0) {
        this.p2.hp = 0;
        this.p2.state = 'DIZZY';
        this.phase = 'FINISH_WINDOW';
        this.phaseTimer = 4.5; // Generous window to trigger or let pass
        this.audio?.playBlip?.(680, 0.12);
      } else if (this.p1.hp <= 0) {
        this.p1.hp = 0;
        this.outcome = this.opponentProfile.outcomeType === 'arrest' ? 'arrested' : 'lose';
        this.phase = 'RESULT';
        this.phaseTimer = 1.6;
      }
    } else if (this.phase === 'FINISH_WINDOW') {
      if (this.phaseTimer <= 0) {
        this.outcome = 'win';
        this._finishDuel();
      }
    } else if (this.phase === 'FINISHER') {
      this.p2.rig.bodyPivot.rotation.x = -0.8;
      this.p1.rig.rightArmPivot.rotation.x = -1.9;
      if (this.phaseTimer <= 0) {
        this._finishDuel();
      }
    } else if (this.phase === 'RESULT') {
      if (this.phaseTimer <= 0) {
        this._finishDuel();
      }
    } else if (this.phase === 'TRANSITION_OUT') {
      if (this.phaseTimer <= 0) {
        this._endAndRestore();
        return;
      }
    }

    this._syncFighterTransforms(dt);
    this._updateArenaCamera(dt, camera);
  }

  _updateFighter(f, opp, dt, input) {
    // Passive stamina regen
    if (f.state === 'IDLE' || f.state === 'MOVE') {
      f.stamina = Math.min(f.maxStamina, f.stamina + 24 * dt);
    } else if (f.state === 'GUARD') {
      f.stamina = Math.min(f.maxStamina, f.stamina + 8 * dt);
    }

    if (f.guardCounterWindow > 0) f.guardCounterWindow -= dt;
    if (f.comboTimer > 0) {
      f.comboTimer -= dt;
      if (f.comboTimer <= 0) f.comboCount = 0;
    }

    // Face opponent when neutral
    if (f.state === 'IDLE' || f.state === 'MOVE' || f.state === 'GUARD') {
      f.facing = opp.xOffset >= f.xOffset ? 1 : -1;
    }

    // Player movement & input buffer consumption
    if (f.isPlayer && input) {
      const guarding = Boolean(input.keys['KeyQ'] || input.keys['ShiftLeft']);
      if (guarding && (f.state === 'IDLE' || f.state === 'MOVE')) {
        this._tryExecuteAction(f, 'guard');
      } else if (!guarding && f.state === 'GUARD') {
        f.state = 'IDLE';
      }

      if (this.bufferTimer > 0) {
        this.bufferTimer -= dt;
        if (this.bufferedAction && this._tryExecuteAction(f, this.bufferedAction)) {
          this.bufferedAction = null;
          this.bufferTimer = 0;
        }
      }

      if (f.state === 'IDLE' || f.state === 'MOVE') {
        const dir =
          (input.keys['KeyD'] || input.keys['ArrowRight'] ? 1 : 0) -
          (input.keys['KeyA'] || input.keys['ArrowLeft'] ? 1 : 0);
        if (dir !== 0) {
          f.state = 'MOVE';
          f.vx = dir * 6.8;
        } else {
          f.state = 'IDLE';
          f.vx *= Math.max(0, 1 - dt * 14);
        }
      }
    }

    // State machine frame progression
    if (f.state === 'STARTUP') {
      f.stateTimer -= dt;
      if (f.stateTimer <= 0) {
        f.state = 'ACTIVE';
        f.stateTimer = f.activeMove.active;
      }
    } else if (f.state === 'ACTIVE') {
      if (!f.moveHitApplied) {
        this._checkMoveHit(f, opp);
      }
      f.stateTimer -= dt;
      if (f.stateTimer <= 0) {
        f.state = 'RECOVERY';
        f.stateTimer = f.activeMove.recovery;
      }
    } else if (f.state === 'RECOVERY' || f.state === 'DODGE' || f.state === 'HITSTUN') {
      f.stateTimer -= dt;
      f.vx *= Math.max(0, 1 - dt * 10);
      if (f.stateTimer <= 0) {
        f.state = 'IDLE';
        f.activeMove = null;
      }
    }

    // Integrate horizontal arena position
    f.xOffset = THREE.MathUtils.clamp(f.xOffset + f.vx * dt, -this.halfWidth, this.halfWidth);
    if (f.state === 'GUARD') f.vx *= 0.8;
  }

  _checkMoveHit(att, def) {
    const move = att.activeMove;
    const dist = Math.abs(att.xOffset - def.xOffset);
    const inFront = (def.xOffset - att.xOffset) * att.facing >= -0.4;
    if (!inFront || dist > move.range) return;

    if (def.state === 'DODGE') {
      return; // Invulnerable!
    }

    att.moveHitApplied = true;

    // Throw beats Guard!
    if (move.isThrow && def.state === 'GUARD') {
      this._applyCleanHit(att, def, move);
      return;
    }

    // Perfect Counter / Parry!
    if (def.state === 'GUARD' && def.guardCounterWindow > 0 && !move.isThrow) {
      att.state = 'HITSTUN';
      att.stateTimer = 0.48;
      att.vx = -att.facing * 4.5;
      def.meter = Math.min(def.maxMeter, def.meter + 22);
      this.hitStop = 0.08;
      this.audio?.playMetalHit?.();
      this._spawnHitParticles(att, 0x38bdf8, 10);
      return;
    }

    // Standard Block
    if (def.state === 'GUARD' && !move.breaksGuard) {
      const chip = Math.max(1, Math.round(move.damage * 0.2));
      def.hp = Math.max(1, def.hp - chip);
      def.stamina = Math.max(0, def.stamina - 14);
      def.vx = att.facing * move.knockback * 0.5;
      this.audio?.playMetalHit?.();
      this._spawnHitParticles(def, 0xfef08a, 5);
      return;
    }

    this._applyCleanHit(att, def, move);
  }

  _applyCleanHit(att, def, move) {
    def.hp = Math.max(0, def.hp - move.damage);
    def.state = 'HITSTUN';
    def.stateTimer = move.isThrow ? 0.46 : 0.3;
    def.vx = att.facing * move.knockback;

    att.comboCount++;
    att.comboTimer = 1.6;
    att.meter = Math.min(att.maxMeter, att.meter + (move.meterGain || 0));
    def.meter = Math.min(def.maxMeter, def.meter + 8);

    this.hitStop = move.damage >= 20 ? 0.07 : 0.035;
    this.screenShake = move.damage >= 20 ? 0.28 : 0.12;

    if (move.isThrow || move.breaksGuard) this.audio?.playExplosion?.();
    else this.audio?.playPunch?.();

    this._spawnHitParticles(def, this.reducedGore ? 0xfbbf24 : 0xef4444, move.damage >= 20 ? 12 : 7);
  }

  _updateFighterAI(ai, opp, dt) {
    if (ai.state === 'HITSTUN' || ai.state === 'STARTUP' || ai.state === 'ACTIVE' || ai.state === 'RECOVERY' || ai.state === 'DODGE') {
      return;
    }

    const dist = Math.abs(ai.xOffset - opp.xOffset);
    ai.aiThinkTimer -= dt;
    if (ai.aiThinkTimer <= 0) {
      ai.aiThinkTimer = 0.22 + (1 - ai.difficulty) * 0.25;

      // Guard if player is attacking close
      if ((opp.state === 'STARTUP' || opp.state === 'ACTIVE') && dist < 3.2 && Math.random() < ai.difficulty * 0.65) {
        this._tryExecuteAction(ai, 'guard');
        return;
      }

      if (ai.state === 'GUARD') ai.state = 'IDLE';

      if (dist <= 2.4 && ai.meter >= 50 && Math.random() < 0.45) {
        this._tryExecuteAction(ai, 'signature');
        return;
      }

      if (dist <= 2.1 && opp.state === 'GUARD' && Math.random() < 0.55) {
        this._tryExecuteAction(ai, 'throwMove');
        return;
      }

      if (dist <= 2.75) {
        const roll = Math.random();
        if (roll < 0.52) this._tryExecuteAction(ai, 'light');
        else if (roll < 0.85) this._tryExecuteAction(ai, 'heavy');
        else this._tryExecuteAction(ai, 'dodge');
        return;
      }
    }

    if (ai.state === 'IDLE' || ai.state === 'MOVE') {
      const targetGap = ai.style.id === 'karate' ? 2.5 : 1.9;
      if (dist > targetGap) {
        ai.state = 'MOVE';
        ai.vx = ai.facing * 5.8;
      } else {
        ai.state = 'IDLE';
        ai.vx *= 0.8;
      }
    }
  }

  _resolveFighterSpacing() {
    const minSep = 1.15;
    const dx = this.p2.xOffset - this.p1.xOffset;
    if (Math.abs(dx) < minSep) {
      const push = (minSep - Math.abs(dx)) * 0.5;
      const sign = dx >= 0 ? 1 : -1;
      this.p1.xOffset -= sign * push;
      this.p2.xOffset += sign * push;
    }
  }

  _syncFighterTransforms(dt = 0.016) {
    for (const f of [this.p1, this.p2]) {
      if (!f) continue;
      const worldPos = this.arenaCenter.clone().addScaledVector(this.arenaAxis, f.xOffset);
      f.rig.group.position.copy(worldPos);
      f.rig.group.rotation.y = f.facing > 0 ? Math.PI / 2 : -Math.PI / 2;

      // Drive real 43-bone skeletal AnimationController if present!
      if (f.animController) {
        f.animController.updateDuel(dt, f);
        continue;
      }

      // Pose by state
      f.rig.leftArmPivot.rotation.set(0, 0, 0);
      f.rig.rightArmPivot.rotation.set(0, 0, 0);
      f.rig.leftLegPivot.rotation.set(0, 0, 0);
      f.rig.rightLegPivot.rotation.set(0, 0, 0);
      f.rig.bodyPivot.rotation.set(0, 0, 0);

      if (f.state === 'GUARD') {
        f.rig.leftArmPivot.rotation.x = -1.7;
        f.rig.rightArmPivot.rotation.x = -1.7;
      } else if (f.state === 'HITSTUN' || f.state === 'DIZZY') {
        f.rig.bodyPivot.rotation.x = -0.35;
      } else if (f.state === 'DODGE') {
        f.rig.bodyPivot.rotation.x = 0.45;
      } else if (f.state === 'ACTIVE' || f.state === 'STARTUP') {
        const isKick = f.activeMove?.anim?.includes('Kick') || f.activeMove?.anim === 'sweep';
        if (isKick) {
          f.rig.rightLegPivot.rotation.x = f.state === 'ACTIVE' ? -1.45 : -0.6;
        } else {
          f.rig.rightArmPivot.rotation.x = f.state === 'ACTIVE' ? -1.65 : -0.7;
        }
      } else if (f.state === 'MOVE') {
        const t = performance.now() * 0.012;
        f.rig.leftLegPivot.rotation.x = Math.sin(t) * 0.55;
        f.rig.rightLegPivot.rotation.x = -Math.sin(t) * 0.55;
      }
    }
  }

  _updateArenaCamera(dt, camera) {
    const midX = (this.p1.xOffset + this.p2.xOffset) * 0.5;
    const sep = Math.abs(this.p1.xOffset - this.p2.xOffset);
    const camDist = THREE.MathUtils.clamp(7.5 + sep * 0.55, 7.5, 13.5);

    const shakeX = (Math.random() - 0.5) * this.screenShake;
    const shakeY = (Math.random() - 0.5) * this.screenShake;

    const targetPos = this.arenaCenter
      .clone()
      .addScaledVector(this.arenaAxis, midX + shakeX)
      .add(new THREE.Vector3(0, 1.45 + shakeY, 0));

    const desiredCam = targetPos
      .clone()
      .addScaledVector(this.arenaNormal, camDist)
      .add(new THREE.Vector3(0, 1.3, 0));

    camera.position.lerp(desiredCam, Math.min(1, dt * 8));
    camera.lookAt(targetPos);
  }
}
