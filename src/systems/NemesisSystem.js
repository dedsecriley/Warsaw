import * as THREE from 'three';
import { HALF_WORLD } from '../world/WorldGrid.js';
import { createAnimatedCharacter } from '../entities/Player.js';

const BOSS_ROSTER = [
  {
    name: 'Vinnie "Blade" Vance',
    trait: 'Katana Duelist • Kevlar Pack',
    weapon: 'katana',
    mode: 'melee',
    damage: 14,
    range: 3.4,
    speed: 9.8,
    shirt: 0x7e22ce,
    stripe: 0xfef08a,
    gear: 'pack',
  },
  {
    name: 'Elena "Trigger" Vega',
    trait: 'Dual-Mag SMG • Tactical Shield',
    weapon: 'smg',
    mode: 'ranged',
    damage: 7,
    range: 34,
    speed: 7.4,
    shirt: 0xbe123c,
    stripe: 0xffffff,
    gear: 'shield',
  },
  {
    name: 'Big Marcus',
    trait: 'Sledgehammer Enforcer • Heavy Armor',
    weapon: 'hammer',
    mode: 'melee',
    damage: 22,
    range: 3.6,
    speed: 7.8,
    shirt: 0x4c1d95,
    stripe: 0x38bdf8,
    gear: 'pack',
  },
  {
    name: 'Dante "Deadeye" Cruz',
    trait: 'Deagle Sharpshooter • Syndicate Cape',
    weapon: 'pistol',
    mode: 'ranged',
    damage: 13,
    range: 42,
    speed: 8.2,
    shirt: 0x86198f,
    stripe: 0xf472b6,
    gear: 'cape',
  },
];

export class NemesisSystem {
  constructor(scene, world, dialogue, audio, combatGate = null) {
    this.scene = scene;
    this.world = world;
    this.dialogue = dialogue;
    this.audio = audio;
    this.combatGate = combatGate;

    this.rosterIndex = 0;
    this.activeNemesis = null;
    this.respawnTimer = 4;
    this.tauntTimer = 9;
    this.defeatedCount = 0;
    this.tracers = [];
  }

