import * as THREE from 'three';

export const VEHICLE_SPECS = {
  sports: {
    name: 'COMET GT',
    category: 'sports',
    color: 0xef4444,
    accel: 34,
    maxSpeed: 48,
    turnRate: 2.6,
    length: 4.3,
    width: 2.0,
    radius: 1.75,
    mass: 1.0,
    height: 1.6,
  },
  supercar: {
    name: 'INFERNUS X',
    category: 'supercar',
    color: 0xec4899,
    accel: 42,
    maxSpeed: 60,
    turnRate: 2.8,
    length: 4.5,
    width: 2.1,
    radius: 1.8,
    mass: 0.95,
    height: 1.5,
  },
  muscle: {
    name: 'SABRE TURBO',
    category: 'muscle',
    color: 0xf97316,
    accel: 31,
    maxSpeed: 45,
    turnRate: 2.3,
    length: 4.6,
    width: 2.08,
    radius: 1.8,
    mass: 1.25,
    height: 1.65,
  },
  sedan: {
    name: 'ADMIRAL',
    category: 'sedan',
    color: 0x3b82f6,
    accel: 22,
    maxSpeed: 34,
    turnRate: 2.2,
    length: 4.4,
    width: 1.95,
    radius: 1.75,
    mass: 1.1,
    height: 1.65,
  },
  taxi: {
    name: 'VICE CAB',
    category: 'taxi',
    color: 0xfacc15,
    accel: 23,
    maxSpeed: 35,
    turnRate: 2.3,
    length: 4.4,
    width: 1.95,
    radius: 1.75,
    mass: 1.1,
    height: 1.75,
  },
  motorcycle: {
    name: 'PCJ-600',
    category: 'motorcycle',
    color: 0x10b981,
    accel: 38,
    maxSpeed: 52,
    turnRate: 3.3,
    length: 2.3,
    width: 0.85,
    radius: 1.0,
    mass: 0.45,
    height: 1.25,
  },
  truck: {
    name: 'MULE CARGO',
    category: 'truck',
    color: 0xe2e8f0,
    accel: 14,
    maxSpeed: 26,
    turnRate: 1.55,
    length: 6.4,
    width: 2.45,
    radius: 2.35,
    mass: 3.2,
    height: 2.9,
  },
  tank: {
    name: 'RHINO TANK',
    category: 'tank',
    color: 0x4d5d42,
    accel: 13,
    maxSpeed: 22,
    turnRate: 1.45,
    length: 6.0,
    width: 3.1,
    radius: 2.6,
    mass: 8.5,
    height: 2.6,
    isTank: true,
  },
  police: {
    name: 'VCPD CRUISER',
    category: 'police',
    color: 0x111827,
    accel: 34,
    maxSpeed: 47,
    turnRate: 2.65,
    length: 4.5,
    width: 2.0,
    radius: 1.8,
    mass: 1.2,
    height: 1.7,
    isPolice: true,
  },
  helicopter: {
    name: 'SPARROW CHOPPER',
    category: 'helicopter',
    color: 0x0ea5e9,
    accel: 26,
    maxSpeed: 46,
    turnRate: 2.1,
    length: 5.4,
    width: 2.1,
    radius: 2.2,
    mass: 1.8,
    height: 2.7,
    isAir: true,
  },
  airplane: {
    name: 'SHAMAL JET',
    category: 'airplane',
    color: 0xf8fafc,
    accel: 30,
    maxSpeed: 82,
    turnRate: 1.75,
    length: 7.4,
    width: 7.6,
    radius: 2.6,
    mass: 2.4,
    height: 2.5,
    isAir: true,
    isPlane: true,
  },
  propplane: {
    name: 'CESSNA TROPICAL',
    category: 'propeller',
    color: 0xfef08a,
    accel: 22,
    maxSpeed: 54,
    turnRate: 2.1,
    length: 5.8,
    width: 7.2,
    radius: 2.2,
    mass: 1.4,
    height: 2.2,
    isAir: true,
    isPlane: true,
    isProp: true,
  },
  boat: {
    name: 'LANCHA RÁPIDA',
    category: 'boat',
    color: 0x06b6d4,
    accel: 26,
    maxSpeed: 42,
    turnRate: 2.4,
    length: 5.2,
    width: 2.2,
    radius: 2.0,
    mass: 1.5,
    height: 1.4,
    isWater: true,
  },
  ship: {
    name: 'BARCO PESQUERO',
    category: 'ship',
    color: 0xb91c1c,
    accel: 12,
    maxSpeed: 24,
    turnRate: 1.15,
    length: 11.5,
    width: 4.2,
    radius: 3.6,
    mass: 10.0,
    height: 4.2,
    isWater: true,
    isShip: true,
  },
};

