import { updateImpact } from '../systems/ImpactPhysics.js';
import * as THREE from 'three';

const stripeTextureCache = new Map();

function getStripedShirtTexture(baseHex, stripeHex, style) {
  const key = `${baseHex}-${stripeHex}-${style}`;
  if (stripeTextureCache.has(key)) return stripeTextureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = `#${baseHex.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, 64, 64);

  ctx.fillStyle = `#${stripeHex.toString(16).padStart(6, '0')}`;
  if (style === 'horizontal') {
    for (let y = 4; y < 64; y += 12) ctx.fillRect(0, y, 64, 5);
  } else if (style === 'vertical') {
    for (let x = 4; x < 64; x += 12) ctx.fillRect(x, 0, 5, 64);
  } else if (style === 'racing') {
    ctx.fillRect(22, 0, 8, 64);
    ctx.fillRect(34, 0, 8, 64);
  } else if (style === 'diagonal') {
    ctx.save();
    ctx.translate(32, 32);
    ctx.rotate(Math.PI / 4);
    for (let x = -64; x < 64; x += 14) ctx.fillRect(x, -64, 6, 128);
    ctx.restore();
  } else if (style === 'tracksuit') {
    ctx.fillRect(0, 0, 8, 64);
    ctx.fillRect(56, 0, 8, 64);
    ctx.fillRect(0, 26, 64, 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  stripeTextureCache.set(key, tex);
  return tex;
}

export function createAnimatedCharacter({
  shirtColor = 0x0ea5e9,
  stripeColor = 0xffffff,
  stripeStyle = 'none',
  pantsColor = 0x1e293b,
  skinColor = 0xf1c27d,
  hairColor = 0x271911,
  hasShades = false,
  hasCap = false,
  hasCrown = false,
  scale = 1.0,
} = {}) {
  const group = new THREE.Group();
  group.scale.setScalar(scale);

  const skinMat = new THREE.MeshToonMaterial({ color: skinColor });
  const shirtMat =
    stripeStyle !== 'none'
      ? new THREE.MeshToonMaterial({ map: getStripedShirtTexture(shirtColor, stripeColor, stripeStyle) })
      : new THREE.MeshToonMaterial({ color: shirtColor });
  const pantsMat = new THREE.MeshToonMaterial({ color: pantsColor });
  const hairMat = new THREE.MeshToonMaterial({ color: hairColor });
  const shoeMat = new THREE.MeshToonMaterial({ color: 0xf8fafc });
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.92;
  group.add(bodyPivot);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.42, 6, 12), shirtMat);
  torso.position.y = 0.25;
  torso.scale.set(1.15, 1, 0.78);
  torso.castShadow = true;
  bodyPivot.add(torso);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.045, 6, 12),
    new THREE.MeshToonMaterial({ color: 0xffffff })
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.56, 0.02);
  bodyPivot.add(collar);

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.78;
  bodyPivot.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 14), skinMat);
  head.scale.set(0.96, 1.08, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hair.position.set(0, 0.04, -0.02);
  hair.rotation.x = -0.2;
  headGroup.add(hair);

  if (hasCap) {
    const capMat = new THREE.MeshToonMaterial({ color: stripeColor });
    const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.265, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), capMat);
    capDome.position.y = 0.06;
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.22), capMat);
    brim.position.set(0, 0.08, 0.24);
    headGroup.add(capDome, brim);
  }

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeWhiteMat);
    eye.position.set(side * 0.085, 0.02, 0.21);
    eye.scale.set(0.9, 1.25, 0.5);
    headGroup.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), pupilMat);
    pupil.position.set(side * 0.085, 0.02, 0.232);
    headGroup.add(pupil);
  }

  if (hasShades) {
    const shades = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.09, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x09090b, metalness: 0.85, roughness: 0.15 })
    );
    shades.position.set(0, 0.03, 0.21);
    headGroup.add(shades);
  }

  if (hasCrown) {
    const crown = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.22, 5),
      new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x9333ea, emissiveIntensity: 0.9 })
    );
    crown.position.set(0, 0.36, 0);
    headGroup.add(crown);
  }

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.36, 0.48, 0);
  bodyPivot.add(leftArmPivot);
  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.4, 6, 10), shirtMat);
  leftArm.position.y = -0.22;
  leftArm.castShadow = true;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), skinMat);
  leftHand.position.y = -0.46;
  leftArmPivot.add(leftArm, leftHand);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.36, 0.48, 0);
  bodyPivot.add(rightArmPivot);
  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.4, 6, 10), shirtMat);
  rightArm.position.y = -0.22;
  rightArm.castShadow = true;
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), skinMat);
  rightHand.position.y = -0.46;
  rightArmPivot.add(rightArm, rightHand);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.14, 0.84, 0);
  group.add(leftLegPivot);
  const leftLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.46, 6, 10), pantsMat);
  leftLeg.position.y = -0.32;
  leftLeg.castShadow = true;
  const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.28), shoeMat);
  leftShoe.position.set(0, -0.62, 0.05);
  leftLegPivot.add(leftLeg, leftShoe);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.14, 0.84, 0);
  group.add(rightLegPivot);
  const rightLeg = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.46, 6, 10), pantsMat);
  rightLeg.position.y = -0.32;
  rightLeg.castShadow = true;
  const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.28), shoeMat);
  rightShoe.position.set(0, -0.62, 0.05);
  rightLegPivot.add(rightLeg, rightShoe);

  return {
    group,
    bodyPivot,
    headGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
  };
}