  _buildBossWeaponAndGear(rig, template) {
    const steel = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.6, roughness: 0.4 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 });

    if (template.weapon === 'katana') {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.35, 0.09), steel);
      blade.position.set(0, 0.55, 0);
      const wrap = new THREE.Group();
      wrap.add(blade);
      wrap.position.set(0, -0.48, 0.14);
      wrap.rotation.x = Math.PI * 0.48;
      rig.rightArmPivot.add(wrap);
    } else if (template.weapon === 'hammer') {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.15, 8), wood);
      shaft.position.y = 0.4;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.44), dark);
      head.position.y = 0.92;
      const wrap = new THREE.Group();
      wrap.add(shaft, head);
      wrap.position.set(0, -0.48, 0.14);
      wrap.rotation.x = Math.PI * 0.48;
      rig.rightArmPivot.add(wrap);
    } else {
      const gun = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.16, template.weapon === 'smg' ? 0.55 : 0.42), dark);
      body.position.set(0, 0.06, 0.2);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 8), steel);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.08, 0.52);
      gun.add(body, barrel);
      gun.position.set(0, -0.46, 0.18);
      gun.rotation.x = Math.PI * 0.5;
      rig.rightArmPivot.add(gun);
    }

    // Extra gear carried by the Nemesis NPC
    if (template.gear === 'shield') {
      const shield = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.95, 0.62),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })
      );
      shield.position.set(-0.18, -0.25, 0.15);
      rig.leftArmPivot.add(shield);
    } else if (template.gear === 'pack') {
      const pack = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.55, 0.24),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
      );
      pack.position.set(0, 0.26, -0.28);
      rig.bodyPivot.add(pack);
    } else if (template.gear === 'cape') {
      const cape = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 1.05, 0.06),
        new THREE.MeshToonMaterial({ color: 0xbe185d })
      );
      cape.position.set(0, 0.05, -0.26);
      cape.rotation.x = 0.14;
      rig.bodyPivot.add(cape);
    }
  }

  _spawnNemesis(playerPos) {
    const template = BOSS_ROSTER[this.rosterIndex % BOSS_ROSTER.length];
    this.rosterIndex++;

    const angle = Math.random() * Math.PI * 2;
    const dist = 42 + Math.random() * 24;
    const x = THREE.MathUtils.clamp(playerPos.x + Math.cos(angle) * dist, -HALF_WORLD + 8, HALF_WORLD - 8);
    const z = THREE.MathUtils.clamp(playerPos.z + Math.sin(angle) * dist, -HALF_WORLD + 8, HALF_WORLD - 8);

    const rig = createAnimatedCharacter({
      shirtColor: template.shirt,
      stripeColor: template.stripe,
      stripeStyle: 'diagonal',
      pantsColor: 0x0f172a,
      hairColor: 0x1c1917,
      hasShades: true,
      hasCrown: true,
      scale: 1.16,
    });
    this._buildBossWeaponAndGear(rig, template);

    rig.group.position.set(x, 0, z);
    this.scene.add(rig.group);

    const rank = 1 + Math.floor(this.defeatedCount / 2);
    const maxHp = 220 + this.defeatedCount * 65;
    const titlePrefix = this.defeatedCount > 0 ? 'Vengeful ' : '';

    this.activeNemesis = {
      name: `${titlePrefix}${template.name}`,
      trait: template.trait,
      template,
      rank,
      hp: maxHp,
      maxHp,
      rig,
      mesh: rig.group,
      position: rig.group.position,
      velocityY: 0,
      knockVel: new THREE.Vector3(),
      yaw: 0,
      walkCycle: 0,
      attackCooldown: 1.2,
      swingTimer: 0,
      radius: 0.72,
    };

    // Every new rival encounter starts with the attack gate CLOSED (even if rival holds a grudge)
    this.combatGate?.closeGroupGate('nemesis');
    const hasGrudge = this.combatGate?.hasRivalGrudge(template.name);
    this.dialogue.say(
      this.activeNemesis.name.toUpperCase(),
      hasGrudge
        ? `I remember our last fight, Wilhelm. Make the first move if you dare.`
        : `Step out and face me, Wilhelm. Your move.`,
      'nemesis',
      4.5
    );
  }

  damageNemesis(dmg, player, knockVec = null) {
    if (!this.activeNemesis) return false;
    const n = this.activeNemesis;
    this.combatGate?.registerDeliberatePlayerAttack('nemesis', n.template.name);
    n.hp -= dmg;
    if (knockVec) n.knockVel.add(knockVec);

    if (n.hp <= 0) {
      const bounty = 500 + n.rank * 250;
      if (player) player.cash += bounty;
      this.audio?.playCoins?.();
      this.defeatedCount++;
      this.combatGate?.closeGroupGate('nemesis');
      this.dialogue.say(
        n.name.toUpperCase(),
        `Ugh... you got me! Next time I'll bring heavier gear! (+$${bounty})`,
        'nemesis',
        4.5
      );
      this.scene.remove(n.mesh);
      this.activeNemesis = null;
      this.respawnTimer = 14;
      return true;
    } else if (Math.random() < 0.25) {
      this.dialogue.say(n.name.toUpperCase(), `Is that all you've got?!`, 'nemesis', 2.4);
    }
    return false;
  }

  _spawnBossTracer(start, end) {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.95 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, age: 0, maxAge: 0.12 });
  }

  update(dt, player, traffic) {
    // Update boss bullet tracers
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

    if (!this.activeNemesis) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) {
        this._spawnNemesis(player.position);
      }
      return;
    }

    const n = this.activeNemesis;
    const tpl = n.template;
    const dx = player.position.x - n.position.x;
    const dz = player.position.z - n.position.z;
    const dist = Math.hypot(dx, dz);

    n.yaw = Math.atan2(dx, dz);
    n.mesh.rotation.y = n.yaw;

    // Movement toward player (ranged bosses stop at medium range)
    const desiredDist = tpl.mode === 'ranged' ? 16 : 2.3;
    let moving = false;
    if (dist > desiredDist) {
      moving = true;
      const moveX = (dx / (dist || 1)) * tpl.speed;
      const moveZ = (dz / (dist || 1)) * tpl.speed;
      n.position.x += (moveX + n.knockVel.x) * dt;
      n.position.z += (moveZ + n.knockVel.z) * dt;
    } else {
      n.position.x += n.knockVel.x * dt;
      n.position.z += n.knockVel.z * dt;
    }
    n.knockVel.multiplyScalar(Math.max(0, 1 - dt * 8));

    // Gravity + 3D building collision
    n.velocityY -= 22 * dt;
    n.position.y += n.velocityY * dt;
    const supportY = this.world.getSupportHeight(n.position.x, n.position.z, n.position.y, n.radius);
    if (n.position.y <= supportY) {
      n.position.y = supportY;
      n.velocityY = 0;
    }
    this.world.resolveCollisions(n.position, n.radius, 2.1);

    // Check if player runs over the Nemesis NPC with a vehicle
    if (player.vehicle && Math.abs(player.vehicle.speed) > 8 && player.vehicle.position.y < 2.5) {
      const vd = player.vehicle.position.distanceTo(n.position);
      if (vd < player.vehicle.radius + n.radius) {
        const impactDmg = Math.abs(player.vehicle.speed) * (player.vehicle.mass || 1) * 1.4;
        const push = n.position.clone().sub(player.vehicle.position).setY(0).normalize().multiplyScalar(18);
        this.damageNemesis(impactDmg, player, push);
        player.vehicle.speed *= 0.6;
        return;
      }
    }

    // Attack AI — strictly gated by CombatInitiationGate (may warn/pursue, never attacks first)
    const canRetaliate = !this.combatGate || this.combatGate.canRetaliate('nemesis');
    n.attackCooldown = Math.max(0, n.attackCooldown - dt);
    if (canRetaliate && dist <= tpl.range && n.attackCooldown <= 0 && Math.abs(player.position.y - n.position.y) < 3.5) {
      if (tpl.mode === 'melee') {
        n.attackCooldown = 1.05;
        n.swingTimer = 0.28;
        this.audio?.playBladeSwing?.();
        const dmg = player.isBlocking ? Math.ceil(tpl.damage * 0.35) : tpl.damage;
        player.health = Math.max(0, player.health - dmg);
      } else {
        n.attackCooldown = tpl.weapon === 'smg' ? 0.35 : 0.95;
        n.swingTimer = 0.12;
        this.audio?.playGunshot?.(tpl.weapon);
        const start = n.position.clone().add(new THREE.Vector3(0, 1.5, 0));
        const end = player.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.8, 1.2, (Math.random() - 0.5) * 0.8));
        this._spawnBossTracer(start, end);
        const dmg = player.vehicle ? Math.ceil(tpl.damage * 0.4) : (player.isBlocking ? Math.ceil(tpl.damage * 0.45) : tpl.damage);
        player.health = Math.max(0, player.health - dmg);
      }
    }

    // Animate limbs
    if (moving) {
      n.walkCycle += dt * 11;
      const swing = Math.sin(n.walkCycle) * 0.65;
      n.rig.leftLegPivot.rotation.x = swing;
      n.rig.rightLegPivot.rotation.x = -swing;
      n.rig.leftArmPivot.rotation.x = -swing * 0.6;
    } else {
      n.rig.leftLegPivot.rotation.x *= 0.8;
      n.rig.rightLegPivot.rotation.x *= 0.8;
    }

    if (n.swingTimer > 0) {
      n.swingTimer -= dt;
      n.rig.rightArmPivot.rotation.x = -1.6;
    } else if (tpl.mode === 'ranged') {
      n.rig.rightArmPivot.rotation.x = -Math.PI * 0.45;
    } else {
      n.rig.rightArmPivot.rotation.x = moving ? Math.sin(n.walkCycle) * 0.5 : -0.35;
    }

    n.tauntTimer = (n.tauntTimer ?? 8) - dt;
    if (dist < 22 && n.tauntTimer <= 0) {
      n.tauntTimer = 11;
      this.dialogue.say(n.name.toUpperCase(), `You can't outrun me on foot, Tommy!`, 'nemesis', 3.0);
    }
  }
}
