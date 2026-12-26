import { hitByVehicle, resolveVehiclePair } from './ImpactPhysics.js';
import * as THREE from 'three';
import { Vehicle } from '../entities/Vehicle.js';
import { HALF_WORLD } from '../world/CostaRicaWorld.js';

const AMBIENT_TYPES = ['sedan', 'taxi', 'muscle', 'sports', 'supercar'];
const VEH_GLB_MAP = {
  supercar: 'cars_sportscar2',
  sports: 'cars_sportscar',
  taxi: 'cars_taxi',
  sedan: 'cars_normalcar1',
  police: 'cars_cop',
  muscle: 'cars_suv',
};

export class TrafficSystem {
  constructor(scene, world, assetManager = null, audio = null) {
    this.scene = scene;
    this.world = world;
    this.assetManager = assetManager;
    this.audio = audio;
    this.vehicles = [];
    this.maxAmbient = 10;
    this.maxPolice = 4;
    this.signalTimer = 0;

    // Semantic placement in roadside parking bays & dedicated launch zones (never blocking active lanes)
    this.vehicles.push(new Vehicle(scene, 'supercar', 6.4, 92, Math.PI)); // Parked outside Escuela del Mar
    this.vehicles.push(new Vehicle(scene, 'sports', -6.4, 74, Math.PI)); // Parked by Café Brisa
    this.vehicles.push(new Vehicle(scene, 'motorcycle', 6.4, 102, Math.PI)); // Curbside parking bay
    this.vehicles.push(new Vehicle(scene, 'boat', -18, -68, -Math.PI / 2)); // Río Claro launch
    this.vehicles.push(new Vehicle(scene, 'ship', 68, 82, 0)); // Deep water off Harbor Pier
    this.vehicles.push(new Vehicle(scene, 'propplane', 42, 46, Math.PI)); // Coastal Beach Runway
    this.vehicles.push(new Vehicle(scene, 'airplane', 42, -16, Math.PI)); // South Beach Strip
    this.vehicles.push(new Vehicle(scene, 'helicopter', 12, -104, 0)); // Safehouse Clearing
  }

  _applyGlbIfAvailable(v) {
    if (!this.assetManager) return;
    const id = VEH_GLB_MAP[v.type];
    if (!id) return;
    this.assetManager.loadModel(id, 4.4).then((m) => {
      if (m) v.attachGlbModel(m);
    });
  }

  _spawnAmbientCar(playerPos) {
    const dir = Math.random() > 0.5 ? 1 : -1;
    // Right-hand driving lanes: northbound x = +3.1, southbound x = -3.1
    const x = dir > 0 ? 3.1 : -3.1;
    const z = dir > 0 ? 24 : 118;
    const yaw = dir > 0 ? 0 : Math.PI;

    const dist = Math.hypot(x - playerPos.x, z - playerPos.z);
    if (dist < 26 || dist > 165) return;

    // Ensure spawn lane is clear of other cars
    for (const other of this.vehicles) {
      if (Math.hypot(other.position.x - x, other.position.z - z) < 12) return;
    }

    const type = AMBIENT_TYPES[Math.floor(Math.random() * AMBIENT_TYPES.length)];
    const car = new Vehicle(this.scene, type, x, z, yaw);
    car.driver = 'ai';
    car.speed = 10;
    car.hornCooldown = 0;
    this.vehicles.push(car);
    this._applyGlbIfAvailable(car);
  }

  _spawnPoliceCar(playerPos) {
    const dir = playerPos.z > 70 ? -1 : 1;
    const x = dir > 0 ? 3.1 : -3.1;
    const z = THREE.MathUtils.clamp(playerPos.z - dir * 55, 22, 120);

    const cop = new Vehicle(this.scene, 'police', x, z, dir > 0 ? 0 : Math.PI);
    cop.driver = 'police';
    cop.speed = 18;
    this.vehicles.push(cop);
    this._applyGlbIfAvailable(cop);
  }