export class Vehicle {
  constructor(scene, type, x, z, yaw = 0, customColor = null) {
    this.scene = scene;
    this.type = type;
    this.spec = VEHICLE_SPECS[type] || VEHICLE_SPECS.sedan;
    this.customColor = customColor;
    this.position = new THREE.Vector3(x, 0, z);
    this.yaw = yaw;
    this.turretYaw = 0;
    this.speed = 0;
    this.prevSpeed = 0;
    this.slide = 0;
    this.impactPitch = 0;
    this.impactRoll = 0;
    this.bodyRadius = Math.hypot(this.spec.length, this.spec.width) / 2;
    this.verticalSpeed = 0;
    this.pitch = 0;
    this.lean = 0;
    this.driver = null; // 'player' | 'ai' | 'police' | 'nemesis' | null
    this.isPolice = Boolean(this.spec.isPolice);
    this.isAir = Boolean(this.spec.isAir);
    this.isPlane = Boolean(this.spec.isPlane);
    this.isProp = Boolean(this.spec.isProp);
    this.isWater = Boolean(this.spec.isWater);
    this.isShip = Boolean(this.spec.isShip);
    this.isTank = Boolean(this.spec.isTank);
    this.mass = this.spec.mass || 1.0;
    this.radius = this.spec.radius;
    this.height = this.spec.height || 1.7;
    this.sirenPhase = 0;
    this.hp = this.isTank ? 600 : this.type === 'truck' ? 240 : 120;
    this.cannonCooldown = 0;

    this.maxHp = this.hp;
    this.damageStage = 'normal';
    this.damageAge = 0;
    this.disabled = false;
    this.damageResources = new Set();
    this.plume = [];
    this.mesh = this._createMesh();
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;
    this.scene.add(this.mesh);
  }

  attachGlbModel(model) {
    if (!model || this.damageStage !== 'normal' || !this.mesh.parent) return;
    for (const child of this.mesh.children) {
      child.visible = false;
    }
    this.mesh.add(model);
  }

  _createMesh() {
    if (this.type === 'motorcycle') return this._createMotorcycleMesh();
    if (this.type === 'truck') return this._createTruckMesh();
    if (this.type === 'tank') return this._createTankMesh();
    if (this.type === 'helicopter') return this._createHelicopterMesh();
    if (this.type === 'airplane') return this._createAirplaneMesh();
    if (this.type === 'propplane') return this._createPropPlaneMesh();
    if (this.type === 'boat') return this._createBoatMesh();
    if (this.type === 'ship') return this._createShipMesh();
    return this._createCarMesh();
  }