export class Player {
  constructor(scene, audio = null) {
    this.scene = scene;
    this.audio = audio;
    this.name = 'Wilhelm';
    this.position = new THREE.Vector3(0, 0, 106); // Start in Puerto Solís town
    this.velocity = new THREE.Vector3();
    this.yaw = Math.PI; // Facing down the coastal route toward Market & Safehouse
    this.onGround = true;
    this.boarding = null;
    this.vehicle = null;
    this.health = 100;
    this.cash = 450;
    this.walkCycle = 0;
    this.lastStepHalf = 0;
    this.idleTime = 0;
    this.attackTimer = 0;
    this.attackDuration = 0.22;
    this.attackType = 'fists';
    this.attackCombo = 0;
    this.isBlocking = false;
    this.dodgeTimer = 0;
    this.dodgeCooldown = 0;
    this.dodgeDir = new THREE.Vector3();
    this.invulnerableTimer = 0;
    this.radius = 0.6;

    // Tutorial tracking flags
    this.stats = {
      movedDist: 0,
      sprintedDist: 0,
      dodgedCount: 0,
      interactedCount: 0,
    };

    this.rig = createAnimatedCharacter({
      shirtColor: 0x06b6d4,
      stripeColor: 0xfef08a,
      stripeStyle: 'racing',
      pantsColor: 0x1e293b,
      skinColor: 0xf1c27d,
      hairColor: 0x1c1917,
      hasShades: true,
    });
    this.mesh = this.rig.group;
    this.animController = null;
    this.skinnedRoot = null;
    this.builtinWeapons = new Map();
    this.activeBuiltinWeaponName = null;
    this.weaponProfile = 'unarmed';
    this.scene.add(this.mesh);
  }

  attachSkinnedModel({ root, controller, weaponNodes }) {
    if (!root || !controller) return;
    // Hide primitive capsule children while keeping mount pivots intact
    for (const child of this.mesh.children) {
      if (child !== root) child.visible = false;
    }

    this.builtinWeapons = weaponNodes || new Map();
    this.skinnedRoot = root;
    this.animController = controller;
    this.mesh.add(root);

    // Apply current weapon visibility cleanly
    this.setBuiltinWeapon(this.activeBuiltinWeaponName);
  }

  setWeaponProfile(profile) {
    if (this.weaponProfile !== profile) {
      this.weaponProfile = profile;
      if (this.animController && profile !== 'unarmed') {
        this.animController.playOneShot(profile === 'melee' ? 'Yes' : 'Idle_Shoot', 0.22, 1.4);
      }
    }
  }

  setBuiltinWeapon(nodeName) {
    this.activeBuiltinWeaponName = nodeName || null;
    for (const [name, obj] of this.builtinWeapons.entries()) {
      obj.visible = Boolean(nodeName && name === nodeName);
    }
  }

  beginBoarding(vehicle) {
    if (this.boarding || this.vehicle || vehicle.disabled) return;
    this.velocity.set(0, 0, 0);
    this.dodgeTimer = 0;
    const approach = Math.max(vehicle.exitTime || 0, THREE.MathUtils.clamp(this.position.distanceTo(vehicle.position) / 6, 0.35, 1));
    this.boarding = { vehicle, start: this.position.clone(), elapsed: 0, approach };
    vehicle.speed = 0;
    vehicle.driver = 'boarding';
  }

