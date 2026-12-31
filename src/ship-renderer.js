import * as THREE from 'three';

export function createShip() {
  const ship = new THREE.Group();
  ship.name = 'MissionShip';
  const exterior = new THREE.Group();
  exterior.name = 'Exterior';
  ship.add(exterior);

  const hull = new THREE.MeshStandardMaterial({ color: 0xd9e1ec, metalness: 0.78, roughness: 0.24 });
  const hullDark = new THREE.MeshStandardMaterial({ color: 0x273242, metalness: 0.72, roughness: 0.32 });
  const accent = new THREE.MeshStandardMaterial({ color: 0xff7a2f, metalness: 0.38, roughness: 0.34, emissive: 0x3d1200 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x72dcff, metalness: 0.12, roughness: 0.08, emissive: 0x07475e, transparent: true, opacity: 0.92 });
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x123a6d, metalness: 0.55, roughness: 0.28, emissive: 0x03182e });
  const radiatorMat = new THREE.MeshStandardMaterial({ color: 0x8f1d1d, metalness: 0.35, roughness: 0.42, emissive: 0x2b0303, side: THREE.DoubleSide });

  const add = (mesh, x = 0, y = 0, z = 0, parent = exterior) => {
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  // Scafo principale segmentato
  const mainHull = add(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.27, 1.85, 28), hull));
  mainHull.rotation.x = Math.PI / 2;
  const nose = add(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.78, 28), accent), 0, 0, 1.28);
  nose.rotation.x = Math.PI / 2;
  const commandDeck = add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 28, 18), hull), 0, 0.1, 0.72);
  commandDeck.scale.set(0.92, 0.72, 1.45);
  const canopy = add(new THREE.Mesh(new THREE.SphereGeometry(0.19, 28, 18), glass), 0, 0.2, 0.82);
  canopy.scale.set(0.78, 0.52, 1.35);

  for (const z of [-0.62, -0.18, 0.28, 0.62]) {
    const ring = add(new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.018, 10, 36), accent), 0, 0, z);
    ring.rotation.x = Math.PI / 2;
  }

  // Anello abitativo rotante
  const habitatRing = new THREE.Group();
  habitatRing.position.z = -0.18;
  exterior.add(habitatRing);
  const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.11, 16, 64), hull);
  habitatRing.add(ringMesh);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const module = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.3), i % 2 ? accent : hullDark);
    module.position.set(Math.cos(angle) * 0.72, Math.sin(angle) * 0.72, 0);
    module.rotation.z = angle;
    habitatRing.add(module);
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.62, 8), hullDark);
    spoke.position.set(Math.cos(angle) * 0.36, Math.sin(angle) * 0.36, 0);
    spoke.rotation.z = angle + Math.PI / 2;
    habitatRing.add(spoke);
  }

  // Pannelli solari e radiatori
  for (const side of [-1, 1]) {
    const boom = add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.15, 10), hullDark), side * 0.72, 0.08, -0.72);
    boom.rotation.z = Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const panel = add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.025, 0.72), panelMat), side * (1.05 + i * 0.64), 0.08, -0.72);
      panel.rotation.y = side * 0.04;
      const frame = add(new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.012, 0.05), hull), panel.position.x, 0.1, -0.72);
      frame.rotation.y = panel.rotation.y;
    }
    const radiator = add(new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.018, 0.5), radiatorMat), side * 0.48, -0.34, -0.55);
    radiator.rotation.z = side * 0.18;
  }

  // Antenna, sensori e luci di navigazione
  const mast = add(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 8), hullDark), 0, 0.48, 0.25);
  const dish = add(new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2.6), hull), 0, 0.82, 0.25);
  dish.rotation.x = Math.PI;
  dish.scale.z = 0.45;
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff3344 });
  const beacon = add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), beaconMat), 0, 0.82, 0.25);
  for (const [x, color] of [[-1.95, 0xff3344], [1.95, 0x33ff88]]) {
    add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color })), x, 0.08, -0.72);
  }
  for (let i = 0; i < 10; i++) {
    const z = -0.55 + i * 0.13;
    for (const side of [-1, 1]) {
      add(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.035, 0.07), new THREE.MeshBasicMaterial({ color: 0xbfefff })), side * 0.245, 0.08, z);
    }
  }

  // Motori e fiamme
  const flames = [];
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.76, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const side of [-1, 1]) {
    const engine = add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.2, 0.52, 20), accent), side * 0.3, -0.03, -1.08);
    engine.rotation.x = Math.PI / 2;
    const flame = add(new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.95, 20), flameMat), side * 0.3, -0.03, -1.72);
    flame.rotation.x = -Math.PI / 2;
    flames.push(flame);
  }
  const engineLight = new THREE.PointLight(0x66ccff, 2.4, 4.2);
  engineLight.position.set(0, 0, -1.45);
  exterior.add(engineLight);

  const cockpit = createCockpit();
  cockpit.visible = false;
  ship.add(cockpit);

  ship.userData = { flames, habitatRing, beacon, exterior, cockpit };
  return ship;
}

