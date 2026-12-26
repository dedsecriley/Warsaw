export const RADIO_STATIONS = [
  { id: 'off', name: 'RADIO OFF', genre: 'Silence' },
  { id: 'flash', name: 'FLASH FM', genre: '80s Synthwave' },
  { id: 'vrock', name: 'V-ROCK', genre: 'Arena Rock' },
  { id: 'fever', name: 'FEVER 105', genre: 'Funk & Disco' },
];

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.engineGain = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.rotorLfo = null;
    this.sirenOsc = null;
    this.sirenGain = null;

    this.radioIndex = 1; // Default to FLASH FM when entering a car
    this.radioStep = 0;
    this.radioTimer = null;
    this.isInVehicle = false;
    this.currentVehicleType = null;
    this.muted = false;
    this.sfxBuffers = new Map();
    this._sfxLoaded = false;

    // Tropical rain & zone ambience nodes
    this.rainGain = null;
    this.forestGain = null;
    this.townGain = null;
    this.birdTimer = 0;
  }

  _preloadKenneySounds() {
    if (this._sfxLoaded || !this.ctx) return;
    this._sfxLoaded = true;
    const files = [
      'footstep00.ogg', 'footstep01.ogg', 'footstep02.ogg', 'footstep03.ogg',
      'drawKnife1.ogg', 'drawKnife2.ogg',
      'knifeSlice.ogg', 'knifeSlice2.ogg', 'chop.ogg',
      'metalClick.ogg', 'metalLatch.ogg',
      'metalPot1.ogg', 'metalPot2.ogg',
      'doorOpen_1.ogg', 'doorClose_1.ogg',
      'handleCoins.ogg', 'cloth1.ogg',
    ];
    for (const name of files) {
      fetch(`./assets/sounds/OGG/${name}`)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((buf) => (buf ? this.ctx.decodeAudioData(buf) : null))
        .then((audioBuf) => {
          if (audioBuf) this.sfxBuffers.set(name, audioBuf);
        })
        .catch(() => {});
    }
  }

  _playSample(name, volume = 0.5, rateJitter = 0.08) {
    if (!this.ctx || this.muted) return false;
    const buffer = this.sfxBuffers.get(name);
    if (!buffer) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = 1 + (Math.random() - 0.5) * rateJitter * 2;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(this.masterGain);
    src.start();
    return true;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.35;
    this.masterGain.connect(this.ctx.destination);

    // Engine synth chain
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 320;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc2.type = 'triangle';
    this.engineOsc1.frequency.value = 60;
    this.engineOsc2.frequency.value = 30;

    this.rotorLfo = this.ctx.createOscillator();
    this.rotorLfoGain = this.ctx.createGain();
    this.rotorLfo.frequency.value = 12;
    this.rotorLfoGain.gain.value = 0;
    this.rotorLfo.connect(this.rotorLfoGain);
    this.rotorLfoGain.connect(this.engineGain.gain);

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.engineOsc1.start();
    this.engineOsc2.start();
    this.rotorLfo.start();

    // Police siren synth
    this.sirenOsc = this.ctx.createOscillator();
    this.sirenGain = this.ctx.createGain();
    this.sirenOsc.type = 'sine';
    this.sirenGain.gain.value = 0;
    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(this.masterGain);
    this.sirenOsc.start();

    this._preloadKenneySounds();
    this._initAmbienceNodes();
    this._startRadioSequencer();
  }

  _initAmbienceNodes() {
    if (!this.ctx) return;
    // Continuous filtered noise buffer for tropical rain & river murmur
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;

    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = buf;
    rainSrc.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1800;
    rainFilter.Q.value = 0.7;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    rainSrc.start();

    const forestSrc = this.ctx.createBufferSource();
    forestSrc.buffer = buf;
    forestSrc.loop = true;
    const forestFilter = this.ctx.createBiquadFilter();
    forestFilter.type = 'lowpass';
    forestFilter.frequency.value = 480;
    this.forestGain = this.ctx.createGain();
    this.forestGain.gain.value = 0;
    forestSrc.connect(forestFilter);
    forestFilter.connect(this.forestGain);
    this.forestGain.connect(this.masterGain);
    forestSrc.start();
  }

  updateAmbience(dt, zone, rainIntensity = 0.4) {
    if (!this.ctx || !this.rainGain) return;
    const now = this.ctx.currentTime;
    const targetRain = this.muted ? 0 : 0.045 * rainIntensity;
    const isNature = zone === 'FOREST' || zone === 'RIVER' || zone === 'SAFEHOUSE';
    const targetForest = this.muted ? 0 : (isNature ? 0.055 : 0.012);

    this.rainGain.gain.setTargetAtTime(targetRain, now, 0.3);
    this.forestGain.gain.setTargetAtTime(targetForest, now, 0.35);

    if (isNature && !this.muted) {
      this.birdTimer -= dt;
      if (this.birdTimer <= 0) {
        this.birdTimer = 2.2 + Math.random() * 3.5;
        this._playBirdChirp();
      }
    }
  }

  _playBirdChirp() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const base = 1900 + Math.random() * 900;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.35, now + 0.06);
    osc.frequency.exponentialRampToValueAtTime(base * 0.9, now + 0.13);
    gain.gain.setValueAtTime(0.025, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  cycleRadio() {
    this.unlock();
    this.radioIndex = (this.radioIndex + 1) % RADIO_STATIONS.length;
    this.radioStep = 0;
    this.playBlip(520, 0.06);
    return RADIO_STATIONS[this.radioIndex];
  }

  getCurrentStation() {
    return RADIO_STATIONS[this.radioIndex];
  }

  _configureEngineForType(type) {
    if (!this.ctx || this.currentVehicleType === type) return;
    this.currentVehicleType = type;

    if (type === 'muscle') {
      this.engineOsc1.type = 'sawtooth';
      this.engineOsc2.type = 'square';
      this.engineFilter.frequency.value = 220;
      this.rotorLfoGain.gain.value = 0;
    } else if (type === 'motorcycle') {
      this.engineOsc1.type = 'sawtooth';
      this.engineOsc2.type = 'sawtooth';
      this.engineFilter.frequency.value = 950;
      this.rotorLfoGain.gain.value = 0;
    } else if (type === 'truck') {
      this.engineOsc1.type = 'square';
      this.engineOsc2.type = 'triangle';
      this.engineFilter.frequency.value = 160;
      this.rotorLfoGain.gain.value = 0;
    } else if (type === 'helicopter') {
      this.engineOsc1.type = 'triangle';
      this.engineOsc2.type = 'sawtooth';
      this.engineFilter.frequency.value = 280;
      this.rotorLfo.frequency.value = 14;
      this.rotorLfoGain.gain.value = 0.14;
    } else if (type === 'supercar' || type === 'sports') {
      this.engineOsc1.type = 'sawtooth';
      this.engineOsc2.type = 'triangle';
      this.engineFilter.frequency.value = 640;
      this.rotorLfoGain.gain.value = 0;
    } else {
      this.engineOsc1.type = 'triangle';
      this.engineOsc2.type = 'sine';
      this.engineFilter.frequency.value = 340;
      this.rotorLfoGain.gain.value = 0;
    }
  }

  update(vehicle, wantedLevel, nowSec) {
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    this.isInVehicle = Boolean(vehicle);

    if (vehicle) {
      this._configureEngineForType(vehicle.type);
      const speedNorm = Math.min(1, Math.abs(vehicle.speed) / vehicle.spec.maxSpeed);

      let baseFreq = 52;
      let span = 110;
      if (vehicle.type === 'motorcycle') { baseFreq = 95; span = 190; }
      else if (vehicle.type === 'muscle') { baseFreq = 42; span = 88; }
      else if (vehicle.type === 'truck') { baseFreq = 34; span = 52; }
      else if (vehicle.type === 'tank') { baseFreq = 26; span = 34; }
      else if (vehicle.type === 'supercar') { baseFreq = 68; span = 155; }
      else if (vehicle.type === 'airplane') { baseFreq = 78; span = 140; }
      else if (vehicle.type === 'helicopter') {
        baseFreq = 58;
        span = 30;
        this.rotorLfo.frequency.setTargetAtTime(11 + speedNorm * 8, now, 0.08);
      }

      const targetF1 = baseFreq + speedNorm * span;
      this.engineOsc1.frequency.setTargetAtTime(targetF1, now, 0.06);
      this.engineOsc2.frequency.setTargetAtTime(targetF1 * 0.5, now, 0.06);
      this.engineFilter.frequency.setTargetAtTime(220 + speedNorm * 700, now, 0.08);
      this.engineGain.gain.setTargetAtTime(0.14 + speedNorm * 0.14, now, 0.06);
    } else {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
    }

    // Police siren wail
    const sirenActive = wantedLevel > 0 || (vehicle && vehicle.isPolice);
    if (sirenActive && !this.muted) {
      const wail = 640 + Math.sin(nowSec * 5.2) * 240;
      this.sirenOsc.frequency.setTargetAtTime(wail, now, 0.03);
      this.sirenGain.gain.setTargetAtTime(vehicle?.isPolice ? 0.08 : 0.035, now, 0.08);
    } else {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  playCollision(intensity = 1) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.18);
    gain.gain.setValueAtTime(Math.min(0.45, 0.15 * intensity), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  playBlip(freq = 440, dur = 0.05) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  _startRadioSequencer() {
    if (this.radioTimer) clearInterval(this.radioTimer);
    this.radioTimer = setInterval(() => {
      if (!this.ctx || !this.isInVehicle || this.muted) return;
      const station = RADIO_STATIONS[this.radioIndex];
      if (!station || station.id === 'off') return;

      const step = this.radioStep % 16;
      this.radioStep++;
      const now = this.ctx.currentTime;

      if (station.id === 'flash') {
        // 80s Synthwave arpeggio + kick
        const bassNotes = [110, 110, 130.8, 146.8, 164.8, 146.8, 130.8, 98];
        const freq = bassNotes[step % bassNotes.length];
        this._playRadioNote(freq, 'sawtooth', 0.09, 0.14, 480);
        if (step % 4 === 0) this._playKick(now);
        if (step % 2 === 1) this._playRadioNote(freq * 4, 'triangle', 0.04, 0.09, 1400);
      } else if (station.id === 'vrock') {
        // Arena Rock power chords
        const root = step < 8 ? 82.4 : step < 12 ? 98.0 : 110.0;
        if (step % 2 === 0) {
          this._playRadioNote(root, 'sawtooth', 0.11, 0.18, 620);
          this._playRadioNote(root * 1.5, 'square', 0.06, 0.16, 700);
        }
        if (step % 4 === 0) this._playKick(now);
      } else if (station.id === 'fever') {
        // Funk/Disco octave bass
        const funk = [98, 196, 116.5, 130.8, 146.8, 196, 130.8, 116.5];
        const freq = funk[step % funk.length];
        this._playRadioNote(freq, 'triangle', 0.11, 0.14, 800);
        if (step % 4 === 0) this._playKick(now);
        if (step % 4 === 2) this._playRadioNote(784, 'square', 0.03, 0.06, 2000);
      }
    }, 145);
  }

  _playRadioNote(freq, type, vol, dur, cutoff) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  _playKick(now) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.1);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  _playNoiseBurst(duration, cutoff, vol) {
    if (!this.ctx || this.muted) return;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start();
  }

  playPunch() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.08);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playBatSwing() {
    this.unlock();
    this._playNoiseBurst(0.14, 720, 0.22);
  }

  playGunshot(kind = 'pistol') {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (kind === 'smg') {
      this._playNoiseBurst(0.065, 2200, 0.24);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.05);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.06);
    } else {
      this._playNoiseBurst(0.12, 1600, 0.34);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.1);
      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.12);
    }
  }

  playRocketLaunch() {
    this.unlock();
    this._playNoiseBurst(0.45, 900, 0.36);
  }

  playExplosion() {
    this.unlock();
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this._playNoiseBurst(0.75, 520, 0.52);
    const sub = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(95, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.55);
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    sub.connect(gain);
    gain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.6);
  }

  playReload() {
    this.unlock();
    if (!this._playSample('metalLatch.ogg', 0.55)) {
      this.playBlip(300, 0.04);
    }
    setTimeout(() => {
      if (!this._playSample('metalClick.ogg', 0.5)) this.playBlip(460, 0.05);
    }, 180);
  }

  playFootstep() {
    const idx = Math.floor(Math.random() * 4);
    this._playSample(`footstep0${idx}.ogg`, 0.24, 0.12);
  }

  playWeaponDraw() {
    this.unlock();
    if (!this._playSample(Math.random() > 0.5 ? 'drawKnife1.ogg' : 'drawKnife2.ogg', 0.5)) {
      this.playBlip(380, 0.04);
    }
  }

  playBladeSwing() {
    this.unlock();
    if (!this._playSample(Math.random() > 0.5 ? 'knifeSlice.ogg' : 'knifeSlice2.ogg', 0.55)) {
      this.playBatSwing();
    }
  }

  playMetalHit() {
    this._playSample(Math.random() > 0.5 ? 'metalPot1.ogg' : 'metalPot2.ogg', 0.5);
  }

  playCarDoor(open = true) {
    this.unlock();
    this._playSample(open ? 'doorOpen_1.ogg' : 'doorClose_1.ogg', 0.55);
  }

  playCoins() {
    this._playSample('handleCoins.ogg', 0.5);
  }

  playDryFire() {
    this.unlock();
    if (!this._playSample('metalClick.ogg', 0.4)) this.playBlip(140, 0.04);
  }

  playHitMarker() {
    this.playBlip(980, 0.035);
  }

  playHorn() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    for (const freq of [392, 494]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  }
}
