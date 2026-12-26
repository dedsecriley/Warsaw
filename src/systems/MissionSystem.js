import * as THREE from 'three';
import { createAnimatedCharacter } from '../entities/Player.js';
import { NAMED_OPPONENTS } from './MartialArtsRoster.js';

const PROLOGUE_LINES = [
  {
    speaker: 'NARRATOR',
    text: 'Puerto Solís, Costa Rica. After a cartel betrayal in San José, Wilhelm arrives on the Pacific coast with nothing but a map and an old safehouse key.',
  },
  {
    speaker: 'WILHELM',
    text: 'If I can make it through town, across Sendero Verde, and over Río Claro to Casa Segura, I can regroup before they track me down.',
  },
  {
    speaker: 'WILHELM',
    text: 'Stay low, ask a local if I need directions, and get inside the safehouse before nightfall.',
  },
];

const EPILOGUE_LINES = [
  {
    speaker: 'WILHELM',
    text: 'That crew was sent to test me—not to negotiate. Their leader’s radio confirms a larger syndicate cell is operating up the coast.',
  },
  {
    speaker: 'NARRATOR',
    text: 'Casa Segura is secured. Free Exploration and Mission 02: Coastal Syndicate are now unlocked.',
  },
];

const GOON_ROLES = {
  brawler: { label: 'Brawler', hp: 75, speed: 6.4, damage: 9, range: 2.3, cooldown: 1.0, shirt: 0xef4444, stripe: 0xffffff, weapon: 'none' },
  grappler: { label: 'Grappler', hp: 85, speed: 6.8, damage: 11, range: 2.5, cooldown: 1.4, shirt: 0xf97316, stripe: 0x0f172a, weapon: 'none' },
  club: { label: 'Club Wielder', hp: 95, speed: 5.6, damage: 16, range: 2.9, cooldown: 1.35, shirt: 0x78350f, stripe: 0xfef08a, weapon: 'club' },
  guard: { label: 'Guard Fighter', hp: 105, speed: 5.4, damage: 11, range: 2.4, cooldown: 1.25, shirt: 0x334155, stripe: 0x38bdf8, weapon: 'none', guards: true },
  ranged: { label: 'Ranged Attacker', hp: 70, speed: 5.2, damage: 8, range: 26, cooldown: 1.3, shirt: 0x1e3a8a, stripe: 0xffffff, weapon: 'pistol' },
  leader: { label: 'Crew Leader (Duel)', hp: 165, speed: 6.6, damage: 16, range: 2.9, cooldown: 1.0, shirt: 0x7e22ce, stripe: 0xfef08a, weapon: 'blade' },
};

export class MissionSystem {
  constructor(scene, world, saveSystem, dialogue, audio, combatGate = null) {
    this.scene = scene;
    this.world = world;
    this.saveSystem = saveSystem;
    this.dialogue = dialogue;
    this.audio = audio;
    this.combatGate = combatGate;

    this.step = 'PROLOGUE'; // PROLOGUE | TRAVEL | INSPECT | WAVE1 | WAVE2 | DUEL | EPILOGUE | FREE_EXPLORE
    this.suppliesCollected = false;
    this.radioInspected = false;
    this.attackCleared = false;
    this.epilogueSeen = false;
    this.freeExploreUnlocked = false;
    this.nextMissionUnlocked = false;
    this.rewardGranted = false;
    this.failed = false;

    this.tutorials = {
      move: false,
      camera: false,
      sprint: false,
      interact: false,
      dodge: false,
      combat: false,
    };

    this.goons = [];
    this.tracers = [];
  }

  startNewOrResume(player, combat) {
    this.combat = combat;
    const saved = this.saveSystem.loadCheckpoint();
    if (saved && saved.mission) {
      this._applySave(saved, player, combat);
      return;
    }
    this.beginPrologue(player);
  }