function createCockpit() {
  const cockpit = new THREE.Group();
  cockpit.name = 'CockpitInterior';
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.65, roughness: 0.38 });
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.45, roughness: 0.42 });
  const screenMats = [0x0ea5e9, 0x22c55e, 0xf59e0b].map(color =>
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.82 }),
  );

  const add = (mesh, x, y, z, rx = 0, ry = 0, rz = 0) => {
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    cockpit.add(mesh);
    return mesh;
  };

  // Cruscotto principale e console laterali, davanti alla camera di cabina
  add(new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.42, 0.16), panelMat), 0, -0.48, 1.05, -0.28);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.9), panelMat), -0.82, -0.48, 0.58, 0, 0.22);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.9), panelMat), 0.82, -0.48, 0.58, 0, -0.22);

  // Schermi
  add(new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.27), screenMats[0]), -0.43, -0.38, 1.145, -0.28);
  add(new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.3), screenMats[1]), 0.08, -0.36, 1.15, -0.28);
  add(new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.24), screenMats[2]), 0.55, -0.4, 1.14, -0.28);

  // Pulsanti e indicatori
  for (let i = 0; i < 18; i++) {
    const color = [0x38bdf8, 0x4ade80, 0xfbbf24, 0xf87171][i % 4];
    add(
      new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 12), new THREE.MeshBasicMaterial({ color })),
      -0.62 + (i % 9) * 0.14,
      -0.62 + Math.floor(i / 9) * 0.09,
      1.13,
      Math.PI / 2 - 0.28,
    );
  }

  // Montanti del finestrino e arco superiore
  add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.35, 0.09), frameMat), -0.82, 0.18, 1.02, 0, 0, -0.18);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.35, 0.09), frameMat), 0.82, 0.18, 1.02, 0, 0, 0.18);
  add(new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.05, 0.07), frameMat), 0, 0.42, 1.08);
  add(new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.1, 0.1), frameMat), 0, 0.82, 1.0);
  add(new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.08, 0.08), frameMat), 0, -0.72, 1.02);

  // Cloche e leve
  for (const side of [-1, 1]) {
    const stick = add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.42, 12), frameMat), side * 0.48, -0.55, 0.72, -0.35, 0, side * 0.12);
    add(new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), new THREE.MeshStandardMaterial({ color: 0xff7a2f, roughness: 0.35 })), side * 0.51, -0.36, 0.79);
  }

  const cockpitLight = new THREE.PointLight(0x9be7ff, 1.1, 3);
  cockpitLight.position.set(0, 0.45, 0.45);
  cockpit.add(cockpitLight);
  return cockpit;
}

export function createTrajectoryLine(points) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: 0xffb86b,
    transparent: true,
    opacity: 0.82,
  });
  const line = new THREE.Line(geometry, material);
  line.name = 'MissionTrajectory';
  return line;
}
