import { HALF_WORLD } from '../world/CostaRicaWorld.js';

export class HUD {
  constructor() {
    this.stars = Array.from(document.querySelectorAll('#wanted-stars .star'));
    this.timeEl = document.getElementById('hud-time');
    this.cashEl = document.getElementById('hud-cash');
    this.healthBar = document.getElementById('health-bar');
    this.policeBadgeEl = document.getElementById('police-mode-badge');
    this.bribePromptEl = document.getElementById('bribe-prompt');
    this.districtEl = document.getElementById('district-label');

    this.missionObjEl = document.getElementById('mission-objective');
    this.tutMove = document.getElementById('tut-move');
    this.tutCam = document.getElementById('tut-cam');
    this.tutSprint = document.getElementById('tut-sprint');
    this.tutInteract = document.getElementById('tut-interact');
    this.tutDodge = document.getElementById('tut-dodge');

    this.vehicleHud = document.getElementById('vehicle-hud');
    this.vehicleNameEl = document.getElementById('vehicle-name');
    this.speedValEl = document.getElementById('speed-val');
    this.heliHintEl = document.getElementById('heli-hint');

    this.radioHud = document.getElementById('radio-hud');
    this.radioStationEl = document.getElementById('radio-station');
    this.radioGenreEl = document.getElementById('radio-genre');

    this.weaponHud = document.getElementById('weapon-hud');
    this.weaponCatEl = document.getElementById('weapon-cat');
    this.weaponIdxEl = document.getElementById('weapon-idx');
    this.weaponNameEl = document.getElementById('weapon-name');
    this.weaponAmmoEl = document.getElementById('weapon-ammo');

    this.crosshairEl = document.getElementById('crosshair');
    this.chHitEl = document.getElementById('ch-hit');

    this.nemesisHud = document.getElementById('nemesis-hud');
    this.nemesisRankEl = document.getElementById('nemesis-rank');
    this.nemesisNameEl = document.getElementById('nemesis-name');
    this.nemesisHpBar = document.getElementById('nemesis-hp-bar');
    this.nemesisTraitEl = document.getElementById('nemesis-trait');

    this.dialogueBox = document.getElementById('dialogue-box');
    this.dialogueSpeakerEl = document.getElementById('dialogue-speaker');
    this.dialogueTextEl = document.getElementById('dialogue-text');

    this.cutsceneOverlay = document.getElementById('cinematic-bars');
    this.cutsceneTitleEl = document.getElementById('cutscene-title');
    this.cutsceneSpeakerEl = document.getElementById('cutscene-speaker');
    this.cutsceneTextEl = document.getElementById('cutscene-text');
    this.wantedStarsWrap = document.getElementById('wanted-stars');

    this.retryOverlay = document.getElementById('retry-overlay');
    this.promptEl = document.getElementById('interaction-prompt');
    this.scopeOverlay = document.getElementById('scope-overlay');
    this.scopeZoomEl = document.getElementById('scope-zoom');
    this.discoveryToast = document.getElementById('discovery-toast');
    this.discoveryKindEl = document.getElementById('discovery-kind');
    this.discoveryTitleEl = document.getElementById('discovery-title');
    this.discoveryClueEl = document.getElementById('discovery-clue');

    this.arenaHud = document.getElementById('arena-hud');
    this.p1StyleEl = document.getElementById('p1-style');
    this.p1HpEl = document.getElementById('p1-hp');
    this.p1StamEl = document.getElementById('p1-stam');
    this.p1MeterEl = document.getElementById('p1-meter');
    this.p2NameEl = document.getElementById('p2-name');
    this.p2StyleEl = document.getElementById('p2-style');
    this.p2HpEl = document.getElementById('p2-hp');
    this.p2StamEl = document.getElementById('p2-stam');
    this.p2MeterEl = document.getElementById('p2-meter');
    this.arenaLocationEl = document.getElementById('arena-location');
    this.arenaComboEl = document.getElementById('arena-combo');
    this.arenaBannerEl = document.getElementById('arena-banner');

    this.minimapCanvas = document.getElementById('minimap');
    this.ctx = this.minimapCanvas.getContext('2d');
    this.hudRoot = document.getElementById('hud');
    this.hudModes = ['standard', 'minimal', 'free'];
    this.hudModeIndex = 0;
  }

  cycleHudMode() {
    this.hudModeIndex = (this.hudModeIndex + 1) % this.hudModes.length;
    const mode = this.hudModes[this.hudModeIndex];
    this.hudRoot.classList.toggle('hud-minimal', mode === 'minimal');
    this.hudRoot.classList.toggle('hud-free', mode === 'free');
    return mode;
  }

