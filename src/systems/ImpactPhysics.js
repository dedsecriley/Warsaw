import * as THREE from 'three';

// Horizontal contact axes in world coordinates. Cars keep their forward drivetrain
// speed and a separate sideways velocity that tyre grip dissipates over time.
function axes(car) {
  const s = Math.sin(car.yaw), c = Math.cos(car.yaw);
  return [new THREE.Vector3(s, 0, c), new THREE.Vector3(c, 0, -s)];
}

function extent(car, basis, axis) {
  return (Math.abs(basis[0].dot(axis)) * car.spec.length +
    Math.abs(basis[1].dot(axis)) * car.spec.width) / 2;
}

export function resolveVehiclePair(a, b, world) {
  if (a.position.y >= b.position.y + b.height || b.position.y >= a.position.y + a.height) return 0;
  const dx = b.position.x - a.position.x, dz = b.position.z - a.position.z;
  const reach = a.bodyRadius + b.bodyRadius;
  if (dx * dx + dz * dz >= reach * reach) return 0;
  const invA = a.disabled || a.driver === 'boarding' ? 0 : 1 / a.mass;
  const invB = b.disabled || b.driver === 'boarding' ? 0 : 1 / b.mass;
  const total = invA + invB;
  if (!total) return 0;
  const basisA = axes(a), basisB = axes(b);
  let depth = Infinity, normal;
  for (const axis of [...basisA, ...basisB]) {
    const signed = dx * axis.x + dz * axis.z;
    const overlap = extent(a, basisA, axis) + extent(b, basisB, axis) - Math.abs(signed);
    if (overlap <= 0) return 0;
    if (overlap < depth) {
      depth = overlap;
      normal = axis.clone().multiplyScalar(signed < 0 ? -1 : 1);
    }
  }

  // Resolve penetration even if the cars are already separating.
  for (const [car, share] of [[a, -invA / total], [b, invB / total]]) {
    if (!share) continue;
    car.position.addScaledVector(normal, share * (depth + 0.001));
    world.resolveCollisions(car.position, car.radius, car.height);
    car.mesh.position.copy(car.position);
  }
  const closing = a.velocityAlong(normal) - b.velocityAlong(normal);
  if (closing <= 0) return 0;
  const restitution = closing > 3 ? 0.26 : 0;
  const impulse = (1 + restitution) * closing / total;
  a.applyImpulse(normal, -impulse * invA);
  b.applyImpulse(normal, impulse * invB);
  return closing;
}

// Circle against the oriented vehicle footprint, including the nose and corners.
export function hitByVehicle(actor, car, world) {
  if (actor.vehicle || actor.boarding || actor.exit || actor.impact || car.disabled ||
      actor.position.y >= car.position.y + car.height || actor.position.y + 1.7 <= car.position.y) return 0;
  const radius = actor.radius || 0.4;
  if (actor.position.distanceToSquared(car.position) > (car.bodyRadius + radius + 1) ** 2) return 0;
  const [forward, right] = axes(car);
  const delta = actor.position.clone().sub(car.position).setY(0);
  const z = delta.dot(forward), x = delta.dot(right);
  const halfL = car.spec.length / 2, halfW = car.spec.width / 2;
  const normal = delta.addScaledVector(forward, -THREE.MathUtils.clamp(z, -halfL, halfL))
    .addScaledVector(right, -THREE.MathUtils.clamp(x, -halfW, halfW));
  const distance = normal.length();
  if (distance >= radius) return 0;
  let push = radius - distance;
  if (distance > 1e-6) normal.divideScalar(distance);
  else {
    const side = halfW - Math.abs(x) < halfL - Math.abs(z);
    normal.copy(side ? right : forward).multiplyScalar((side ? x : z) < 0 ? -1 : 1);
    push += side ? halfW - Math.abs(x) : halfL - Math.abs(z);
  }
  actor.position.addScaledVector(normal, push);
  world.resolveCollisions(actor.position, radius, 1.7);
  const speed = car.velocityAlong(normal);
  if (speed < 3 || actor.invulnerableTimer > 0) return 0;
  const hard = speed >= 8;
  actor.impact = {
    age: 0, hard, duration: hard ? 1.55 : 0.62,
    velocity: normal.clone().multiplyScalar(Math.min(16, speed * 0.78)),
    lift: hard ? Math.min(5, speed * 0.25) : 0,
    baseY: actor.position.y
  };
  // A frontal strike rolls the character off the nearest side of the hood.
  if (Math.abs(normal.dot(forward)) > 0.65) {
    const clearance = Math.max(0, halfW + radius + 0.5 - Math.abs(x));
    actor.impact.velocity.addScaledVector(right, (x < 0 ? -1 : 1) * clearance * 4.5);
    if (hard) actor.impact.lift = Math.max(5.6, actor.impact.lift);
  }
  actor.yaw = Math.atan2(-normal.x, -normal.z);
  actor.mesh.rotation.order = 'YXZ';
  actor.mesh.rotation.y = actor.yaw;
  actor.animController?.playOneShot('HitReact', 0.42, 1.1);
  actor.talking = false;
  if (actor.health !== undefined) {
    actor.health = Math.max(0, actor.health - Math.min(75, Math.round((speed - 2) * 1.6)));
    actor.velocity.set(0, 0, 0);
    actor.attackTimer = actor.dodgeTimer = 0;
    actor.invulnerableTimer = actor.impact.duration + 0.4;
  } else {
    actor.fleeTimer = 4;
    if (!actor.isLocal) actor.hp -= Math.round(speed * 2.5);
  }
  car.applyImpulse(normal, -speed * Math.min(0.18, 0.08 / car.mass));
  return speed;
}

export function updateImpact(actor, dt, world) {
  const hit = actor.impact;
  hit.age += dt;
  const t = Math.min(hit.age / hit.duration, 1);
  actor.position.addScaledVector(hit.velocity, dt);
  hit.velocity.multiplyScalar(Math.exp(-dt * 3.6));
  actor.position.y = hit.baseY + Math.max(0, hit.lift * hit.age - 11 * hit.age ** 2);
  world.resolveCollisions(actor.position, actor.radius || 0.4, 1.7);
  const fall = THREE.MathUtils.smoothstep(t, 0, 0.24) * (1 - THREE.MathUtils.smoothstep(t, 0.58, 1));
  actor.mesh.position.copy(actor.position);
  if (hit.hard) {
    // Imported rigs have a forward offset from their root pivot.
    actor.mesh.position.y += (actor.animController ? 0.7 : 0.24) * fall;
  }
  actor.mesh.rotation.x = -(hit.hard ? 1.43 : 0.43) * fall;
  actor.rig.leftArmPivot.rotation.z = -fall;
  actor.rig.rightArmPivot.rotation.z = fall;
  actor.rig.leftLegPivot.rotation.x = -0.65 * fall;
  actor.rig.rightLegPivot.rotation.x = 0.3 * fall;
  actor.animController?.update(dt, { speed: 0, onGround: true });
  if (t === 1) {
    actor.impact = null;
    actor.mesh.rotation.order = 'XYZ';
    if (actor.fleeTimer) actor.yaw += Math.PI;
  }
}