  updateBoarding(dt) {
    const state = this.boarding;
    const v = state.vehicle;
    state.elapsed += dt;
    if (v.disabled || !v.mesh.parent || this.health <= 0) {
      v.driver = null;
      this.boarding = null;
      this.mesh.rotation.x = 0;
      return;
    }
    const side = new THREE.Vector3(-Math.cos(v.yaw), 0, Math.sin(v.yaw));
    const door = v.position.clone().addScaledVector(side, v.isAir || v.isWater ? v.radius : 1.55);
    const walk = Math.min(1, state.elapsed / state.approach);
    const sit = THREE.MathUtils.smoothstep(state.elapsed - state.approach, 0, 0.68);
    const seat = v.position.clone().addScaledVector(side, v.type === 'motorcycle' ? 0 : 0.37);
    seat.y += 0.18;
    this.position.lerpVectors(state.start, door, walk).lerp(seat, sit);
    this.mesh.position.copy(this.position);
    this.yaw = walk < 1 ? Math.atan2(door.x - state.start.x, door.z - state.start.z)
      : v.yaw + (1 - sit) * Math.PI / 2;
    this.mesh.rotation.y = this.yaw;
    this.mesh.rotation.x = Math.sin(sit * Math.PI) * 0.32;
    const step = Math.sin(state.elapsed * 15) * 0.65 * (1 - sit);
    this.rig.leftLegPivot.rotation.x = step - sit * 1.35;
    this.rig.rightLegPivot.rotation.x = -step - sit * 1.35;
    this.rig.bodyPivot.rotation.x = sit * 0.25;
    if (walk === 1 && !state.ducked) {
      state.ducked = true;
      this.animController?.playOneShot('Duck', 0.68, 1);
    }
    this.animController?.update(dt, { speed: walk < 1 ? 4 : 0, onGround: true });
    if (sit > 0 && this.animController) {
      this.mesh.updateMatrixWorld();
      this.animController.poseSeated(sit);
    }
    if (state.elapsed >= state.approach + 0.85) {
      this.boarding = null;
      this.mesh.rotation.x = 0;
      v.driver = 'player';
      this.enterVehicle(v);
    }
  }

  enterVehicle(vehicle) {
    this.vehicle = vehicle;
    this.position.copy(vehicle.position);
    this.mesh.visible = false;
  }

  exitVehicle() {
    if (!this.vehicle) return;
    const v = this.vehicle;
    const sideX = Math.cos(v.yaw) * -2.4;
    const sideZ = -Math.sin(v.yaw) * -2.4;
    this.position.set(v.position.x + sideX, v.position.y, v.position.z + sideZ);
    this.velocity.set(0, 0, 0);
    this.yaw = v.yaw;
    v.driver = null;
    this.vehicle = null;
    this.mesh.visible = true;
  }

  triggerDodge(cameraYaw, input) {
    if (this.vehicle || this.dodgeCooldown > 0 || this.dodgeTimer > 0) return false;
    let mx = 0;
    let mz = 0;
    if (input.keys['KeyW'] || input.keys['ArrowUp']) mz -= 1;
    if (input.keys['KeyS'] || input.keys['ArrowDown']) mz += 1;
    if (input.keys['KeyA'] || input.keys['ArrowLeft']) mx -= 1;
    if (input.keys['KeyD'] || input.keys['ArrowRight']) mx += 1;
    if (mx === 0 && mz === 0) mz = -1; // Default forward dash

    const len = Math.hypot(mx, mz);
    mx /= len;
    mz /= len;
    const sin = Math.sin(cameraYaw);
    const cos = Math.cos(cameraYaw);
    this.dodgeDir.set(mx * cos + mz * sin, 0, -mx * sin + mz * cos).normalize();

    this.dodgeTimer = 0.24;
    this.dodgeCooldown = 0.65;
    this.invulnerableTimer = 0.34;
    this.stats.dodgedCount++;
    this.audio?.playBatSwing?.();
    return true;
  }