  update({
    player,
    wantedLevel,
    policeDisabled,
    timeStr,
    district,
    nearestVehicle,
    interactPrompt,
    traffic,
    peds,
    landmarks,
    fps,
    station,
    dialogueSystem,
    nemesis,
    mission,
    arenaDuel,
    combat,
    cinematic,
    discoveryToast,
    ammoInfo,
    driveSight,
    sightY,
  }) {
    this.stars.forEach((star, idx) => {
      const active = idx < wantedLevel;
      star.classList.toggle('active', active);
      star.classList.toggle('flashing', active && wantedLevel >= 1);
    });
    if (this.wantedStarsWrap) {
      this.wantedStarsWrap.style.opacity = wantedLevel > 0 ? '1' : '0';
    }

    this.timeEl.textContent = timeStr;
    this.cashEl.textContent = `$${player.cash.toLocaleString()}`;
    this.healthBar.style.width = `${Math.max(0, Math.min(100, player.health))}%`;
    this.districtEl.textContent = district;

    if (policeDisabled) {
      this.policeBadgeEl.textContent = 'POLICE: AVOIDED [P]';
      this.policeBadgeEl.classList.add('avoid');
      this.bribePromptEl.classList.add('hidden');
    } else {
      this.policeBadgeEl.textContent = 'POLICE: ACTIVE [P]';
      this.policeBadgeEl.classList.remove('avoid');
      if (wantedLevel > 0) {
        this.bribePromptEl.innerHTML = `Press <b>B</b> to Bribe Police ($${wantedLevel * 150})`;
        this.bribePromptEl.classList.remove('hidden');
      } else {
        this.bribePromptEl.classList.add('hidden');
      }
    }

    // Mission & Tutorial checklist
    if (mission) {
      this.missionObjEl.textContent = mission.getObjectiveText();
      this.tutMove.classList.toggle('done', mission.tutorials.move);
      this.tutCam.classList.toggle('done', mission.tutorials.camera);
      this.tutSprint.classList.toggle('done', mission.tutorials.sprint);
      this.tutInteract.classList.toggle('done', mission.tutorials.interact);
      this.tutDodge.classList.toggle('done', mission.tutorials.dodge);
      this.retryOverlay.classList.toggle('hidden', !mission.failed);
    }

    // Real-Time Cinematic Letterbox & Subtitles (Prologue / Epilogue)
    const cineSub = cinematic?.getCurrentSubtitle?.();
    if (cineSub) {
      this.cutsceneOverlay.classList.remove('hidden');
      this.cutsceneTitleEl.textContent = cineSub.title;
      this.cutsceneSpeakerEl.textContent = cineSub.speaker;
      this.cutsceneTextEl.textContent = cineSub.text;
    } else if (dialogueSystem?.cutscene) {
      const cs = dialogueSystem.cutscene;
      const line = cs.lines[cs.index] || cs.lines[0];
      this.cutsceneOverlay.classList.remove('hidden');
      this.cutsceneTitleEl.textContent = cs.title;
      this.cutsceneSpeakerEl.textContent = line.speaker;
      this.cutsceneTextEl.textContent = line.text;
    } else {
      this.cutsceneOverlay.classList.add('hidden');
    }

    this.crosshairEl.style.top = (1 - sightY) * 50 + '%';
    // Vehicle / Weapon HUD
    if (player.vehicle) {
      this.vehicleHud.classList.remove('hidden');
      this.radioHud.classList.remove('hidden');
      this.weaponHud.classList.add('hidden');
      this.crosshairEl.classList.toggle('hidden', !driveSight);
      this.chHitEl.classList.toggle('active', Boolean(ammoInfo?.hitMarker));
      this.vehicleNameEl.textContent = player.vehicle.spec.name;
      this.speedValEl.textContent = Math.round(Math.abs(player.vehicle.speed) * 2.4);
      if (player.vehicle.isPlane) {
        this.heliHintEl.textContent = 'W: Takeoff (>50 MPH) • Space/C: Pitch';
        this.heliHintEl.classList.remove('hidden');
      } else if (player.vehicle.isAir) {
        this.heliHintEl.textContent = 'Space ↑ Ascend • C ↓ Descend';
        this.heliHintEl.classList.remove('hidden');
      } else if (player.vehicle.isTank) {
        this.heliHintEl.textContent = 'LMB / J: Fire 120mm Cannon';
        this.heliHintEl.classList.remove('hidden');
      } else {
        this.heliHintEl.classList.add('hidden');
      }
      if (driveSight) {
        const ammo = ammoInfo.reloading ? 'RELOADING…' : `${ammoInfo.mag} / ${ammoInfo.reserve}`;
        this.heliHintEl.textContent = `${ammoInfo.weapon.name}  ·  ${ammo}  |  RMB Aim · LMB/J Fire · Wheel Switch`;
        this.heliHintEl.classList.remove('hidden');
      }
      if (station) {
        this.radioStationEl.textContent = station.name;
        this.radioGenreEl.textContent = station.genre;
      }
      this.promptEl.classList.add('hidden');
    } else {
      this.vehicleHud.classList.add('hidden');
      this.radioHud.classList.add('hidden');
      this.weaponHud.classList.remove('hidden');
      this.crosshairEl.classList.toggle('hidden', ammoInfo?.weapon.type === 'melee');
      this.chHitEl.classList.toggle('active', Boolean(ammoInfo?.hitMarker));

      if (ammoInfo) {
        this.weaponCatEl.textContent = ammoInfo.weapon.category;
        this.weaponIdxEl.textContent = `${ammoInfo.index + 1} / ${ammoInfo.total}`;
        this.weaponNameEl.textContent = ammoInfo.weapon.name;
        if (ammoInfo.reloading) {
          this.weaponAmmoEl.textContent = 'RELOADING...';
        } else if (ammoInfo.weapon.ammoPerMag === Infinity) {
          this.weaponAmmoEl.textContent = '∞';
        } else {
          this.weaponAmmoEl.textContent = `${ammoInfo.mag} / ${ammoInfo.reserve}`;
        }
      }

      if (interactPrompt) {
        this.promptEl.textContent = interactPrompt;
        this.promptEl.classList.remove('hidden');
      } else if (nearestVehicle) {
        this.promptEl.innerHTML = `Press <b>F</b> to Enter ${nearestVehicle.spec.name}`;
        this.promptEl.classList.remove('hidden');
      } else {
        this.promptEl.classList.add('hidden');
      }
    }

    // Nemesis boss HUD (on-foot NPC)
    if (nemesis?.activeNemesis) {
      const n = nemesis.activeNemesis;
      this.nemesisHud.classList.remove('hidden');
      this.nemesisRankEl.textContent = `NEMESIS NPC • RANK ${n.rank}`;
      this.nemesisNameEl.textContent = n.name.toUpperCase();
      this.nemesisTraitEl.textContent = n.trait;
      const pct = Math.max(0, Math.min(100, (n.hp / n.maxHp) * 100));
      this.nemesisHpBar.style.width = `${pct}%`;
    } else {
      this.nemesisHud.classList.add('hidden');
    }

    // Player-initiated NPC conversation subtitles (optional)
    const conv = dialogueSystem?.activeConversation;
    if (conv && dialogueSystem.subtitlesEnabled) {
      this.dialogueBox.classList.remove('hidden');
      this.dialogueBox.className = `tone-${conv.tone || 'npc'}`;
      this.dialogueSpeakerEl.textContent = conv.speaker;
      this.dialogueTextEl.textContent = conv.text;
    } else {
      this.dialogueBox.classList.add('hidden');
    }

    // Sniper Scope Overlay
    if (combat?.scoped && !player.vehicle && !arenaDuel?.active) {
      this.scopeOverlay.classList.remove('hidden');
      this.scopeZoomEl.textContent = `ZOOM: ${combat.scopeZoom}X [Z / Wheel]`;
    } else {
      this.scopeOverlay.classList.add('hidden');
    }

    // Discovery Toast
    if (discoveryToast) {
      this.discoveryToast.classList.remove('hidden');
      this.discoveryKindEl.textContent = discoveryToast.kind;
      this.discoveryTitleEl.textContent = discoveryToast.title;
      this.discoveryClueEl.textContent = discoveryToast.clue;
    } else {
      this.discoveryToast.classList.add('hidden');
    }

    // Hide completed tutorial tags cleanly
    if (mission) {
      const allDone = Object.values(mission.tutorials).every(Boolean);
      const listEl = document.getElementById('tutorial-list');
      if (listEl) listEl.classList.toggle('hidden', allDone || mission.step === 'FREE_EXPLORE');
    }

    // Arena Duel HUD
    if (arenaDuel?.active && arenaDuel.p1 && arenaDuel.p2) {
      this.arenaHud.classList.remove('hidden');
      const { p1, p2 } = arenaDuel;
      this.arenaLocationEl.textContent = arenaDuel.arenaName || 'ARENA DUEL';
      this.p1StyleEl.textContent = p1.style.name;
      this.p1HpEl.style.width = `${Math.max(0, (p1.hp / p1.maxHp) * 100)}%`;
      this.p1StamEl.style.width = `${Math.max(0, (p1.stamina / p1.maxStamina) * 100)}%`;
      this.p1MeterEl.style.width = `${Math.max(0, (p1.meter / p1.maxMeter) * 100)}%`;

      this.p2NameEl.textContent = p2.name;
      this.p2StyleEl.textContent = p2.style.name;
      this.p2HpEl.style.width = `${Math.max(0, (p2.hp / p2.maxHp) * 100)}%`;
      this.p2StamEl.style.width = `${Math.max(0, (p2.stamina / p2.maxStamina) * 100)}%`;
      this.p2MeterEl.style.width = `${Math.max(0, (p2.meter / p2.maxMeter) * 100)}%`;

      if (p1.comboCount >= 2) {
        this.arenaComboEl.textContent = `${p1.comboCount} HIT COMBO!`;
        this.arenaComboEl.classList.remove('hidden');
      } else {
        this.arenaComboEl.classList.add('hidden');
      }

      if (arenaDuel.phase === 'INTRO') {
        this.arenaBannerEl.textContent = 'ROUND 1 — FIGHT!';
        this.arenaBannerEl.classList.remove('hidden');
      } else if (arenaDuel.phase === 'FINISH_WINDOW') {
        this.arenaBannerEl.textContent = 'FINISH THEM! [X]  •  Skip [Space]';
        this.arenaBannerEl.classList.remove('hidden');
      } else if (arenaDuel.phase === 'FINISHER') {
        this.arenaBannerEl.textContent = p1.style.finisher.name;
        this.arenaBannerEl.classList.remove('hidden');
      } else if (arenaDuel.phase === 'RESULT') {
        this.arenaBannerEl.textContent = arenaDuel.outcome === 'arrested' ? 'ARRESTED!' : 'DEFEATED!';
        this.arenaBannerEl.classList.remove('hidden');
      } else {
        this.arenaBannerEl.classList.add('hidden');
      }
    } else {
      this.arenaHud.classList.add('hidden');
    }

    this._drawMinimap(player, traffic.vehicles, nemesis?.activeNemesis || null, landmarks || [], mission);
  }

