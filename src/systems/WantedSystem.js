export class WantedSystem {
  constructor() {
    this.level = 0; // 0 to 5 stars
    this.evadeTimer = 0;
    this.evadeDuration = 12; // Seconds out of police range to drop 1 star
    this.crimeScore = 0;
    this.policeDisabled = false; // Stealth / Avoid Police Mode
  }

  toggleAvoidPolice() {
    this.policeDisabled = !this.policeDisabled;
    if (this.policeDisabled) {
      this.level = 0;
      this.crimeScore = 0;
      this.evadeTimer = 0;
    }
    return this.policeDisabled;
  }

  bribePolice(player) {
    if (this.level === 0) return { ok: false, reason: 'No active wanted level.' };
    const cost = this.level * 150;
    if (player.cash < cost) {
      return { ok: false, reason: `Need $${cost} to bribe dispatch.` };
    }
    player.cash -= cost;
    this.level = 0;
    this.crimeScore = 0;
    this.evadeTimer = 0;
    return { ok: true, cost };
  }

  reportCrime(severity = 1) {
    if (this.policeDisabled) return;
    this.crimeScore += severity;
    this.evadeTimer = 0;
    const nextLevel = Math.min(5, Math.max(this.level, Math.ceil(this.crimeScore / 2)));
    this.level = Math.max(this.level, nextLevel);
  }

  getEvadeProgress() {
    if (this.level === 0) return 0;
    return Math.min(1, this.evadeTimer / this.evadeDuration);
  }

  update(dt, playerPos, vehicles, pedestrians = []) {
    if (this.policeDisabled) {
      this.level = 0;
      return;
    }
    if (this.level === 0) return;

    let policeNearby = pedestrians.some(p => p.patrol && p.position.distanceTo(playerPos) < 55);
    for (const v of vehicles) {
      if (v.isPolice && v.driver === 'police') {
        if (v.position.distanceTo(playerPos) < 55) {
          policeNearby = true;
          break;
        }
      }
    }

    if (policeNearby) {
      this.evadeTimer = 0;
    } else {
      this.evadeTimer += dt;
      if (this.evadeTimer >= this.evadeDuration) {
        this.level = Math.max(0, this.level - 1);
        this.crimeScore = this.level * 2;
        this.evadeTimer = 0;
      }
    }
  }
}
