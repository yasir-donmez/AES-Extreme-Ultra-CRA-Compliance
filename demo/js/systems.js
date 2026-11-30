// Grounded Peripheral Systems (ATEX Cyclone, VacuBoost Pumps, Labeled Cabinet, HMI+USB, Light Curtains & Conduits)
window.AES = window.AES || {};

AES.buildSystems = function (scene, machine, state, bindClick, triggerSTO) {
  const tex = AES.tex;

  const matWhite = new THREE.MeshStandardMaterial({ color: 0xe6eaef, roughness: 0.35, metalness: 0.22 });
  const matDark = new THREE.MeshStandardMaterial({ color: 0x1a1f26, roughness: 0.5, metalness: 0.55 });
  const matSteel = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.82 });
  const matCyan = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.4 });

  // =========================================================================
  // 1. GROUNDED ATEX DUST COLLECTOR & CYCLONE UNIT (Replaces floating ceiling pipe!)
  // =========================================================================
  const atexUnit = new THREE.Group();
  atexUnit.position.set(-2.0, 0, -3.45);
  scene.add(atexUnit);

  // Support legs bolted to floor
  [-0.55, 0.55].forEach((lx) => [-0.55, 0.55].forEach((lz) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.15, 0.09), matDark);
    leg.position.set(lx, 0.575, lz); leg.castShadow = true;
    atexUnit.add(leg);
  }));

  // Cylindrical Cyclone Silo + Conical Bottom Dust Hopper + Drum
  const cycloneBody = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.55, 24), matWhite);
  cycloneBody.position.y = 1.95; cycloneBody.castShadow = true;
  atexUnit.add(cycloneBody);

  const cycloneCone = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.22, 0.72, 24), matDark);
  cycloneCone.position.y = 0.85;
  atexUnit.add(cycloneCone);

  const dustDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.5, 18),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 })
  );
  dustDrum.position.y = 0.25;
  atexUnit.add(dustDrum);

  // Top Exhaust Stack
  const exhaustStack = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.75, 18), matSteel);
  exhaustStack.position.y = 3.05;
  atexUnit.add(exhaustStack);

  // Front Turbine Fan Housing & Spinning Impeller (Clearly visible!)
  const fanHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 20), matDark);
  fanHousing.rotation.x = Math.PI / 2;
  fanHousing.position.set(0, 1.95, 0.62);
  atexUnit.add(fanHousing);

  const atexFanBlades = new THREE.Group();
  atexFanBlades.position.set(0, 1.95, 0.74);
  const atexFanMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.8 });
  for (let b = 0; b < 6; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.025), atexFanMat);
    blade.rotation.z = (b * Math.PI) / 3;
    atexFanBlades.add(blade);
  }
  atexUnit.add(atexFanBlades);

  // Dynamic Flexible Tan Hose connecting Gantry Roof Y-Manifold -> ATEX Cyclone Intake!
  const tanHoseMat = new THREE.MeshStandardMaterial({ color: 0xc29b6c, roughness: 0.72 });
  const blackHoseMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.68 });
  let roofHose1 = null;
  let roofHose2 = null;

  function getAtexCurve(gx) {
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(gx, 2.52, -0.42),
      new THREE.Vector3(gx - 0.55, 3.25, -1.35),
      new THREE.Vector3(-1.35, 3.05, -2.35),
      new THREE.Vector3(-2.0, 2.38, -2.85),
    ]);
  }

  function updateAtexHoses() {
    if (roofHose1) { scene.remove(roofHose1); roofHose1.geometry.dispose(); }
    if (roofHose2) { scene.remove(roofHose2); roofHose2.geometry.dispose(); }
    const gx = machine.gantryGroup.position.x;

    const cBlack = new THREE.CatmullRomCurve3([
      new THREE.Vector3(gx, 2.48, 0.42),
      new THREE.Vector3(gx, 2.95, 0.0),
      new THREE.Vector3(gx, 2.52, -0.42),
    ]);
    roofHose1 = new THREE.Mesh(new THREE.TubeGeometry(cBlack, 14, 0.085, 10, false), blackHoseMat);
    scene.add(roofHose1);

    roofHose2 = new THREE.Mesh(new THREE.TubeGeometry(getAtexCurve(gx), 24, 0.1, 10, false), tanHoseMat);
    scene.add(roofHose2);
  }
  updateAtexHoses();

  // =========================================================================
  // 2. TWIN VACUBOOST PUMPS + PHYSICAL MANIFOLD PIPES INTO CNC BED
  // =========================================================================
  const pumpRack = new THREE.Group();
  pumpRack.position.set(0.7, 0, -3.15);
  scene.add(pumpRack);

  const rackFrame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.06, 0.85), matSteel);
  rackFrame.position.y = 0.62; pumpRack.add(rackFrame);
  [-0.75, 0.75].forEach((px) => [-0.34, 0.34].forEach((pz) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.06), matSteel);
    leg.position.set(px, 0.31, pz); pumpRack.add(leg);
  }));

  const pumpGlowMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.7 });
  [-0.44, 0.44].forEach((px) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.58, 16), matSteel);
    m.rotation.z = Math.PI / 2; m.position.set(px, 0.88, 0); pumpRack.add(m);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.09, 16), pumpGlowMat);
    ring.rotation.z = Math.PI / 2; ring.position.set(px, 0.88, 0); pumpRack.add(ring);
  });

  // Two Physical Manifold Vacuum Pipes running directly from Pumps -> CNC Bed
  const vacPipeCurves = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.26, 0.88, -2.85),
      new THREE.Vector3(0.26, 0.55, -2.1),
      new THREE.Vector3(0.26, 0.55, -1.34),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.14, 0.88, -2.85),
      new THREE.Vector3(1.14, 0.55, -2.1),
      new THREE.Vector3(1.14, 0.55, -1.34),
    ]),
  ];
  vacPipeCurves.forEach((curve) => {
    scene.add(new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.065, 10, false),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.5 })
    ));
  });

  // =========================================================================
  // 3. RACK-STYLE LABELED CONTROL CABINET (ANGLED TOWARD FRONT-RIGHT CAMERA!)
  // =========================================================================
  const cabinetGroup = new THREE.Group();
  cabinetGroup.position.set(3.8, 0, -2.25);
  cabinetGroup.rotation.y = 0.48;
  scene.add(cabinetGroup);

  // Outer industrial cabinet enclosure
  const cabBack = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.05, 0.72), matWhite);
  cabBack.position.y = 1.025; cabBack.castShadow = true;
  cabinetGroup.add(cabBack);

  // Dark inner rack cavity
  const cabRecess = new THREE.Mesh(new THREE.BoxGeometry(1.24, 1.84, 0.08), matDark);
  cabRecess.position.set(0, 1.02, 0.34);
  cabinetGroup.add(cabRecess);

  function addRackModule(title, sub, bg, accent, yPos, h, w) {
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex.makeModulePlateTexture(title, sub, bg, accent),
      emissive: 0x000000,
      roughness: 0.35,
    });
    const box = new THREE.Mesh(new THREE.BoxGeometry(w || 1.12, h || 0.32, 0.12), [
      matDark, matDark, matDark, matDark, faceMat, matDark,
    ]);
    box.position.set(0, yPos, 0.38);
    cabinetGroup.add(box);
    return { box, mat: faceMat };
  }

  const modGateway = addRackModule('UZAK ERİŞİM', 'Ağ Bağlantı Modülü', '#0f172a', '#38bdf8', 1.68, 0.3);
  const modVfd = addRackModule('ANA KONTROLÖR', 'Eksen & Motor Sürücü', '#1e293b', '#94a3b8', 1.06, 0.34);
  const modSafetyPlc = addRackModule('EMNİYET PLC', 'Bağımsız Fiziksel Kilit', '#422006', '#facc15', 0.52, 0.32);

  // IEC 62443 Firewall Barrier Plate between Gateway & CNC
  const shieldMat = new THREE.MeshStandardMaterial({
    color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.95, transparent: true, opacity: 0.0,
  });
  const shieldBarrier = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 0.42), shieldMat);
  shieldBarrier.position.set(0, 1.38, 0.35);
  cabinetGroup.add(shieldBarrier);

  const cabShieldDome = new THREE.Mesh(
    new THREE.BoxGeometry(1.56, 2.18, 0.96),
    new THREE.MeshBasicMaterial({ color: 0x10b981, wireframe: true, transparent: true, opacity: 0.55 })
  );
  cabShieldDome.position.set(0, 1.05, 0); cabShieldDome.visible = false;
  cabinetGroup.add(cabShieldDome);

  const safetyCage = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(1.22, 0.42, 0.24)),
    new THREE.LineBasicMaterial({ color: 0x10b981 })
  );
  safetyCage.position.copy(modSafetyPlc.box.position);
  cabinetGroup.add(safetyCage);

  // =========================================================================
  // 4. 21" HMI CONSOLE + PLUGGED USB STICK + LIGHT CURTAINS
  // =========================================================================
  const hmiGroup = new THREE.Group();
  hmiGroup.position.set(3.85, 0, 2.05);
  hmiGroup.rotation.y = -0.48;
  scene.add(hmiGroup);

  const hmiPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.38, 0.24), matWhite);
  hmiPedestal.position.y = 0.69; hmiPedestal.castShadow = true;
  hmiGroup.add(hmiPedestal);

  const hmiBezel = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.68, 0.06), matDark);
  hmiBezel.position.set(0, 1.36, 0.12); hmiBezel.rotation.x = -0.22;
  hmiGroup.add(hmiBezel);

  const hmiCanvas = document.createElement('canvas');
  hmiCanvas.width = 512; hmiCanvas.height = 340;
  const hmiCtx = hmiCanvas.getContext('2d');
  const hmiTex = new THREE.CanvasTexture(hmiCanvas);
  const hmiScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.44),
    new THREE.MeshBasicMaterial({ map: hmiTex })
  );
  hmiScreen.position.set(0, 1.43, 0.145); hmiScreen.rotation.x = -0.22;
  hmiGroup.add(hmiScreen);

  const hmiEstopRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.02, 16),
    new THREE.MeshStandardMaterial({ color: 0xfacc15 })
  );
  hmiEstopRing.rotation.x = Math.PI / 2 - 0.22;
  hmiEstopRing.position.set(-0.26, 1.11, 0.22);
  hmiGroup.add(hmiEstopRing);

  const hmiEstopBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.036, 0.04, 16),
    new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x991b1b, emissiveIntensity: 0.45 })
  );
  hmiEstopBtn.rotation.x = Math.PI / 2 - 0.22;
  hmiEstopBtn.position.set(-0.26, 1.11, 0.24);
  hmiGroup.add(hmiEstopBtn);
  bindClick(hmiEstopBtn, () => triggerSTO(!state.stoActive));

  [0x10b981, 0xef4444, 0x3b82f6, 0xef4444].forEach((col, idx) => {
    const b = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.02, 12),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.4 })
    );
    b.rotation.x = Math.PI / 2 - 0.22;
    b.position.set(-0.08 + idx * 0.1, 1.15, 0.21);
    hmiGroup.add(b);
  });

  const usbDriveMat = new THREE.MeshStandardMaterial({ color: 0x111827, emissive: 0x000000, roughness: 0.3 });
  const usbDrive = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.038, 0.14), usbDriveMat);
  usbDrive.position.set(0.32, 1.15, 0.24); usbDrive.rotation.x = -0.22;
  hmiGroup.add(usbDrive);

  const usbShieldDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0x10b981, wireframe: true, transparent: true, opacity: 0.65 })
  );
  usbShieldDome.position.set(0.32, 1.15, 0.24); usbShieldDome.visible = false;
  hmiGroup.add(usbShieldDome);

  function drawHmiScreen() {
    const g = hmiCtx;
    const hacked = state.attackSurface && !state.iecShield;
    g.fillStyle = hacked ? '#3b0909' : '#141923';
    g.fillRect(0, 0, 512, 340);

    g.fillStyle = state.stoActive || hacked ? '#991b1b' : '#0891b2';
    g.fillRect(0, 0, 512, 36);
    g.fillStyle = '#ffffff'; g.font = 'italic bold 18px Segoe UI, sans-serif'; g.fillText('///AES', 12, 25);
    g.font = 'bold 14px Segoe UI, sans-serif'; g.fillText('EXTREME ULTRA', 370, 24);

    g.fillStyle = state.stoActive ? '#ef4444' : '#22c55e';
    g.beginPath(); g.arc(42, 72, 20, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#22c55e'; g.fillRect(18, 175, 52, 40);
    g.fillStyle = '#334155'; g.fillRect(18, 222, 52, 36);

    g.fillStyle = '#090d14'; g.fillRect(105, 50, 175, 195);
    g.strokeStyle = hacked ? '#ef4444' : '#22c55e'; g.lineWidth = 2;
    g.strokeRect(120, 65, 55, 165);
    g.strokeRect(182, 65, 55, 95);
    g.strokeRect(182, 168, 55, 62);
    g.strokeRect(244, 65, 24, 165);

    const px = 120 + (state.pathProgress % 1) * 145;
    const py = 75 + Math.abs(Math.sin(state.pathProgress * Math.PI * 3)) * 145;
    g.fillStyle = '#ef4444'; g.beginPath(); g.arc(px, py, 5, 0, Math.PI * 2); g.fill();

    g.fillStyle = '#1e293b'; g.fillRect(295, 50, 200, 145);
    g.fillStyle = hacked ? '#ef4444' : '#22c55e';
    for (let r = 0; r < 6; r++) g.fillRect(304, 62 + r * 20, hacked ? 80 + ((r * 37) % 100) : 180, 12);

    g.fillStyle = hacked ? '#ef4444' : '#0ea5e9';
    const barW = state.running && !state.stoActive ? 165 : 15;
    g.fillRect(105, 262, barW, 14);
    g.fillRect(105, 286, barW * 0.85, 14);

    if (hacked) {
      g.strokeStyle = '#ef4444'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 330);
    }
    hmiTex.needsUpdate = true;
  }
  drawHmiScreen();

  // Floor Light Curtains + Operator
  const curtainGroup = new THREE.Group();
  scene.add(curtainGroup);
  [-2.9, 3.1].forEach((cx) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.25, 0.09), matWhite);
    post.position.set(cx, 0.625, 2.08); post.castShadow = true; curtainGroup.add(post);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.15, 0.1), matCyan);
    stripe.position.set(cx, 0.625, 2.08); curtainGroup.add(stripe);
  });
  const laserMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.36 });
  for (let h = 0.28; h <= 1.12; h += 0.21) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 5.95, 8), laserMat);
    beam.rotation.z = Math.PI / 2; beam.position.set(0.1, h, 2.08); curtainGroup.add(beam);
  }

  const operatorGroup = new THREE.Group();
  operatorGroup.position.set(0.4, 0, 2.85); operatorGroup.visible = false;
  const opMat = new THREE.MeshStandardMaterial({
    color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.55, transparent: true, opacity: 0.84,
  });
  const opTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.74, 12), opMat);
  opTorso.position.y = 1.05; operatorGroup.add(opTorso);
  const opHead = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), opMat);
  opHead.position.y = 1.58; operatorGroup.add(opHead);
  const opArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.62), opMat);
  opArm.position.set(0, 1.15, -0.32); operatorGroup.add(opArm);
  scene.add(operatorGroup);
  bindClick(curtainGroup, () => triggerSTO(!state.stoActive));

  // =========================================================================
  // 5. ORTHOGONAL FLOOR CABLE TRAYS & SLEEK DATA-CAPSULE CONDUITS
  // =========================================================================
  const trayMat = new THREE.MeshStandardMaterial({ color: 0x161c24, roughness: 0.7, metalness: 0.4 });
  function addCableTray(x, z, w, d) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(w, 0.025, d), trayMat);
    t.position.set(x, 0.0125, z);
    t.receiveShadow = true;
    scene.add(t);
  }
  addCableTray(0.3, -2.0, 9.0, 0.22);   // Rear longitudinal tray
  addCableTray(4.58, 0.1, 0.22, 4.35);  // Right side tray (HMI <-> Cabinet)
  addCableTray(3.85, 2.08, 1.55, 0.16); // Front safety tray (Curtain -> Right tray)

  function createConduit(points, baseHex, radius, pulseCount) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.08);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: baseHex, emissive: baseHex, emissiveIntensity: 0.12, roughness: 0.45,
    });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, radius || 0.02, 8, false), tubeMat);
    scene.add(tube);

    const pulses = [];
    for (let i = 0; i < (pulseCount || 5); i++) {
      const capsule = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.24, 8),
        new THREE.MeshBasicMaterial({ color: baseHex })
      );
      capsule.visible = false;
      scene.add(capsule);
      pulses.push({ mesh: capsule, t: i / (pulseCount || 5) });
    }
    return { curve, tubeMat, pulses };
  }

  // 1) Safety Conduit: Light Curtain -> Tray -> Safety PLC -> CNC Bed STO
  const conduitSafetyIn = createConduit([
    new THREE.Vector3(3.1, 0.06, 2.08),
    new THREE.Vector3(4.52, 0.04, 2.08),
    new THREE.Vector3(4.52, 0.04, -1.94),
    new THREE.Vector3(3.7, 0.52, -1.94),
  ], 0x10b981, 0.022, 5);

  const conduitSafetyOut = createConduit([
    new THREE.Vector3(3.7, 0.52, -1.94),
    new THREE.Vector3(3.7, 0.04, -1.78),
    new THREE.Vector3(0.8, 0.04, -1.78),
    new THREE.Vector3(0.8, 0.04, -1.34),
  ], 0x10b981, 0.026, 4);

  // 2) USB Cable: HMI USB Port -> Right Tray -> Cabinet OSAI CNC
  const conduitUsb = createConduit([
    new THREE.Vector3(4.0, 1.1, 2.2),
    new THREE.Vector3(4.0, 0.04, 2.2),
    new THREE.Vector3(4.62, 0.04, 2.2),
    new THREE.Vector3(4.62, 0.04, -1.94),
    new THREE.Vector3(3.7, 1.06, -1.94),
  ], 0x3b82f6, 0.018, 5);

  // 3) Label X Data Cable: Infeed Label X -> Rear Tray -> Cabinet Uzak Gateway
  const conduitLabelX = createConduit([
    new THREE.Vector3(-4.0, 2.1, -1.18),
    new THREE.Vector3(-4.0, 0.04, -1.94),
    new THREE.Vector3(3.45, 0.04, -1.94),
    new THREE.Vector3(3.7, 1.68, -1.94),
  ], 0x38bdf8, 0.018, 5);

  // 4) Remote Cloud -> Cabinet Uzak Gateway -> OSAI CNC
  const conduitRemote = createConduit([
    new THREE.Vector3(5.35, 2.85, -2.25),
    new THREE.Vector3(3.7, 1.68, -1.94),
    new THREE.Vector3(3.7, 1.06, -1.94),
  ], 0x64748b, 0.02, 4);

  // 5) CNC/VFD Control Cable -> Rear Tray -> ATEX Cyclone Fan
  const conduitCncToAtex = createConduit([
    new THREE.Vector3(3.7, 1.06, -1.94),
    new THREE.Vector3(3.45, 0.04, -2.06),
    new THREE.Vector3(-2.0, 0.04, -2.06),
    new THREE.Vector3(-2.0, 1.95, -2.75),
  ], 0x64748b, 0.02, 5);

  // =========================================================================
  // 6. CONTEXT-AWARE PLAIN-LANGUAGE 3D LABELS (Focused items only!)
  // =========================================================================
  const labelsGroup = new THREE.Group();
  scene.add(labelsGroup);

  function makePin(x, y, z, text, borderColor, scaleW) {
    const sp = tex.makeLabelSprite(text, 'rgba(10, 16, 28, 0.92)', borderColor, scaleW || 1.75);
    sp.position.set(x, y, z);
    labelsGroup.add(sp);
    return sp;
  }

  const labelsByKey = {
    besleme:         makePin(-4.35, 1.65, 0.8,  'OTOMATİK BESLEME TABLASI', '#38bdf8', 2.05),
    etiket:          makePin(-4.0,  2.72, -1.0, 'BARKOD ETİKETLEME ÜNİTESİ', '#38bdf8', 2.15),
    kesici:          makePin(-0.6,  2.92, 0.2,  'KESİCİ KAFA & DELİK ÜNİTESİ', '#22d3ee', 2.2),
    sarjor:          makePin(-0.8,  2.25, -1.25,'OTOMATİK TAKIM DEĞİŞTİRİCİ', '#f59e0b', 2.15),
    vakum_tabla:     makePin(0.0,   1.45, 0.0,  '18 BÖLGELİ VAKUM TABLASI', '#22d3ee', 2.1),
    vakum_pompa:     makePin(0.7,   1.75, -3.15,'ÇİFT VAKUM POMPASI', '#22d3ee', 1.85),
    emis:            makePin(-2.0,  3.7, -3.45, 'TALAŞ EMİŞ & FİLTRE FANI', '#10b981', 2.15),
    cikis:           makePin(4.8,   1.45, 0.6,  'ÇIKIŞ KONVEYÖRÜ', '#94a3b8', 1.75),
    sensor:          makePin(6.8,   1.35, 1.08, 'OPTİK DURDURMA SENSÖRÜ', '#10b981', 2.05),
    isik_perdesi:    makePin(0.1,   1.55, 2.08, 'EMNİYET IŞIK PERDESİ', '#ef4444', 1.9),
    usb:             makePin(3.85,  2.1,  2.05, 'OPERATÖR EKRANI & USB GİRİŞİ', '#ef4444', 2.25),
    uzak_erisim:     makePin(3.8,   2.48, -2.25,'UZAK ERİŞİM & AĞ GİRİŞİ', '#f59e0b', 2.15),
    guvenlik_duvari: makePin(3.8,   2.48, -2.25,'GÜVENLİK DUVARI (KORUMA)', '#10b981', 2.15),
    emniyet_plc:     makePin(3.8,   0.85, -1.65,'BAĞIMSIZ EMNİYET PLC\'Sİ', '#facc15', 2.05),
  };

  function setActiveLabels(keys) {
    const showAll = !keys;
    Object.keys(labelsByKey).forEach((k) => {
      if (showAll) {
        // Default overview set (avoid overlapping duplicates)
        labelsByKey[k].visible = ['etiket', 'kesici', 'emis', 'vakum_pompa', 'uzak_erisim', 'usb', 'cikis'].includes(k);
      } else {
        labelsByKey[k].visible = keys.includes(k);
      }
    });
  }
  setActiveLabels(null);

  return {
    atexUnit,
    atexFanBlades,
    atexFanMat,
    tanHoseMat,
    getAtexCurve,
    updateAtexHoses,
    pumpGlowMat,
    vacPipeCurves,
    cabinetGroup,
    modGateway,
    modVfd,
    modSafetyPlc,
    shieldMat,
    cabShieldDome,
    hmiGroup,
    usbDrive,
    usbDriveMat,
    usbShieldDome,
    drawHmiScreen,
    curtainGroup,
    laserMat,
    operatorGroup,
    conduitSafetyIn,
    conduitSafetyOut,
    conduitUsb,
    conduitLabelX,
    conduitRemote,
    conduitCncToAtex,
    labelsGroup,
    labelsByKey,
    setActiveLabels,
  };
};