  _createCarMesh() {
    const group = new THREE.Group();
    const color = this.customColor ?? this.spec.color;
    const { length, width } = this.spec;

    const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.25, metalness: 0.6 });
    const cabinMat = new THREE.MeshStandardMaterial({
      color: this.isPolice ? 0xf8fafc : color,
      roughness: 0.3,
      metalness: 0.45,
    });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });

    const chassisHeight = this.type === 'supercar' ? 0.58 : 0.72;
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(width, chassisHeight, length), bodyMat);
    chassis.position.y = 0.56;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    group.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(width * 0.84, 0.54, length * 0.5), cabinMat);
    cabin.position.set(0, 1.15, -0.15);
    cabin.castShadow = true;
    group.add(cabin);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, 0.4, length * 0.45), glassMat);
    glass.position.set(0, 1.15, -0.14);
    group.add(glass);

    if (this.type === 'sports' || this.type === 'supercar') {
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, 0.1, 0.38), bodyMat);
      spoiler.position.set(0, 1.08, -length * 0.46);
      group.add(spoiler);
    }

    if (this.type === 'muscle') {
      const scoop = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.2, 0.8),
        new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.8, roughness: 0.2 })
      );
      scoop.position.set(0, 1.0, length * 0.22);
      group.add(scoop);
    }

    this.headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 0.4,
    });
    const hlGeo = new THREE.BoxGeometry(0.36, 0.18, 0.1);
    const hlL = new THREE.Mesh(hlGeo, this.headlightMat);
    hlL.position.set(-width * 0.32, 0.62, length / 2 + 0.02);
    const hlR = new THREE.Mesh(hlGeo, this.headlightMat);
    hlR.position.set(width * 0.32, 0.62, length / 2 + 0.02);
    group.add(hlL, hlR);

    const tailMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.8,
    });
    const tlL = new THREE.Mesh(hlGeo, tailMat);
    tlL.position.set(-width * 0.32, 0.62, -length / 2 - 0.02);
    const tlR = new THREE.Mesh(hlGeo, tailMat);
    tlR.position.set(width * 0.32, 0.62, -length / 2 - 0.02);
    group.add(tlL, tlR);

    if (this.type === 'taxi') {
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.2, 0.3),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.8 })
      );
      sign.position.set(0, 1.52, -0.1);
      group.add(sign);
    }

    if (this.isPolice) {
      this.redBarMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.2 });
      this.blueBarMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x3b82f6, emissiveIntensity: 0.2 });
      const redBar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.32), this.redBarMat);
      redBar.position.set(-0.3, 1.52, -0.1);
      const blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.32), this.blueBarMat);
      blueBar.position.set(0.3, 1.52, -0.1);
      group.add(redBar, blueBar);
    }

    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelPositions = [
      [-width * 0.48, 0.36, length * 0.32],
      [width * 0.48, 0.36, length * 0.32],
      [-width * 0.48, 0.36, -length * 0.32],
      [width * 0.48, 0.36, -length * 0.32],
    ];
    this.wheels = wheelPositions.map(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, wy, wz);
      group.add(w);
      return w;
    });

    return group;
  }

  _createMotorcycleMesh() {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: this.customColor ?? this.spec.color,
      roughness: 0.25,
      metalness: 0.65,
    });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 1.55), bodyMat);
    frame.position.set(0, 0.65, 0);
    frame.castShadow = true;
    group.add(frame);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.1, 0.12), wheelMat);
    handle.position.set(0, 1.02, 0.58);
    group.add(handle);

    this.headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 0.6,
    });
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), this.headlightMat);
    hl.position.set(0, 0.85, 0.82);
    group.add(hl);

    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.2, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const frontW = new THREE.Mesh(wheelGeo, wheelMat);
    frontW.position.set(0, 0.36, 0.78);
    const rearW = new THREE.Mesh(wheelGeo, wheelMat);
    rearW.position.set(0, 0.36, -0.78);
    group.add(frontW, rearW);
    this.wheels = [frontW, rearW];

    return group;
  }

  _createTruckMesh() {
    const group = new THREE.Group();
    const cabMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    const boxMat = new THREE.MeshStandardMaterial({ color: this.customColor ?? 0xe2e8f0, roughness: 0.7 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.9, 1.9), cabMat);
    cab.position.set(0, 1.35, 2.0);
    cab.castShadow = true;
    group.add(cab);

    const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.4, 4.2), boxMat);
    cargo.position.set(0, 1.65, -1.05);
    cargo.castShadow = true;
    group.add(cargo);

    this.headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 0.4,
    });
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.1), this.headlightMat);
    hlL.position.set(-0.75, 0.75, 2.98);
    const hlR = hlL.clone();
    hlR.position.x = 0.75;
    group.add(hlL, hlR);

    const wheelGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.35, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const positions = [
      [-1.18, 0.45, 2.1],
      [1.18, 0.45, 2.1],
      [-1.18, 0.45, -1.8],
      [1.18, 0.45, -1.8],
    ];
    this.wheels = positions.map(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, wy, wz);
      group.add(w);
      return w;
    });

    return group;
  }

  _createTankMesh() {
    const group = new THREE.Group();
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x4d5d42, roughness: 0.75, metalness: 0.3 });
    const treadMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.95 });

    // Armored hull
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.05, 5.4), armorMat);
    hull.position.set(0, 0.85, 0);
    hull.castShadow = true;
    hull.receiveShadow = true;
    group.add(hull);

    // Dual treads
    for (const sx of [-1.28, 1.28]) {
      const tread = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 5.7), treadMat);
      tread.position.set(sx, 0.44, 0);
      tread.castShadow = true;
      group.add(tread);
    }

    // Rotating turret + main cannon
    this.turretGroup = new THREE.Group();
    this.turretGroup.position.set(0, 1.65, -0.2);

    const turret = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.75, 2.4), armorMat);
    turret.castShadow = true;
    this.turretGroup.add(turret);

    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.17, 3.6, 10),
      new THREE.MeshStandardMaterial({ color: 0x364130, metalness: 0.5, roughness: 0.4 })
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.08, 2.4);
    barrel.castShadow = true;
    this.turretGroup.add(barrel);

    group.add(this.turretGroup);

    this.headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 0.5,
    });
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.1), this.headlightMat);
    hl.position.set(0, 1.05, 2.72);
    group.add(hl);
    this.wheels = [];
    return group;
  }

  _createHelicopterMesh() {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: this.customColor ?? this.spec.color,
      roughness: 0.3,
      metalness: 0.55,
    });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 });
    const skidMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 });

    const pod = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 12), bodyMat);
    pod.scale.set(0.95, 0.9, 1.55);
    pod.position.set(0, 1.35, 0.3);
    pod.castShadow = true;
    group.add(pod);

    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), glassMat);
    canopy.position.set(0, 1.5, 0.85);
    group.add(canopy);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 3.2), bodyMat);
    tail.position.set(0, 1.45, -2.1);
    tail.castShadow = true;
    group.add(tail);

    for (const sx of [-0.95, 0.95]) {
      const skid = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 3.0), skidMat);
      skid.position.set(sx, 0.12, 0.2);
      group.add(skid);
    }

    this.mainRotor = new THREE.Group();
    this.mainRotor.position.set(0, 2.55, 0.2);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.05, 0.22), bladeMat);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 6.8), bladeMat);
    this.mainRotor.add(b1, b2);
    group.add(this.mainRotor);

    this.tailRotor = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.1, 0.14), bladeMat);
    this.tailRotor.position.set(0.22, 1.55, -3.55);
    group.add(this.tailRotor);

    this.headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 0.7,
    });
    this.wheels = [];
    return group;
  }

  _createAirplaneMesh() {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.5 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, metalness: 0.4 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });

    // Fuselage
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.46, 6.4, 12), bodyMat);
    fuse.rotation.x = Math.PI / 2;
    fuse.position.set(0, 1.1, 0);
    fuse.castShadow = true;
    group.add(fuse);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.4, 12), accentMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 1.1, 3.85);
    group.add(nose);

    // Cockpit canopy
    const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.56, 10, 8), glassMat);
    cockpit.scale.set(0.85, 0.75, 1.7);
    cockpit.position.set(0, 1.52, 1.7);
    group.add(cockpit);

    // Main swept wings
    const wing = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.12, 1.65), bodyMat);
    wing.position.set(0, 1.0, 0.2);
    wing.castShadow = true;
    group.add(wing);

    // Wingtip accents
    for (const sx of [-3.8, 3.8]) {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 1.4), accentMat);
      tip.position.set(sx, 1.12, 0.2);
      group.add(tip);
    }

    // Twin engine pods under wings
    for (const sx of [-1.7, 1.7]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 1.4, 8), accentMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(sx, 0.76, 0.3);
      group.add(pod);
    }

    // Tail fin + horizontal stabilizer
    const vTail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.5, 1.2), accentMat);
    vTail.position.set(0, 1.9, -2.75);
    const hTail = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 0.85), bodyMat);
    hTail.position.set(0, 1.25, -2.8);
    group.add(vTail, hTail);

    // Landing gear wheels
    const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    const gearPos = [[0, 0.24, 2.2], [-1.1, 0.24, -0.4], [1.1, 0.24, -0.4]];
    this.wheels = gearPos.map(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, wy, wz);
      group.add(w);
      return w;
    });

    this.headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 0.8,
    });
    return group;
  }

  _createPropPlaneMesh() {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.35 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.4 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 });

    const fuse = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 5.2), bodyMat);
    fuse.position.set(0, 1.05, 0);
    fuse.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.75, 1.8), glassMat);
    cabin.position.set(0, 1.55, 0.5);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.14, 1.5), trimMat);
    wing.position.set(0, 1.95, 0.4);
    wing.castShadow = true;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.2, 0.9), trimMat);
    tail.position.set(0, 1.7, -2.2);
    group.add(fuse, cabin, wing, tail);

    // Spinning nose propeller
    this.noseProp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.08), new THREE.MeshStandardMaterial({ color: 0x18181b }));
    this.noseProp.position.set(0, 1.05, 2.75);
    group.add(this.noseProp);

    this.wheels = [];
    return group;
  }

  _createBoatMesh() {
    const group = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.25, metalness: 0.35 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.75, 5.0), hullMat);
    hull.position.set(0, 0.38, 0);
    hull.castShadow = true;
    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.6, 4), hullMat);
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.position.set(0, 0.42, 3.0);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.3, 3.6), deckMat);
    deck.position.set(0, 0.75, -0.3);
    const screen = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 0.12), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8 }));
    screen.position.set(0, 1.1, 0.8);
    screen.rotation.x = -0.35;
    group.add(hull, bow, deck, screen);
    this.wheels = [];
    return group;
  }

  _createShipMesh() {
    const group = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55 });
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.8, 11.2), hullMat);
    hull.position.set(0, 0.9, 0);
    hull.castShadow = true;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.35, 10.4), new THREE.MeshStandardMaterial({ color: 0x78350f }));
    deck.position.set(0, 1.85, 0);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 3.0), cabinMat);
    bridge.position.set(0, 3.0, -2.5);
    bridge.castShadow = true;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 3.8, 8), cabinMat);
    mast.position.set(0, 4.4, 1.5);
    group.add(hull, deck, bridge, mast);
    this.wheels = [];
    return group;
  }

  updatePlayerControl(dt, input, world, cameraYaw) {
    if (this.cannonCooldown > 0) this.cannonCooldown -= dt;

    if (this.isPlane) {
      this._updateAirplaneControl(dt, input, world);
      return;
    }
    if (this.isAir) {
      this._updateHelicopterControl(dt, input, world);
      return;
    }

    const throttle =
      (input.keys['KeyW'] || input.keys['ArrowUp'] ? 1 : 0) -
      (input.keys['KeyS'] || input.keys['ArrowDown'] ? 1 : 0);
    const steer =
      (input.keys['KeyA'] || input.keys['ArrowLeft'] ? 1 : 0) -
      (input.keys['KeyD'] || input.keys['ArrowRight'] ? 1 : 0);
    const handbrake = Boolean(input.keys['Space']);

    this.prevSpeed = this.speed;
    if (throttle > 0) {
      this.speed += this.spec.accel * dt;
    } else if (throttle < 0) {
      if (this.speed > 1) {
        this.speed -= this.spec.accel * 1.8 * dt;
      } else {
        this.speed -= this.spec.accel * 0.65 * dt;
      }
    } else {
      this.speed *= Math.max(0, 1 - dt * 1.9);
    }

    if (handbrake) {
      this.speed *= Math.max(0, 1 - dt * 3.8);
    }

    this.speed = THREE.MathUtils.clamp(this.speed, -this.spec.maxSpeed * 0.35, this.spec.maxSpeed);

    const speedFactor = this.isTank ? 1.0 : Math.min(1, Math.abs(this.speed) / 8);
    const dirSign = this.speed >= -0.2 ? 1 : -1;
    const driftBoost = handbrake ? 1.38 : 1.0;
    this.yaw += steer * this.spec.turnRate * speedFactor * dirSign * driftBoost * dt;

    // Tank turret tracks camera aim
    if (this.isTank && this.turretGroup && cameraYaw !== undefined) {
      const targetLocal = (cameraYaw + Math.PI) - this.yaw;
      let diff = targetLocal - this.turretYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.turretYaw += diff * Math.min(1, dt * 6);
      this.turretGroup.rotation.y = this.turretYaw;
    }

    // Suspension pitch & roll
    const accelDelta = (this.speed - this.prevSpeed) / Math.max(dt, 0.001);
    const targetPitch = THREE.MathUtils.clamp(-accelDelta * 0.0022, -0.07, 0.07);
    this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * 10);

    const targetLean = this.type === 'motorcycle' ? -steer * speedFactor * 0.38 : -steer * speedFactor * 0.055;
    this.lean += (targetLean - this.lean) * Math.min(1, dt * 10);

    this._integrateMovement(dt, world);
  }

  _updateHelicopterControl(dt, input, world) {
    const forward =
      (input.keys['KeyW'] || input.keys['ArrowUp'] ? 1 : 0) -
      (input.keys['KeyS'] || input.keys['ArrowDown'] ? 1 : 0);
    const yawInput =
      (input.keys['KeyA'] || input.keys['ArrowLeft'] ? 1 : 0) -
      (input.keys['KeyD'] || input.keys['ArrowRight'] ? 1 : 0);
    const ascend = input.keys['Space'] ? 1 : 0;
    const descend = input.keys['KeyC'] || input.keys['ControlLeft'] ? 1 : 0;

    if (ascend) this.verticalSpeed += 18 * dt;
    else if (descend) this.verticalSpeed -= 18 * dt;
    else this.verticalSpeed *= Math.max(0, 1 - dt * 4);

    this.verticalSpeed = THREE.MathUtils.clamp(this.verticalSpeed, -14, 16);
    this.position.y = THREE.MathUtils.clamp(this.position.y + this.verticalSpeed * dt, 0, 95);

    if (forward !== 0) {
      this.speed += forward * this.spec.accel * dt;
    } else {
      this.speed *= Math.max(0, 1 - dt * 1.4);
    }
    this.speed = THREE.MathUtils.clamp(this.speed, -16, this.spec.maxSpeed);

    this.yaw += yawInput * this.spec.turnRate * dt;
    this.pitch = THREE.MathUtils.lerp(this.pitch, (this.speed / this.spec.maxSpeed) * 0.24, dt * 6);
    this.lean = THREE.MathUtils.lerp(this.lean, -yawInput * 0.22, dt * 6);

    this._integrateMovement(dt, world);
  }

  _updateAirplaneControl(dt, input, world) {
    const throttle =
      (input.keys['KeyW'] || input.keys['ArrowUp'] ? 1 : 0) -
      (input.keys['KeyS'] || input.keys['ArrowDown'] ? 1 : 0);
    const steer =
      (input.keys['KeyA'] || input.keys['ArrowLeft'] ? 1 : 0) -
      (input.keys['KeyD'] || input.keys['ArrowRight'] ? 1 : 0);
    const pitchUp = input.keys['Space'] ? 1 : 0;
    const pitchDown = input.keys['KeyC'] || input.keys['ControlLeft'] ? 1 : 0;

    if (throttle > 0) this.speed += this.spec.accel * dt;
    else if (throttle < 0) this.speed -= this.spec.accel * 0.9 * dt;
    else this.speed *= Math.max(0, 1 - dt * 0.35); // Low air drag

    this.speed = THREE.MathUtils.clamp(this.speed, -8, this.spec.maxSpeed);

    // Aerodynamic lift: requires speed > 22 to climb smoothly, stalls below 16
    const liftRatio = THREE.MathUtils.clamp((this.speed - 16) / 22, 0, 1.3);
    const targetVert = (pitchUp - pitchDown) * 20 * liftRatio - (this.position.y > 0.2 && this.speed < 18 ? 10 : 0);
    this.verticalSpeed += (targetVert - this.verticalSpeed) * Math.min(1, dt * 4);
    this.position.y = THREE.MathUtils.clamp(this.position.y + this.verticalSpeed * dt, 0, 125);

    const turnScale = this.position.y > 0.5 ? 1.0 : Math.min(1, Math.abs(this.speed) / 10);
    this.yaw += steer * this.spec.turnRate * turnScale * dt;

    const targetPitch = this.position.y > 0.3 ? THREE.MathUtils.clamp(-this.verticalSpeed * 0.025, -0.45, 0.45) : 0;
    this.pitch += (targetPitch - this.pitch) * Math.min(1, dt * 6);
    const targetLean = this.position.y > 0.4 ? -steer * 0.48 : 0;
    this.lean += (targetLean - this.lean) * Math.min(1, dt * 6);

    this._integrateMovement(dt, world);
  }

  velocityAlong(n) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    return this.speed * (s * n.x + c * n.z) + this.slide * (c * n.x - s * n.z);
  }

  applyImpulse(n, deltaSpeed) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    const along = deltaSpeed * (s * n.x + c * n.z);
    const across = deltaSpeed * (c * n.x - s * n.z);
    this.speed += along;
    this.slide += across;
    if (!this.isAir && Math.abs(deltaSpeed) > 1) {
      this.impactPitch = THREE.MathUtils.clamp(this.impactPitch - along * 0.006, -0.1, 0.1);
      this.impactRoll = THREE.MathUtils.clamp(this.impactRoll + across * 0.009, -0.14, 0.14);
    }
  }

  _integrateMovement(dt, world) {
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const dist = Math.hypot(this.speed, this.slide) * dt;
    const steps = Math.max(1, Math.ceil(dist / Math.max(0.4, this.radius * 0.45)));
    for (let s = 0; s < steps; s++) {
      const x = this.position.x += (sin * this.speed + cos * this.slide) * dt / steps;
      const z = this.position.z += (cos * this.speed - sin * this.slide) * dt / steps;
      if (world.resolveCollisions(this.position, this.radius, this.height)) {
        const normal = new THREE.Vector3(this.position.x - x, 0, this.position.z - z).normalize();
        const approach = this.velocityAlong(normal);
        if (approach < 0) this.applyImpulse(normal, -approach * (approach < -4 ? 1.22 : 1));
      }
    }
    this.slide *= Math.exp(-dt * 3.1);

    // 3D gravity & rooftop landing support
    const supportY = world.getSupportHeight(this.position.x, this.position.z, this.position.y, this.radius * 0.6);
    if (!this.isAir) {
      this.verticalSpeed -= 24 * dt;
      this.position.y += this.verticalSpeed * dt;
      if (this.position.y <= supportY) {
        this.position.y = supportY;
        this.verticalSpeed = 0;
      }
    } else if (this.position.y <= supportY && this.verticalSpeed <= 0) {
      this.position.y = supportY;
      this.verticalSpeed = 0;
    }


    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.yaw;
    this.mesh.rotation.x = this.pitch + this.impactPitch;
    this.mesh.rotation.z = this.lean + this.impactRoll;
    this.impactPitch *= Math.exp(-dt * 9);
    this.impactRoll *= Math.exp(-dt * 9);

    for (const w of this.wheels) {
      w.rotation.x += this.speed * dt * 1.8;
    }

    if (this.mainRotor) {
      const rotorSpeed = (this.driver ? 28 : 4) * dt;
      this.mainRotor.rotation.y += rotorSpeed;
      this.tailRotor.rotation.x += rotorSpeed * 1.5;
    }

    if (this.noseProp) {
      this.noseProp.rotation.z += (this.driver ? 34 : 3) * dt;
    }

    // Water bobbing for boats & ships
    if (this.isWater) {
      const bob = Math.sin(performance.now() * 0.004 + this.position.x) * (this.isShip ? 0.08 : 0.14);
      this.mesh.position.y = bob;
      this.mesh.rotation.x = bob * 0.25;
    }
  }

  setSirenActive(active, dt) {
    if (!this.isPolice) return;
    if (!active) {
      this.redBarMat.emissiveIntensity = 0.2;
      this.blueBarMat.emissiveIntensity = 0.2;
      return;
    }
    this.sirenPhase += dt * 14;
    const flash = Math.sin(this.sirenPhase) > 0;
    this.redBarMat.emissiveIntensity = flash ? 3.2 : 0.15;
    this.blueBarMat.emissiveIntensity = flash ? 0.15 : 3.2;
  }

  setNightMode(nightAmount) {
    if (this.headlightMat) {
      this.headlightMat.emissiveIntensity = 0.4 + nightAmount * 2.2;
    }
  }

  rayDistance(origin, direction, range) {
    const ray = new THREE.Raycaster(origin, direction, 0, range);
    // Broad phase before testing triangles on streamed models.
    if (ray.ray.distanceSqToPoint(this.position) > (this.radius * 2 + this.height) ** 2) return null;
    this.mesh.updateMatrixWorld();
    const hits = [];
    this.mesh.traverseVisible(part => {
      if (part.isMesh && !part.userData.exhaustFX) part.raycast(ray, hits);
    });
    return hits.length ? Math.min(...hits.map(hit => hit.distance)) : null;
  }

  applyDamage(amount) {
    if (this.disabled) return;
    this.hp = Math.max(0, this.hp - amount);
    if (this.damageStage === 'normal' && this.hp < this.maxHp) {
      this.damageStage = 'dented';
      this.damageAge = 0;
      this._crumple(false);
    }
  }

  _crumple(burnt) {
    // Work in vehicle coordinates so imported parts deform together.
    this.mesh.updateMatrixWorld();
    const inverse = this.mesh.matrixWorld.clone().invert();
    const point = new THREE.Vector3();
    this.mesh.traverseVisible(part => {
      if (!part.isMesh || part.userData.exhaustFX) return;
      if (!burnt) {
        part.geometry = part.geometry.clone();
        this.damageResources.add(part.geometry);
      } else {
        part.material = new THREE.MeshStandardMaterial({ color: 0x151414, roughness: 0.98 });
        this.damageResources.add(part.material);
      }
      const local = inverse.clone().multiply(part.matrixWorld);
      const back = local.clone().invert();
      const vertices = part.geometry.attributes.position;
      for (let i = 0; i < vertices.count; i++) {
        point.fromBufferAttribute(vertices, i).applyMatrix4(local);
        const dent = Math.max(0, point.z - 0.6) * (point.x > 0 ? 0.38 : 0.14);
        point.z -= dent;
        point.y -= dent * Math.max(0, point.y) * 0.46;
        if (burnt) {
          point.y *= 0.59 + 0.12 * Math.sin(point.z * 4 + point.x);
          point.x += 0.16 * Math.sin(point.z * 3 + point.y);
        }
        point.applyMatrix4(back);
        vertices.setXYZ(i, point.x, point.y, point.z);
      }
      vertices.needsUpdate = true;
      part.geometry.computeVertexNormals();
      part.geometry.computeBoundingSphere();
      part.geometry.computeBoundingBox();
    });
  }

  _addPlume(flame) {
    const shape = new THREE.IcosahedronGeometry(1, 0);
    this.damageResources.add(shape);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: flame ? (i % 2 ? 0xff5208 : 0xffbf28) : 0x343438,
        transparent: true, depthWrite: false
      });
      this.damageResources.add(mat);
      const puff = new THREE.Mesh(shape, mat);
      puff.userData.exhaustFX = true;
      this.mesh.add(puff);
      this.plume.push({ puff, flame, phase: i / 12 });
    }
  }

  updateDamage(dt) {
    if (this.damageStage === 'normal') return;
    this.damageAge += dt;
    if (this.damageStage === 'dented' && this.hp <= this.maxHp * 0.5 && this.damageAge >= 0.3) {
      this.damageStage = 'smoking';
      this.damageAge = 0;
      this._addPlume(false);
    } else if (this.damageStage === 'smoking' && this.hp <= this.maxHp * 0.15 && this.damageAge >= 0.8) {
      this.damageStage = 'burning';
      this.damageAge = 0;
      this.disabled = true;
      this.speed = this.slide = 0;
      this.driver = null;
      this._addPlume(true);
    } else if (this.damageStage === 'burning' && this.damageAge >= 3) {
      this.damageStage = 'wreck';
      this.damageAge = 0;
      this.hp = 0;
      for (const { puff } of this.plume) puff.removeFromParent();
      this.plume.length = 0;
      this._crumple(true);
      return 'blast';
    } else if (this.damageStage === 'wreck' && this.damageAge >= 20) {
      return 'remove';
    }
    for (const { puff, flame, phase } of this.plume) {
      const t = (this.damageAge * (flame ? 1.75 : 0.52) + phase) % 1;
      const angle = phase * 19 + t * 3;
      const size = flame ? 0.42 * (1 - t) : 0.24 + t * 0.65;
      puff.position.set(Math.sin(angle) * 0.48 + t * 0.32, 0.85 + t * (flame ? 1.8 : 4), 1 + Math.cos(angle) * 0.45);
      puff.scale.set(size, size * (flame ? 2.2 : 1), size);
      puff.material.opacity = (1 - t) * (flame ? 1 : 0.66);
    }
  }

  dispose() {
    for (const resource of this.damageResources) resource.dispose();
    this.damageResources.clear();
    this.scene.remove(this.mesh);
  }
}
