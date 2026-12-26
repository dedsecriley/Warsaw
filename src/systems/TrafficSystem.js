import * as THREE from 'three';
import { Vehicle } from '../entities/Vehicle.js';
import { HALF_WORLD, CHUNK_SPAN, GRID_SIZE } from '../world/CostaRicaWorld.js';

const AMBIENT_TYPES = ['sedan', 'taxi', 'muscle', 'sports', 'motorcycle', 'truck', 'supercar'];

export class TrafficSystem {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.vehicles = [];
    this.maxAmbient = 18;
    this.maxPolice = 4;

    // Starter fleet across Costa Rica regions (Cars, Boat at Río Claro, Ship at Harbor, Prop Plane on Beach, Jet at Town Edge)
    this.vehicles.push(new Vehicle(scene, 'supercar', 4, 92, Math.PI)); // Fast Car in Puerto Solís
    this.vehicles.push(new Vehicle(scene, 'sports', -4, 72, Math.PI));
    this.vehicles.push(new Vehicle(scene, 'boat', -18, -68, -Math.PI / 2)); // Speedboat on Río Claro toward Mangroves
    this.vehicles.push(new Vehicle(scene, 'ship', 68, 82, 0)); // Fishing Ship off Puerto Solís Pier
    this.vehicles.push(new Vehicle(scene, 'propplane', 42, 46, Math.PI)); // Propeller Plane on Coastal Beach
    this.vehicles.push(new Vehicle(scene, 'airplane', 42, -16, Math.PI)); // Jet on Coastal Strip
    this.vehicles.push(new Vehicle(scene, 'helicopter', 12, -104, 0)); // Helicopter near Safehouse Yard
    this.vehicles.push(new Vehicle(scene, 'motorcycle', 6, 102, Math.PI));
  }

  _spawnAmbientCar(playerPos) {
    const dir = Math.random() > 0.5 ? 1 : -1;
    const laneOffset = 3.2;
    const x = dir > 0 ? -laneOffset : laneOffset;
    const z = 30 + Math.random() * 82;
    const yaw = dir > 0 ? 0 : Math.PI;

    const dist = Math.hypot(x - playerPos.x, z - playerPos.z);
    if (dist < 32 || dist > 165) return;

    const type = AMBIENT_TYPES[Math.floor(Math.random() * AMBIENT_TYPES.length)];
    const car = new Vehicle(this.scene, type, x, z, yaw);
    car.driver = 'ai';
    car.speed = type === 'truck' ? 9 : 12;
    this.vehicles.push(car);
  }

  _spawnPoliceCar(playerPos) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 95 + Math.random() * 45;
    const x = THREE.MathUtils.clamp(playerPos.x + Math.cos(angle) * dist, -HALF_WORLD, HALF_WORLD);
    const z = THREE.MathUtils.clamp(playerPos.z + Math.sin(angle) * dist, -HALF_WORLD, HALF_WORLD);

    const cop = new Vehicle(this.scene, 'police', x, z, 0);
    cop.driver = 'police';
    cop.speed = 18;
    this.vehicles.push(cop);
  }

  findNearestVehicle(pos, maxDist = 6.0) {
    let best = null;
    let bestDist = maxDist;
    for (const v of this.vehicles) {
      if (v.driver === 'player') continue;
      const d = Math.hypot(v.position.x - pos.x, v.position.z - pos.z);
      const dy = Math.abs(v.position.y - pos.y);
      if (d < bestDist && dy < 3.5) {
        bestDist = d;
        best = v;
      }
    }
    return best;
  }

  update(dt, player, wantedSystem, nightAmount, onCollision) {
    const playerPos = player.position;

    const ambientCount = this.vehicles.filter((v) => v.driver === 'ai').length;
    if (ambientCount < this.maxAmbient) {
      this._spawnAmbientCar(playerPos);
    }

    const wantedLevel = wantedSystem.level;
    const policeCount = this.vehicles.filter((v) => v.driver === 'police').length;
    const desiredPolice = wantedLevel === 0 ? 0 : Math.min(this.maxPolice, wantedLevel);
    if (policeCount < desiredPolice) {
      this._spawnPoliceCar(playerPos);
    }

    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      v.setNightMode(nightAmount);

      if (v.driver === 'player') {
        v.setSirenActive(v.isPolice, dt);
        continue;
      }

      const distToPlayer = v.position.distanceTo(playerPos);
      if ((v.driver === 'ai' || v.driver === 'police') && distToPlayer > 220) {
        v.dispose();
        this.vehicles.splice(i, 1);
        continue;
      }

      if (v.driver === 'police') {
        const pursuing = wantedLevel > 0;
        v.setSirenActive(pursuing, dt);
        if (pursuing) {
          const dx = playerPos.x - v.position.x;
          const dz = playerPos.z - v.position.z;
          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - v.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          v.yaw += THREE.MathUtils.clamp(diff, -2.5 * dt, 2.5 * dt);
          const targetSpeed = distToPlayer > 14 ? 32 + wantedLevel * 2 : 20;
          v.speed += (targetSpeed - v.speed) * Math.min(1, dt * 3);
        } else {
          v.speed *= Math.max(0, 1 - dt * 2);
          if (v.speed < 0.5) v.driver = null;
        }
        v._integrateMovement(dt, this.world);
      } else if (v.driver === 'ai') {
        let blocked = false;
        for (const other of this.vehicles) {
          if (other === v) continue;
          const toOtherX = other.position.x - v.position.x;
          const toOtherZ = other.position.z - v.position.z;
          const d = Math.hypot(toOtherX, toOtherZ);
          if (d < 11) {
            const fwdDot = toOtherX * Math.sin(v.yaw) + toOtherZ * Math.cos(v.yaw);
            if (fwdDot > 0) {
              blocked = true;
              break;
            }
          }
        }
        const targetSpeed = blocked ? 0 : (v.type === 'truck' ? 10 : 14);
        v.speed += (targetSpeed - v.speed) * Math.min(1, dt * 4);
        v._integrateMovement(dt, this.world);

        if (Math.abs(v.position.x) > HALF_WORLD + 6 || Math.abs(v.position.z) > HALF_WORLD + 6) {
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
        if (Math.abs(v.speed) > 0.1 || v.position.y > 0.1) {
          v._integrateMovement(dt, this.world);
        }
      }
    }

    // Mass-weighted vehicle-to-vehicle momentum physics
    for (let i = 0; i < this.vehicles.length; i++) {
      const a = this.vehicles[i];
      for (let j = i + 1; j < this.vehicles.length; j++) {
        const b = this.vehicles[j];
        if (Math.abs(a.position.y - b.position.y) > 3.5) continue;
        const dx = b.position.x - a.position.x;
        const dz = b.position.z - a.position.z;
        const dist = Math.hypot(dx, dz);
        const minDist = a.radius + b.radius;
        if (dist < minDist && dist > 0.001) {
          const totalMass = a.mass + b.mass;
          const shareA = b.mass / totalMass;
          const shareB = a.mass / totalMass;

          const overlap = minDist - dist;
          const nx = dx / dist;
          const nz = dz / dist;
          a.position.x -= nx * overlap * shareA;
          a.position.z -= nz * overlap * shareA;
          b.position.x += nx * overlap * shareB;
          b.position.z += nz * overlap * shareB;

          const impact = Math.abs(a.speed - b.speed);
          if (impact > 5 && (a.driver === 'player' || b.driver === 'player')) {
            onCollision?.(a, b, impact);
          }

          if ((a.driver === 'player' && b.isPolice) || (b.driver === 'player' && a.isPolice)) {
            if (impact > 8) wantedSystem.reportCrime(1);
          }
          a.speed *= 1 - 0.4 * shareA;
          b.speed *= 1 - 0.4 * shareB;
        }
      }
    }
  }
}