  _drawMinimap(player, vehicles, nemesisNpc, landmarks, mission) {
    const ctx = this.ctx;
    const size = this.minimapCanvas.width;
    const half = size / 2;
    const scale = 0.72;

    ctx.fillStyle = '#0c233c';
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(half, half);

    // Coastal terrain & route strip
    const roadX = (0 - player.position.x) * scale;
    const startZ = (-125 - player.position.z) * scale;
    const endZ = (120 - player.position.z) * scale;
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(roadX, startZ);
    ctx.lineTo(roadX, endZ);
    ctx.stroke();

    // River Río Claro
    const riverZ = (-68 - player.position.z) * scale;
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(-half, riverZ);
    ctx.lineTo(half, riverZ);
    ctx.stroke();

    // Landmark icons (Hospital H, School S, Cafe C, Safehouse ★)
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const lm of landmarks) {
      const lx = (lm.x - player.position.x) * scale;
      const lz = (lm.z - player.position.z) * scale;
      if (Math.abs(lx) > half + 8 || Math.abs(lz) > half + 8) continue;
      ctx.fillStyle =
        lm.type === 'hospital' ? '#ef4444' :
        lm.type === 'school' ? '#f59e0b' :
        lm.type === 'safehouse' ? '#22c55e' : '#ec4899';
      ctx.fillRect(lx - 6, lz - 6, 12, 12);
      ctx.fillStyle = '#ffffff';
      const ch = lm.type === 'hospital' ? 'H' : lm.type === 'school' ? 'S' : lm.type === 'safehouse' ? '★' : 'C';
      ctx.fillText(ch, lx, lz + 0.5);
    }

