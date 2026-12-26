import * as THREE from 'three';
import { HALF_WORLD } from '../world/CostaRicaWorld.js';
import { createAnimatedCharacter } from '../entities/Player.js';

const SHIRT_COLORS = [0xf43f5e, 0x10b981, 0x8b5cf6, 0xf59e0b, 0xec4899, 0x06b6d4, 0x3b82f6];
const STRIPE_COLORS = [0xffffff, 0xfef08a, 0x0f172a, 0x38bdf8, 0xfb7185, 0x4ade80];
const STRIPE_STYLES = ['horizontal', 'vertical', 'racing', 'diagonal', 'tracksuit', 'none'];
const PANTS_COLORS = [0x1e293b, 0x334155, 0x3f3f46, 0x1e3a8a, 0x292524];
const HAIR_COLORS = [0x1c1917, 0x451a03, 0xca8a04, 0x7c2d12, 0x52525b];
const SKIN_COLORS = [0xf1c27d, 0xe0ac69, 0xc68642, 0x8d5524, 0xffdbac];

export class PedestrianSystem {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.peds = [];
    this.maxPeds = 18;

    this._spawnCostaRicaLocals();
  }

  _spawnCostaRicaLocals() {
    const locals = [
      {
        name: 'Don Mateo (Market Vendor)',
        role: 'vendor',
        activity: 'relaxed',
        x: -5.5,
        z: 48,
        shirt: 0xf59e0b,
        stripe: 0xffffff,
        style: 'horizontal',
        hasCap: true,
      },
      {
        name: 'Lucía (Café Brisa)',
        role: 'vendor',
        activity: 'relaxed',
        x: -9.5,
        z: 70,
        shirt: 0xec4899,
        stripe: 0xfef08a,
        style: 'vertical',
        hasCap: false,
      },
      {
        name: 'Carlos (Dock Worker)',
        role: 'worker',
        activity: 'busy',
        x: 10,
        z: 84,
        shirt: 0x0284c7,
        stripe: 0xfacc15,
        style: 'tracksuit',
        hasCap: true,
      },
      {
        name: 'Sofía (Trail Guide)',
        role: 'civilian',
        activity: 'relaxed',
        x: 3.5,
        z: 18,
        shirt: 0x10b981,
        stripe: 0xffffff,
        style: 'racing',
        hasCap: false,
      },
    ];

    for (const loc of locals) {
      const rig = createAnimatedCharacter({
        shirtColor: loc.shirt,
        stripeColor: loc.stripe,
        stripeStyle: loc.style,
        pantsColor: 0x1e293b,
        skinColor: 0xc68642,
        hairColor: 0x1c1917,
        hasCap: loc.hasCap,
        scale: 0.96,
      });
      rig.group.position.set(loc.x, 0, loc.z);
      this.scene.add(rig.group);

      this.peds.push({
        mesh: rig.group,
        rig,
        position: rig.group.position,
        yaw: Math.PI / 2,
        speed: loc.activity === 'busy' ? 2.4 : 0,
        walkCycle: 0,
        fleeTimer: 0,
        turnTimer: 3,
        hp: 80,
        knockVel: new THREE.Vector3(),
        flashTimer: 0,
        isLocal: true,
        name: loc.name,
        role: loc.role,
        activity: loc.activity,
        familiarity: 0,
        talking: false,
        gestureTimer: 0,
      });
    }
  }

  _spawnPed(playerPos, officer = false) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 24 + Math.random() * 85;
    const x = THREE.MathUtils.clamp(playerPos.x + Math.cos(angle) * dist, -HALF_WORLD + 8, HALF_WORLD - 8);
    const z = THREE.MathUtils.clamp(playerPos.z + Math.sin(angle) * dist, -HALF_WORLD + 8, HALF_WORLD - 8);

    const rig = createAnimatedCharacter({
      shirtColor: officer ? 0x183659 : SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)],
      stripeColor: officer ? 0xfbc531 : STRIPE_COLORS[Math.floor(Math.random() * STRIPE_COLORS.length)],
      stripeStyle: officer ? 'vertical' : STRIPE_STYLES[Math.floor(Math.random() * STRIPE_STYLES.length)],
      pantsColor: officer ? 0x142039 : PANTS_COLORS[Math.floor(Math.random() * PANTS_COLORS.length)],
      skinColor: SKIN_COLORS[Math.floor(Math.random() * SKIN_COLORS.length)],
      hairColor: HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)],
      hasCap: officer || Math.random() > 0.65,
      hasShades: Math.random() > 0.72,
      scale: 0.92 + Math.random() * 0.08,
    });
    rig.group.position.set(x, 0, z);
    this.scene.add(rig.group);

    this.peds.push({
      mesh: rig.group,
      rig,
      position: rig.group.position,
      yaw: Math.random() * Math.PI * 2,
      speed: 2.2 + Math.random() * 1.1,
      walkCycle: Math.random() * 10,
      fleeTimer: 0,
      turnTimer: 2 + Math.random() * 4,
      hp: 70,
      knockVel: new THREE.Vector3(),
      flashTimer: 0,
      isLocal: false,
      name: 'Local Resident',
      role: Math.random() > 0.5 ? 'civilian' : 'worker',
      activity: Math.random() > 0.6 ? 'busy' : 'relaxed',
      familiarity: 0,
      talking: false,
      gestureTimer: 0,
    });
    return this.peds.at(-1);
  }

  disembark(vehicle) {
    const officer = vehicle.driver === 'police';
    if (!officer && vehicle.driver !== 'ai') return;
    vehicle.speed = 0;
    vehicle.driver = null;
    vehicle.setSirenActive(false, 0);
    vehicle.deployed = true;
    vehicle.exitTime = 0.74;
    for (const side of officer ? [-1, 1] : [-1]) {
      const ped = this._spawnPed(vehicle.position, officer);
      ped.exit = { vehicle, side, elapsed: 0 };
      ped.position.copy(vehicle.position);
      ped.yaw = vehicle.yaw;
      if (officer) {
        ped.role = 'police';
        ped.name = 'Police Officer';
        ped.hp = 100;
        ped.patrol = vehicle;
        ped.fireTimer = side === 1 ? 1.4 : 0.85;
        const gun = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.13),
          new THREE.MeshStandardMaterial({ color: 0x252b36 }));
        gun.position.set(0, -0.64, 0.05);
        ped.rig.rightArmPivot.add(gun);
      }
    }
  }

  _stepOut(ped, dt) {
    const exit = ped.exit;
    const { vehicle, side } = exit;
    exit.elapsed += dt;
    const t = THREE.MathUtils.smoothstep(exit.elapsed, 0, 0.74);
    const offset = side * (0.4 + 1.85 * t);
    ped.position.copy(vehicle.position);
    ped.position.x += Math.cos(vehicle.yaw) * offset;
    ped.position.z -= Math.sin(vehicle.yaw) * offset;
    ped.position.y += 0.18 * (1 - t);
    ped.mesh.rotation.y = ped.yaw = vehicle.yaw + side * Math.PI * t / 2;
    ped.rig.bodyPivot.rotation.x = 0.48 * (1 - t);
    ped.rig.leftLegPivot.rotation.x = -1.3 * (1 - t);
    ped.rig.rightLegPivot.rotation.x = -1.3 * (1 - t) + 0.55 * Math.sin(Math.PI * t);
    if (t === 1) {
      ped.exit = null;
      if (!ped.patrol) ped.fleeTimer = 5;
    }
  }

  _updateOfficer(ped, dt, player, traffic, wanted, combat) {
    const delta = player.position.clone().sub(ped.position);
    const distance = delta.length();
    const hostile = combat.combatGate.canRetaliate('police');
    ped.yaw = ped.mesh.rotation.y = Math.atan2(delta.x, delta.z);
    const moving = distance > (hostile ? 10 : 5);
    if (moving) ped.position.addScaledVector(delta.setY(0).normalize(), dt * 4.6);
    ped.position.addScaledVector(ped.knockVel, dt);
    ped.knockVel.multiplyScalar(Math.max(0, 1 - dt * 8));
    for (const car of traffic.vehicles) {
      if (Math.abs(car.position.y - ped.position.y) > 2) continue;
      const away = ped.position.clone().sub(car.position).setY(0);
      const overlap = car.radius + 0.45 - away.length();
      if (overlap > 0) {
        ped.position.addScaledVector(away.normalize(), overlap);
      }
    }
    this.world.resolveCollisions(ped.position, 0.45, 1.7);
    ped.walkCycle += dt * 12;
    const swing = moving ? Math.sin(ped.walkCycle) * 0.65 : 0;
    ped.rig.leftLegPivot.rotation.x = swing;
    ped.rig.rightLegPivot.rotation.x = -swing;
    ped.rig.rightArmPivot.rotation.x = hostile ? -1.52 : -0.3;
    ped.rig.leftArmPivot.rotation.x = hostile ? -1.25 : swing;
    if (!hostile || distance > 32) return;
    ped.fireTimer -= dt;
    if (ped.fireTimer <= 0) {
      combat.fireOfficerShot(ped, player, traffic);
      ped.fireTimer = 1.6 - 0.1 * wanted.level + Math.random() * 0.55;
    }
  }

  // Context-aware NPC reaction on Interact (E)
  interactWithNearest(player, dialogue, nearbyDanger = false) {
    const ped = this.findNearestPed(player.position, 4.8);
    if (!ped) return null;

    // Turn toward Wilhelm and gesture
    ped.yaw = Math.atan2(player.position.x - ped.position.x, player.position.z - ped.position.z);
    ped.mesh.rotation.y = ped.yaw;
    ped.talking = true;
    ped.gestureTimer = 1.6;
    ped.familiarity++;

    let line = '';
    if (ped.fleeTimer > 0 || nearbyDanger) {
      ped.fleeTimer = 4.0;
      ped.talking = false;
      line = '¡Aléjate! ¡Hay peligro cerca! (I cannot talk right now!)';
      dialogue.startNpcConversation(ped, ped.name.toUpperCase(), line, 'npc');
      return ped;
    }

    if (ped.role === 'vendor') {
      if (ped.familiarity === 1) {
        line = '¡Bienvenido, Wilhelm! Follow Calle del Mercado south, cross Sendero Verde and Río Claro bridge to reach Casa Segura.';
      } else {
        line = 'Keep heading south past the river bridge—the safehouse sits in the clearing just beyond Río Claro.';
      }
    } else if (ped.role === 'worker') {
      line = ped.familiarity === 1
        ? 'Busy unloading crates from the harbor, amigo. The forest trail starts south of the market.'
        : 'Still working here—watch your step on the trail.';
    } else {
      line = ped.familiarity === 1
        ? 'Buenas tardes! Watch out on the forest trail when the tropical rain picks up.'
        : 'Safe travels along the coast, Wilhelm.';
    }

    dialogue.startNpcConversation(ped, ped.name.toUpperCase(), line, 'npc');
    return ped;
  }

  damagePed(index, dmg, knockVec, player) {
    const ped = this.peds[index];
    if (!ped) return false;
    if (ped.patrol) {
      this.combatGate?.registerDeliberatePlayerAttack('police');
      this.wanted?.reportCrime(1);
    }
    ped.hp -= dmg;
    ped.fleeTimer = 5.0;
    ped.talking = false;
    if (knockVec) ped.knockVel.add(knockVec);
    ped.yaw = Math.atan2(-(knockVec?.x || 0), -(knockVec?.z || 0));
    ped.flashTimer = 0.16;

    if (ped.hp <= 0) {
      this.scene.remove(ped.mesh);
      this.peds.splice(index, 1);
      if (player) player.cash += 25;
      return true;
    }
    return false;
  }

  findNearestPed(pos, maxDist = 5.0) {
    let best = null;
    let bestDist = maxDist;
    for (const p of this.peds) {
      if (p.exit || p.patrol) continue;
      const d = p.position.distanceTo(pos);
      if (d < bestDist) {
        bestDist = d;
        best = p;
      }
    }
    return best;
  }

  update(dt, player, traffic, wantedSystem, combat) {
    const playerPos = player.position;

    if (this.peds.length < this.maxPeds) {
      this._spawnPed(playerPos);
    }

    for (let i = this.peds.length - 1; i >= 0; i--) {
      const ped = this.peds[i];
      const dist = ped.position.distanceTo(playerPos);
      if (ped.exit) {
        this._stepOut(ped, dt);
        continue;
      }
      if (ped.patrol && (wantedSystem.policeDisabled || !wantedSystem.level || dist > 65)) {
        this.scene.remove(ped.mesh);
        this.peds.splice(i, 1);
        continue;
      }
      if (!ped.isLocal && dist > 155) {
        this.scene.remove(ped.mesh);
        this.peds.splice(i, 1);
        continue;
      }

      for (const v of traffic.vehicles) {
        if (v.position.y > 2.5) continue;
        const vd = ped.position.distanceTo(v.position);
        if (vd < 2.2 && Math.abs(v.speed) > 6) {
          if (v.driver === 'player') {
            wantedSystem.reportCrime(1);
          }
          if (!ped.isLocal) {
            this.scene.remove(ped.mesh);
            this.peds.splice(i, 1);
            ped.dead = true;
            break;
          }
        } else if (vd < 9 && Math.abs(v.speed) > 10) {
          ped.fleeTimer = 3.0;
          ped.talking = false;
          ped.yaw = Math.atan2(ped.position.x - v.position.x, ped.position.z - v.position.z);
        }
      }
      if (ped.dead) continue;
      if (ped.patrol) {
        this._updateOfficer(ped, dt, player, traffic, wantedSystem, combat);
        continue;
      }

      if (ped.gestureTimer > 0) ped.gestureTimer -= dt;
      if (ped.talking) {
        // Stay facing Wilhelm while conversing
        ped.yaw = Math.atan2(playerPos.x - ped.position.x, playerPos.z - ped.position.z);
        ped.mesh.rotation.y = ped.yaw;
        ped.rig.rightArmPivot.rotation.x = ped.gestureTimer > 0 ? -0.9 - Math.sin(ped.gestureTimer * 10) * 0.3 : 0;
        ped.rig.leftLegPivot.rotation.x *= 0.8;
        ped.rig.rightLegPivot.rotation.x *= 0.8;
        if (ped.animController) {
          ped.animController.update(dt, { speed: 0, talking: true });
        }
        continue;
      }

      if (ped.fleeTimer > 0) {
        ped.fleeTimer -= dt;
      } else if (ped.speed > 0) {
        ped.turnTimer -= dt;
        if (ped.turnTimer <= 0) {
          ped.turnTimer = 3 + Math.random() * 5;
          ped.yaw += (Math.random() - 0.5) * 1.8;
        }
      }

      const fleeing = ped.fleeTimer > 0;
      const moveSpeed = fleeing ? 5.5 : ped.speed;
      ped.position.x += (Math.sin(ped.yaw) * moveSpeed + ped.knockVel.x) * dt;
      ped.position.z += (Math.cos(ped.yaw) * moveSpeed + ped.knockVel.z) * dt;
      ped.knockVel.multiplyScalar(Math.max(0, 1 - dt * 8));

      if (ped.flashTimer > 0) {
        ped.flashTimer -= dt;
        ped.rig.bodyPivot.rotation.x = 0.35;
      } else {
        ped.rig.bodyPivot.rotation.x = fleeing ? 0.15 : 0;
      }

      if (this.world.resolveCollisions(ped.position, 0.45, 1.7)) {
        ped.yaw += Math.PI * 0.75;
      }

      // Personal-space separation so NPCs never overlap each other
      for (let j = 0; j < this.peds.length; j++) {
        if (i === j) continue;
        const other = this.peds[j];
        const sdx = ped.position.x - other.position.x;
        const sdz = ped.position.z - other.position.z;
        const sd = Math.hypot(sdx, sdz);
        if (sd < 1.1 && sd > 0.001) {
          const push = (1.1 - sd) * 0.5;
          ped.position.x += (sdx / sd) * push;
          ped.position.z += (sdz / sd) * push;
        }
      }

      ped.mesh.rotation.y = ped.yaw;

      if (ped.animController) {
        ped.animController.update(dt, { speed: moveSpeed, sprinting: fleeing, onGround: true });
      }
      if (moveSpeed > 0.1) {
        ped.walkCycle += dt * (fleeing ? 15 : 7);
        const swing = Math.sin(ped.walkCycle) * (fleeing ? 0.85 : 0.48);
        ped.rig.leftLegPivot.rotation.x = swing;
        ped.rig.rightLegPivot.rotation.x = -swing;
        ped.rig.leftArmPivot.rotation.x = fleeing ? -2.2 : -swing * 0.7;
        ped.rig.rightArmPivot.rotation.x = fleeing ? -2.2 : swing * 0.7;
      } else {
        ped.rig.leftLegPivot.rotation.x *= 0.8;
        ped.rig.rightLegPivot.rotation.x *= 0.8;
        ped.rig.leftArmPivot.rotation.x *= 0.8;
        ped.rig.rightArmPivot.rotation.x *= 0.8;
      }
    }
  }
}