  beginPrologue(player) {
    this.step = 'PROLOGUE';
    this.dialogue.startCutscene('MISSION 01: ARRIVAL AT THE SAFEHOUSE', PROLOGUE_LINES, () => {
      this.step = 'TRAVEL';
    });
  }

  _applySave(saved, player, combat = this.combat) {
    player.position.set(saved.player.x, saved.player.y, saved.player.z);
    player.velocity.set(0, 0, 0);
    player.yaw = saved.player.yaw || 0;
    player.health = saved.player.health ?? 100;
    player.cash = saved.player.cash ?? 450;

    this.suppliesCollected = Boolean(saved.mission.suppliesCollected);
    this.attackCleared = Boolean(saved.mission.attackCleared);
    this.epilogueSeen = Boolean(saved.mission.epilogueSeen);
    this.freeExploreUnlocked = Boolean(saved.mission.freeExploreUnlocked);
    this.nextMissionUnlocked = Boolean(saved.mission.nextMissionUnlocked);
    this.rewardGranted = Boolean(saved.mission.rewardGranted);
    if (saved.tutorials) Object.assign(this.tutorials, saved.tutorials);
    this.dialogue.subtitlesEnabled = saved.subtitlesEnabled ?? true;

    // Restore discovered murals/secrets without duplicating rewards
    if (Array.isArray(saved.discoveries) && this.world.discoveries) {
      for (const d of this.world.discoveries) {
        if (saved.discoveries.includes(d.id)) {
          d.found = true;
          if (d.mesh) d.mesh.visible = false;
        }
      }
    }

    // Restore weapon inventory/ammo
    if (Array.isArray(saved.inventory) && combat?.ammoState) {
      saved.inventory.forEach((slot, idx) => {
        if (combat.ammoState[idx]) {
          combat.ammoState[idx].mag = slot.mag === null ? Infinity : slot.mag;
          combat.ammoState[idx].reserve = slot.reserve === null ? Infinity : slot.reserve;
        }
      });
    }

    // Restore combat initiation gate state (keeps active encounter retaliation or closed standoff)
    if (this.combatGate && saved.combatGate) {
      this.combatGate.restore(saved.combatGate);
    }

    this.world.resetDestructibles?.();

    this._clearGoons();
    if (this.attackCleared) {
      this.step = this.epilogueSeen ? 'FREE_EXPLORE' : 'EPILOGUE';
      if (this.step === 'EPILOGUE') this._beginEpilogue(player);
    } else if (this.suppliesCollected) {
      this.step = 'WAVE1';
      this._spawnWave(['brawler', 'grappler', 'club']);
    } else {
      this.step = saved.mission.step || 'TRAVEL';
    }
  }

  retryFromCheckpoint(player) {
    this.failed = false;
    const saved = this.saveSystem.loadCheckpoint();
    if (saved) {
      this._applySave(saved, player);
    } else {
      player.position.set(0, 0, 106);
      player.health = 100;
      this._clearGoons();
      this.step = 'TRAVEL';
    }
  }

  _saveCheckpoint(label, player) {
    const foundIds = (this.world.discoveries || []).filter((d) => d.found).map((d) => d.id);
    this.saveSystem.saveCheckpoint(label, {
      playerPos: player.position,
      playerYaw: player.yaw,
      playerHealth: player.health,
      playerCash: player.cash,
      missionStep: this.step,
      suppliesCollected: this.suppliesCollected,
      attackCleared: this.attackCleared,
      epilogueSeen: this.epilogueSeen,
      freeExploreUnlocked: this.freeExploreUnlocked,
      nextMissionUnlocked: this.nextMissionUnlocked,
      rewardGranted: this.rewardGranted,
      discoveries: foundIds,
      inventory: this.combat?.ammoState || null,
      combatGate: this.combatGate?.serialize() || null,
      tutorials: this.tutorials,
      subtitlesEnabled: this.dialogue.subtitlesEnabled,
    });
  }

  _clearGoons() {
    for (const g of this.goons) {
      this.scene.remove(g.mesh);
    }
    this.goons = [];
  }