  update(dt, input, cameraYaw, world) {
    if (this.dodgeCooldown > 0) this.dodgeCooldown -= dt;
    if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;

    if (this.impact) return updateImpact(this, dt, world);

    if (this.vehicle) {
      this.position.copy(this.vehicle.position);
      this.yaw = this.vehicle.yaw;
      return;
    }

    if (this.dodgeTimer > 0) {
      this.dodgeTimer -= dt;
      this.velocity.x = this.dodgeDir.x * 22;
      this.velocity.z = this.dodgeDir.z * 22;
      this.rig.bodyPivot.rotation.x = 0.42;
    } else {
      let moveX = 0;
      let moveZ = 0;
      if (input.keys['KeyW'] || input.keys['ArrowUp']) moveZ -= 1;
      if (input.keys['KeyS'] || input.keys['ArrowDown']) moveZ += 1;
      if (input.keys['KeyA'] || input.keys['ArrowLeft']) moveX -= 1;
      if (input.keys['KeyD'] || input.keys['ArrowRight']) moveX += 1;

      this.isBlocking = Boolean(input.keys['KeyQ'] || input.keys['ControlLeft']);

      const isMoving = moveX !== 0 || moveZ !== 0;
      const sprint = !this.isBlocking && (input.keys['ShiftLeft'] || input.keys['ShiftRight']);
      const speed = this.isBlocking ? 4.2 : sprint ? 15.0 : 8.2;

      if (isMoving) {
        const len = Math.hypot(moveX, moveZ);
        moveX /= len;
        moveZ /= len;

        const sin = Math.sin(cameraYaw);
        const cos = Math.cos(cameraYaw);
        const worldX = moveX * cos + moveZ * sin;
        const worldZ = -moveX * sin + moveZ * cos;

        this.velocity.x = worldX * speed;
        this.velocity.z = worldZ * speed;
        this.stats.movedDist += speed * dt;
        if (sprint) this.stats.sprintedDist += speed * dt;

        const targetYaw = Math.atan2(worldX, worldZ);
        let diff = targetYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * Math.min(1, dt * 13);

        this.walkCycle += dt * (sprint ? 15 : 9.5);
        const swing = Math.sin(this.walkCycle) * (sprint ? 0.85 : 0.6);
        this.rig.leftLegPivot.rotation.x = swing;
        this.rig.rightLegPivot.rotation.x = -swing;
        this.rig.leftArmPivot.rotation.x = -swing * 0.85;
        this.rig.rightArmPivot.rotation.x = swing * 0.85;
        this.rig.bodyPivot.position.y = 0.92 + Math.abs(Math.sin(this.walkCycle)) * 0.08;
        this.rig.bodyPivot.rotation.x = sprint ? 0.16 : 0.07;

        const stepHalf = Math.floor(this.walkCycle / Math.PI);
        if (stepHalf !== this.lastStepHalf && this.onGround) {
          this.lastStepHalf = stepHalf;
          this.audio?.playFootstep?.();
        }
      } else {
        this.idleTime += dt * 3;
        this.velocity.x *= Math.max(0, 1 - dt * 14);
        this.velocity.z *= Math.max(0, 1 - dt * 14);
        this.rig.leftLegPivot.rotation.x *= 0.8;
        this.rig.rightLegPivot.rotation.x *= 0.8;
        this.rig.leftArmPivot.rotation.x *= 0.8;
        this.rig.rightArmPivot.rotation.x *= 0.8;
        this.rig.bodyPivot.rotation.x *= 0.8;
        this.rig.bodyPivot.position.y = 0.92 + Math.sin(this.idleTime) * 0.02;
        this.rig.headGroup.rotation.y = Math.sin(this.idleTime * 0.5) * 0.12;
      }
    }

    if (input.keys['Space'] && this.onGround) {
      this.velocity.y = 8.8;
      this.onGround = false;
    }
    this.velocity.y -= 23 * dt;

    // Swept sub-step movement & collision resolution (prevents tunneling through walls/furniture)
    const moveDx = this.velocity.x * dt;
    const moveDz = this.velocity.z * dt;
    const moveDist = Math.hypot(moveDx, moveDz);
    const maxStep = this.radius * 0.45;
    const steps = Math.max(1, Math.ceil(moveDist / maxStep));
    for (let s = 0; s < steps; s++) {
      this.position.x += moveDx / steps;
      this.position.z += moveDz / steps;
      world.resolveCollisions(this.position, this.radius, 1.8);
    }
    this.position.y += this.velocity.y * dt;

    // 3D rooftop + ground support physics + fall impact damage
    const supportY = world.getSupportHeight(this.position.x, this.position.z, this.position.y, this.radius);
    if (this.position.y <= supportY && this.velocity.y <= 0) {
      if (this.velocity.y < -18) {
        const fallDmg = Math.round((Math.abs(this.velocity.y) - 17) * 3.2);
        this.health = Math.max(0, this.health - fallDmg);
      }
      this.position.y = supportY;
      this.velocity.y = 0;
      this.onGround = true;
    } else if (this.position.y > supportY + 0.15) {
      this.onGround = false;
    }

    world.resolveCollisions(this.position, this.radius, 1.8);

    // Block guard pose
    if (this.isBlocking && this.attackTimer <= 0) {
      this.rig.leftArmPivot.rotation.x = -1.65;
      this.rig.rightArmPivot.rotation.x = -1.65;
      this.rig.leftArmPivot.rotation.z = 0.35;
      this.rig.rightArmPivot.rotation.z = -0.35;
    } else if (this.attackTimer <= 0) {
      this.rig.leftArmPivot.rotation.z *= 0.75;
    }

    // Attack / hand-combat animation
    if (this.attackTimer > 0) {
      this.attackTimer = Math.max(0, this.attackTimer - dt);
      const t = this.attackTimer / this.attackDuration;
      const arc = Math.sin(t * Math.PI);
      if (this.attackType === 'kick') {
        this.rig.rightLegPivot.rotation.x = -1.45 * arc;
        this.rig.bodyPivot.rotation.x = -0.22 * arc;
        this.rig.bodyPivot.rotation.y = -0.45 * arc;
      } else if (this.attackType === 'fists' || this.attackType === 'knuckles' || this.attackType === 'boxing') {
        if (this.attackCombo === 2) {
          // Uppercut!
          this.rig.rightArmPivot.rotation.x = -2.2 * arc;
          this.rig.bodyPivot.rotation.x = -0.18 * arc;
          this.rig.bodyPivot.rotation.y = -0.42 * arc;
        } else {
          const arm = this.attackCombo === 0 ? this.rig.rightArmPivot : this.rig.leftArmPivot;
          arm.rotation.x = -Math.PI * 0.58 * arc;
          this.rig.bodyPivot.rotation.y = (this.attackCombo === 0 ? -1 : 1) * 0.36 * arc;
        }
      } else if (this.attackType === 'melee') {
        this.rig.rightArmPivot.rotation.x = -1.25;
        this.rig.rightArmPivot.rotation.z = (t - 0.5) * 2.0;
        this.rig.bodyPivot.rotation.y = (t - 0.5) * 0.75;
      } else {
        this.rig.rightArmPivot.rotation.x = -Math.PI * 0.48 - t * 0.28;
        this.rig.rightArmPivot.rotation.z = 0;
        this.rig.bodyPivot.rotation.y = 0;
      }
    } else {
      this.rig.bodyPivot.rotation.y *= 0.75;
      this.rig.rightArmPivot.rotation.z *= 0.75;
    }

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;

    // Drive real 43-bone skeletal AnimationMixer when attached
    if (this.animController) {
      const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
      const sprint = !this.isBlocking && (input.keys['ShiftLeft'] || input.keys['ShiftRight']);
      this.animController.update(dt, {
        speed: horizSpeed,
        sprinting: sprint && horizSpeed > 10,
        onGround: this.onGround,
        crouching: this.isBlocking,
        weaponProfile: this.weaponProfile,
      });
    }
  }

  triggerAttackAnim(type, combo = 0) {
    this.attackType = type;
    this.attackCombo = combo;
    this.attackDuration = type === 'kick' ? 0.3 : type === 'melee' ? 0.26 : 0.2;
    this.attackTimer = this.attackDuration;
    if (this.animController) {
      if (type === 'gun' || type === 'ranged') {
        this.animController.playOneShot('Idle_Shoot', 0.28, 1.3);
      } else {
        this.animController.playOneShot('Punch', 0.36, 1.25);
      }
    }
  }

  setAimPose(isRanged) {
    this._aimingRanged = isRanged;
    if (isRanged && this.attackTimer <= 0 && !this.vehicle && !this.isBlocking) {
      this.rig.rightArmPivot.rotation.x = -Math.PI * 0.46;
    }
  }
}
