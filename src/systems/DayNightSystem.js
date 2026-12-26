import * as THREE from 'three';

export class DayNightSystem {
  constructor(scene, dirLight, hemiLight) {
    this.scene = scene;
    this.dirLight = dirLight;
    this.hemiLight = hemiLight;
    this.timeHours = 15.5; // Start at golden afternoon
    this.speedHoursPerSec = 0.12; // 1 full day every ~200s
  }

  advanceHours(hours) {
    this.timeHours = (this.timeHours + hours) % 24;
  }

  getFormattedTime() {
    const h = Math.floor(this.timeHours);
    const m = Math.floor((this.timeHours - h) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  update(dt, world) {
    this.timeHours = (this.timeHours + dt * this.speedHoursPerSec) % 24;

    // Sun angle: 6:00 sunrise, 12:00 zenith, 18:00 sunset
    const sunAngle = ((this.timeHours - 6) / 24) * Math.PI * 2;
    const sunY = Math.sin(sunAngle);
    const sunX = Math.cos(sunAngle);

    this.dirLight.position.set(sunX * 140, Math.max(12, sunY * 160), 60);

    const dayFactor = THREE.MathUtils.clamp((sunY + 0.15) / 0.65, 0, 1);
    const nightAmount = 1 - dayFactor;

    // Sky & fog interpolation
    const daySky = new THREE.Color(0x60a5fa);
    const sunsetSky = new THREE.Color(0xfb7185);
    const nightSky = new THREE.Color(0x090d16);

    let skyColor;
    if (sunY > 0.25) {
      skyColor = daySky.clone();
    } else if (sunY > -0.15) {
      const t = (sunY + 0.15) / 0.4;
      skyColor = sunsetSky.clone().lerp(daySky, t);
    } else {
      const t = THREE.MathUtils.clamp((-sunY - 0.15) / 0.35, 0, 1);
      skyColor = sunsetSky.clone().lerp(nightSky, t);
    }

    this.scene.background = skyColor;
    this.scene.fog.color.copy(skyColor);

    this.dirLight.intensity = 0.25 + dayFactor * 1.35;
    this.hemiLight.intensity = 0.28 + dayFactor * 0.55;

    world.setNightMode(nightAmount);
    return nightAmount;
  }
}