  _spawnWave(roles) {
    const safehouseZ = -102;
    roles.forEach((roleKey, idx) => {
      const cfg = GOON_ROLES[roleKey];
      const rig = createAnimatedCharacter({
        shirtColor: cfg.shirt,
        stripeColor: cfg.stripe,
        stripeStyle: 'horizontal',
        pantsColor: 0x1e293b,
        hasShades: roleKey === 'leader' || roleKey === 'ranged',
        hasCrown: roleKey === 'leader',
        scale: roleKey === 'leader' ? 1.12 : 0.98,
      });

      if (cfg.weapon === 'club' || cfg.weapon === 'blade') {
        const mesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.9, 0.1),
          new THREE.MeshStandardMaterial({ color: cfg.weapon === 'blade' ? 0xe2e8f0 : 0x92400e })
        );
        mesh.position.set(0, -0.45, 0.25);
        mesh.rotation.x = Math.PI * 0.45;
        rig.rightArmPivot.add(mesh);
      } else if (cfg.weapon === 'pistol') {
        const gun = new THREE.Mesh(
          new THREE.BoxGeometry(0.1, 0.14, 0.36),
          new THREE.MeshStandardMaterial({ color: 0x18181b })
        );
        gun.position.set(0, -0.45, 0.22);
        gun.rotation.x = Math.PI * 0.5;
        rig.rightArmPivot.add(gun);
      }

      const x = (idx - 1) * 5.5;
      const z = safehouseZ + 6 + idx * 2;
      rig.group.position.set(x, 0, z);
      this.scene.add(rig.group);

      this.goons.push({
        roleKey,
        cfg,
        rig,
        mesh: rig.group,
        position: rig.group.position,
        hp: cfg.hp,
        maxHp: cfg.hp,
        yaw: Math.PI,
        walkCycle: 0,
        cooldown: 0.9 + idx * 0.3,
        swingTimer: 0,
        knockVel: new THREE.Vector3(),
        guarding: Boolean(cfg.guards),
        radius: 0.65,
      });
    });
  }

  damageGoon(index, dmg, knockVec, isKick = false, player = null) {
    const g = this.goons[index];
    if (!g) return false;
    this.tutorials.combat = true;
    // Player deliberately attacked the safehouse crew -> open retaliation gate for this encounter!
    this.combatGate?.registerDeliberatePlayerAttack('safehouse_crew');

    let actual = dmg;
    if (g.guarding && !isKick && dmg < 90) {
      actual = Math.round(dmg * 0.3); // Guard absorbs punches; Kick breaks guard!
    }
    if (isKick && g.guarding) {
      g.guarding = false; // Kick breaks guard!
    }

    g.hp -= actual;
    if (knockVec) g.knockVel.add(knockVec);

    if (g.hp <= 0) {
      this.scene.remove(g.mesh);
      this.goons.splice(index, 1);
      if (player) player.cash += 45;
      return true;
    }
    return false;
  }

  handleInteract(player, combat) {
    this.tutorials.interact = true;
    player.stats.interactedCount++;

    if (this.step === 'TRAVEL' || this.step === 'INSPECT') {
      for (const item of this.world.safehouseInteractables) {
        if (item.done) continue;
        const d = Math.hypot(player.position.x - item.x, player.position.z - item.z);
        if (d <= item.radius) {
          item.done = true;
          this.audio?.playCoins?.();
          if (item.id === 'supplies' && !this.suppliesCollected) {
            this.suppliesCollected = true;
            player.health = 100;
            // Idempotent supply grant
            if (!this.rewardGranted) {
              combat.ammoState.forEach((st, idx) => {
                if (st.reserve !== Infinity) st.reserve += 30;
              });
            }
          }
          if (item.id === 'radio') {
            this.radioInspected = true;
          }

          if (this.suppliesCollected && this.radioInspected) {
            this.step = 'WAVE1';
            this._saveCheckpoint('Pre-Attack Safehouse', player);
            this._spawnWave(['brawler', 'grappler', 'club']);
          } else {
            this.step = 'INSPECT';
          }
          return item.label;
        }
      }
    }
    return null;
  }

  _beginEpilogue(player) {
    this.step = 'EPILOGUE';
    this.dialogue.startCutscene('MISSION 01 COMPLETE', EPILOGUE_LINES, () => {
      this.epilogueSeen = true;
      this.freeExploreUnlocked = true;
      this.nextMissionUnlocked = true;
      this.step = 'FREE_EXPLORE';
      this._saveCheckpoint('Post-Attack Free Exploration', player);
    });
  }

  getObjectiveText() {
    switch (this.step) {
      case 'PROLOGUE': return 'Prologue (Press Space to Skip)';
      case 'TRAVEL': return 'Reach Casa Segura south past Río Claro (Ask locals with E)';
      case 'INSPECT': return 'Inspect Safehouse Radio & Collect Supplies (Press E)';
      case 'WAVE1': return `Defeat Wave 1 Attackers (${this.goons.length} left) — Dodge [C]`;
      case 'WAVE2': return `Defeat Wave 2 Crew (${this.goons.length} left) — Kick [K] breaks Guard`;
      case 'DUEL': return 'Duel the Crew Leader!';
      case 'EPILOGUE': return 'Epilogue (Press Space to Skip)';
      case 'FREE_EXPLORE': return 'Free Exploration Unlocked • Mission 02 Ready';
      default: return '';
    }
  }

  getNearbySafehousePrompt(playerPos) {
    if (this.step !== 'TRAVEL' && this.step !== 'INSPECT') return null;
    for (const item of this.world.safehouseInteractables) {
      if (item.done) continue;
      if (Math.hypot(playerPos.x - item.x, playerPos.z - item.z) <= item.radius) {
        return `Press E: ${item.label}`;
      }
    }
    return null;
  }

  update(dt, player, input, arenaDuel = null) {
    this.arenaDuel = arenaDuel;
    // Update tutorial flags organically from player demonstration
    if (player.stats.movedDist > 4) this.tutorials.move = true;
    if (player.stats.sprintedDist > 5) this.tutorials.sprint = true;
    if (player.stats.dodgedCount > 0) this.tutorials.dodge = true;

    // Check safehouse arrival
    if (this.step === 'TRAVEL' && player.position.z < -108 && Math.abs(player.position.x) < 10) {
      this.step = 'INSPECT';
    }

    // Update tracers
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

    // Wave transitions & Crew Leader Arena Duel trigger
    if (this.step === 'WAVE1' && this.goons.length === 0) {
      this.step = 'WAVE2';
      this._spawnWave(['guard', 'ranged', 'leader']);
    } else if (this.step === 'WAVE2') {
      if (this.goons.length === 1 && this.goons[0].roleKey === 'leader') {
        this.step = 'DUEL';
      } else if (this.goons.length === 0) {
        this._completeAttack(player);
      }
    } else if (this.step === 'DUEL' && this.goons.length === 0) {
      this._completeAttack(player);
    }

    // Trigger full Arena Duel when Crew Leader closes in AND Wilhelm has opened the combat gate
    if (
      this.step === 'DUEL' &&
      this.arenaDuel &&
      !this.arenaDuel.active &&
      this.goons.length === 1 &&
      (!this.combatGate || this.combatGate.canRetaliate('safehouse_crew'))
    ) {
      const leader = this.goons[0];
      if (leader.position.distanceTo(player.position) < 9.0) {
        this._launchLeaderArenaDuel(leader, player);
        return;
      }
    }

    // Update Goon AI — armed standoff until Wilhelm initiates combat via the shared CombatInitiationGate
    const canAttack = !this.combatGate || this.combatGate.canRetaliate('safehouse_crew');
    for (const g of this.goons) {
      const dx = player.position.x - g.position.x;
      const dz = player.position.z - g.position.z;
      const dist = Math.hypot(dx, dz);
      g.yaw = Math.atan2(dx, dz);
      g.mesh.rotation.y = g.yaw;

      // In standoff mode, goons hold perimeter at ~7m and warn Wilhelm without attacking
      const stopDist = !canAttack ? 7.5 : g.roleKey === 'ranged' ? 14 : 2.1;
      let moving = false;
      if (dist > stopDist) {
        moving = true;
        g.position.x += ((dx / (dist || 1)) * g.cfg.speed + g.knockVel.x) * dt;
        g.position.z += ((dz / (dist || 1)) * g.cfg.speed + g.knockVel.z) * dt;
      } else {
        g.position.x += g.knockVel.x * dt;
        g.position.z += g.knockVel.z * dt;
      }
      g.knockVel.multiplyScalar(Math.max(0, 1 - dt * 8));
      this.world.resolveCollisions(g.position, g.radius, 1.8);

      g.cooldown = Math.max(0, g.cooldown - dt);
      if (canAttack && dist <= g.cfg.range && g.cooldown <= 0) {
        g.cooldown = g.cfg.cooldown;
        g.swingTimer = 0.25;

        if (player.invulnerableTimer <= 0) {
          if (g.roleKey === 'ranged') {
            this.audio?.playGunshot?.('pistol');
            const s = g.position.clone().add(new THREE.Vector3(0, 1.4, 0));
            const e = player.position.clone().add(new THREE.Vector3(0, 1.2, 0));
            const geo = new THREE.BufferGeometry().setFromPoints([s, e]);
            const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xf87171, transparent: true }));
            this.scene.add(line);
            this.tracers.push({ line, age: 0, maxAge: 0.1 });
          } else {
            this.audio?.playPunch?.();
          }

          const dmg = player.isBlocking ? Math.ceil(g.cfg.damage * 0.35) : g.cfg.damage;
          player.health = Math.max(0, player.health - dmg);
          if (g.roleKey === 'grappler' && !player.isBlocking) {
            player.velocity.multiplyScalar(0.2); // Grapple slow
          }
        }
      }

      if (moving) {
        g.walkCycle += dt * 10;
        const swing = Math.sin(g.walkCycle) * 0.6;
        g.rig.leftLegPivot.rotation.x = swing;
        g.rig.rightLegPivot.rotation.x = -swing;
      }
      if (g.swingTimer > 0) {
        g.swingTimer -= dt;
        g.rig.rightArmPivot.rotation.x = -1.6;
      } else if (g.guarding) {
        g.rig.leftArmPivot.rotation.x = -1.5;
        g.rig.rightArmPivot.rotation.x = -1.5;
      } else {
        g.rig.rightArmPivot.rotation.x = moving ? Math.sin(g.walkCycle) * 0.4 : 0;
      }
    }

    if (player.health <= 0 && !this.failed) {
      this.failed = true;
    }
  }

  _launchLeaderArenaDuel(leader, player) {
    // Disperse any remaining bystanders/props cleanly and enter side-on Arena Duel
    this.arenaDuel.startDuel({
      player,
      opponentRig: leader.rig,
      opponentProfile: NAMED_OPPONENTS.crewLeader,
      originPos: player.position,
      onComplete: ({ outcome, playerHp, savedPos }) => {
        player.position.copy(savedPos);
        player.health = playerHp;
        if (outcome === 'win' || outcome === 'finisher') {
          this.scene.remove(leader.mesh);
          this.goons = [];
          this._completeAttack(player);
        } else {
          this.failed = true;
        }
      },
    });
  }

  _completeAttack(player) {
    if (this.attackCleared) return;
    this.attackCleared = true;
    this.combatGate?.closeGroupGate('safehouse_crew');
    if (!this.rewardGranted) {
      this.rewardGranted = true;
      player.cash += 500; // Idempotent mission completion reward
      this.audio?.playCoins?.();
    }
    this._saveCheckpoint('Post-Attack Safehouse', player);
    this._beginEpilogue(player);
  }
}