  findNearestVehicle(pos, maxDist = 6.0) {
    let best = null;
    let bestDist = maxDist;
    for (const v of this.vehicles) {
      if (v.disabled || v.driver === 'player') continue;
      const d = Math.hypot(v.position.x - pos.x, v.position.z - pos.z);
      const dy = Math.abs(v.position.y - pos.y);
      if (d < bestDist && dy < 3.5) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  _isObstacleInForwardCone(v, targetPos, maxDist, halfWidth) {
    const dx = targetPos.x - v.position.x;
    const dz = targetPos.z - v.position.z;
    const fwdX = Math.sin(v.yaw);
    const fwdZ = Math.cos(v.yaw);
    const forwardDist = dx * fwdX + dz * fwdZ;
    if (forwardDist < 1.2 || forwardDist > maxDist) return false;
    const lateralDist = Math.abs(dx * fwdZ - dz * fwdX);
    return lateralDist < halfWidth;
  }

  update(dt, player, wantedSystem, nightAmount, onCollision, peds = null) {
    const playerPos = player.position;
    this.signalTimer = (this.signalTimer + dt) % 16;
    const northSouthRed = this.signalTimer > 11; // 5s cross-street red phase at z = 82

    const ambientCount = this.vehicles.filter((v) => v.driver === 'ai').length;
    if (ambientCount < this.maxAmbient) {
      this._spawnAmbientCar(playerPos);
    }

    const wantedLevel = wantedSystem.level;
    const patrols = new Set((peds?.peds || []).filter(p => p.patrol).map(p => p.patrol));
    const policeCount = patrols.size + this.vehicles.filter(v => v.driver === 'police').length;
    const desiredPolice = wantedLevel === 0 ? 0 : Math.min(this.maxPolice, wantedLevel);
    if (policeCount < desiredPolice) {
      this._spawnPoliceCar(playerPos);
    }

    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      if (v.exitTime > 0) v.exitTime -= dt;
      if (v.driver === 'boarding') continue;
      if (v.deployed && !v.driver && !patrols.has(v) && !v.disabled && v.position.distanceTo(playerPos) > 85) {
        v.dispose();
        this.vehicles.splice(i, 1);
        continue;
      }
      if (v.disabled || v.hp <= v.maxHp * 0.15) continue;
      v.setNightMode(nightAmount);
      if (v.hornCooldown > 0) v.hornCooldown -= dt;

      if (v.driver === 'player') {
        v.setSirenActive(v.isPolice, dt);
        continue;
      }

      const distToPlayer = v.position.distanceTo(playerPos);
      if ((v.driver === 'ai' || v.driver === 'police') && distToPlayer > 200) {
        v.dispose();
        this.vehicles.splice(i, 1);
        continue;
      }

      if (v.driver === 'police') {
        const pursuing = wantedLevel > 0;
        v.setSirenActive(pursuing, dt);
        if (peds && pursuing && distToPlayer < 14 && Math.abs(v.speed) < 6) {
          peds.disembark(v);
          continue;
        }
        if (pursuing) {
          const dx = playerPos.x - v.position.x;
          const dz = playerPos.z - v.position.z;
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - v.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          v.yaw += THREE.MathUtils.clamp(diff, -2.5 * dt, 2.5 * dt);
          const targetSpeed = distToPlayer > 11 ? 28 + wantedLevel * 2 : 0;
          v.speed += (targetSpeed - v.speed) * Math.min(1, dt * 3.5);
        } else {
          v.speed *= Math.max(0, 1 - dt * 2);
          if (v.speed < 0.5) v.driver = null;
        }
        v._integrateMovement(dt, this.world);
      } else if (v.driver === 'ai') {
        let blocked = false;
        let blockedByPlayer = false;

        // Steer around stationary obstructions, then merge back into the lane.
        const lane = Math.cos(v.yaw) >= 0 ? 1 : -1;
        if (v.passing && (!v.passing.mesh.parent || (v.position.z - v.passing.position.z) * lane > 6)) {
          v.passing = null;
        }
        let obstacle = null;
        // 1. Check vehicles ahead in lane
        for (const other of this.vehicles) {
          if (other === v || other === v.passing || Math.abs(v.position.y - other.position.y) > 2) continue;
          if (this._isObstacleInForwardCone(v, other.position, 12.5, 2.4)) {
            obstacle = other;
            blocked = true;
            break;
          }
        }
        if (!v.passing && obstacle && Math.abs(obstacle.speed) < 1 && Math.abs(v.speed) < 1) {
          v.waitTime = (v.waitTime || 0) + dt;
          if (v.waitTime > 0.85) {
            v.passing = obstacle;
            const clearance = (v.spec.width + obstacle.spec.width) / 2 + 0.95;
            const side = obstacle.position.x * lane > 1 ? -lane : lane;
            v.passX = obstacle.position.x + side * clearance;
            v.waitTime = 0;
          }
        } else v.waitTime = 0;
        const offset = (v.passing ? v.passX : lane * 3.1) - v.position.x;
        const desiredYaw = Math.atan2(offset, lane * (v.passing ? 3.5 : 9));
        const turn = Math.atan2(Math.sin(desiredYaw - v.yaw), Math.cos(desiredYaw - v.yaw));
        v.yaw += THREE.MathUtils.clamp(turn, -dt * 1.4, dt * 1.4);

        // 2. Check Wilhelm (player on foot) in forward braking cone -> brake & honk!
        if (!blocked && !player.vehicle && player.position.y < 2.2) {
          if (this._isObstacleInForwardCone(v, playerPos, 11.5, 2.6)) {
            blocked = true;
            blockedByPlayer = true;
          }
        }

        // 3. Check Pedestrians in forward cone -> yield smoothly!
        if (!blocked && peds?.peds) {
          for (const ped of peds.peds) {
            if (this._isObstacleInForwardCone(v, ped.position, 10.0, 2.5)) {
              blocked = true;
              break;
            }
          }
        }

        // 4. Virtual Intersection Yield at Puerto Solís Cross Street (z = 82)
        if (!blocked && northSouthRed) {
          const approachingFromSouth = Math.cos(v.yaw) > 0 && v.position.z > 70 && v.position.z < 75;
          const approachingFromNorth = Math.cos(v.yaw) < 0 && v.position.z < 94 && v.position.z > 89;
          if (approachingFromSouth || approachingFromNorth) blocked = true;
        }

        if (blockedByPlayer && v.hornCooldown <= 0) {
          v.hornCooldown = 2.8;
          this.audio?.playHorn?.();
        }

        const targetSpeed = blocked ? 0 : v.passing ? 5.5 : 11.5;
        const brakeRate = blocked ? 8.5 : 3.2;
        v.speed += (targetSpeed - v.speed) * Math.min(1, dt * brakeRate);
        v._integrateMovement(dt, this.world);

        // Despawn cleanly when leaving town road corridor
        if (v.position.z < 20 || v.position.z > 124 || Math.abs(v.position.x) > HALF_WORLD) {
          v.dispose();
          this.vehicles.splice(i, 1);
          continue;
        }
      } else if (v.driver !== 'nemesis') {
        v.speed *= Math.max(0, 1 - dt * 3);
        if (v.isAir && v.position.y > 0.05) {
          v.position.y = Math.max(0, v.position.y - 6 * dt);
          v.mesh.position.y = v.position.y;
        }
        if (Math.hypot(v.speed, v.slide) > 0.1 || v.position.y > 0.1 || Math.abs(v.impactPitch) + Math.abs(v.impactRoll) > 0.001) {
          v._integrateMovement(dt, this.world);
        }
      }
    }

    // Mass-weighted vehicle-to-vehicle momentum physics
    for (let i = 0; i < this.vehicles.length; i++) {
      const a = this.vehicles[i];
      for (let j = i + 1; j < this.vehicles.length; j++) {
        const b = this.vehicles[j];
        const impact = resolveVehiclePair(a, b, this.world);
        if (impact > 5 && (a.driver === 'player' || b.driver === 'player')) {
          onCollision?.(a, b, impact);
          if (impact > 8 && (a.driver === 'player' ? b : a).isPolice) wantedSystem.reportCrime(1);
        }
      }
    }

    for (const car of this.vehicles) {
      const hit = hitByVehicle(player, car, this.world);
      if (hit) this.audio?.playCollision?.(Math.min(2, hit / 12));
      for (const ped of peds?.peds || []) {
        const speed = hitByVehicle(ped, car, this.world);
        if (speed && car.driver === 'player') {
          wantedSystem.reportCrime(1);
          this.audio?.playCollision?.(Math.min(2, speed / 12));
        }
      }
    }
  }
}