    const now = performance.now();
    for (const v of vehicles) {
      if (v === player.vehicle) continue;
      const vx = (v.position.x - player.position.x) * scale;
      const vz = (v.position.z - player.position.z) * scale;
      if (Math.abs(vx) > half || Math.abs(vz) > half) continue;

      if (v.isPolice && v.driver === 'police') {
        ctx.fillStyle = Math.floor(now / 180) % 2 === 0 ? '#ef4444' : '#3b82f6';
        ctx.beginPath();
        ctx.arc(vx, vz, 3.6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(vx - 1.8, vz - 1.8, 3.6, 3.6);
      }
    }

    // Mission 01 Goons
    if (mission?.goons?.length) {
      ctx.fillStyle = '#ef4444';
      for (const g of mission.goons) {
        const gx = (g.position.x - player.position.x) * scale;
        const gz = (g.position.z - player.position.z) * scale;
        ctx.beginPath();
        ctx.arc(gx, gz, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // On-foot Nemesis NPC blip
    if (nemesisNpc) {
      const nx = (nemesisNpc.position.x - player.position.x) * scale;
      const nz = (nemesisNpc.position.z - player.position.z) * scale;
      if (Math.abs(nx) <= half && Math.abs(nz) <= half) {
        const pulse = 4.4 + Math.sin(now / 120) * 1.4;
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(nx, nz, pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.save();
    ctx.rotate(-player.yaw);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(-4.5, -5);
    ctx.lineTo(0, -2.5);
    ctx.lineTo(4.5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }
}
