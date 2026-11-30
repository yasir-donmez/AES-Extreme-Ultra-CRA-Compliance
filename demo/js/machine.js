// Grounded 3-Stage AES Extreme Ultra 2136 Machine (Infeed + Cutaway Gantry + 2136 Outfeed)
window.AES = window.AES || {};

AES.buildMachine = function (scene, state, bindClick) {
  const tex = AES.tex;

  const matWhite = new THREE.MeshStandardMaterial({ color: 0xe6eaef, roughness: 0.35, metalness: 0.22 });
  const matDark = new THREE.MeshStandardMaterial({ color: 0x1a1f26, roughness: 0.5, metalness: 0.55 });
  const matSteel = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.82 });
  const matCyan = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.4 });

  // =========================================================================
  // 1. LEFT SECTION: GROUNDED SCISSOR LIFT + 4-POST LOADER + LABEL X
  // =========================================================================
  const infeedGroup = new THREE.Group();
  infeedGroup.position.set(-4.35, 0, 0);
  scene.add(infeedGroup);

  const liftPlatform = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.1, 2.35), matWhite);
  liftPlatform.position.y = 0.52; liftPlatform.castShadow = true;
  infeedGroup.add(liftPlatform);

  const hazardTrim = new THREE.Mesh(
    new THREE.BoxGeometry(2.87, 0.11, 0.04),
    new THREE.MeshStandardMaterial({ map: tex.makeHazardTexture() })
  );
  hazardTrim.position.set(0, 0.52, 1.18);
  infeedGroup.add(hazardTrim);

  [-0.85, 0.85].forEach((lz) => {
    const a1 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.07, 0.07), matWhite);
    a1.position.set(0, 0.26, lz); a1.rotation.z = 0.22; infeedGroup.add(a1);
    const a2 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.07, 0.07), matWhite);
    a2.position.set(0, 0.26, lz); a2.rotation.z = -0.22; infeedGroup.add(a2);
  });

  const mdfPlainMat = new THREE.MeshStandardMaterial({ color: 0xd4a574, roughness: 0.78 });
  const mdfLabeledMat = new THREE.MeshStandardMaterial({ map: tex.makeLabeledBoardTexture(false), roughness: 0.75 });
  for (let s = 0; s < 8; s++) {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.036, 2.08), s === 7 ? mdfLabeledMat : mdfPlainMat);
    sheet.position.set(0, 0.59 + s * 0.04, 0); sheet.castShadow = true;
    infeedGroup.add(sheet);
  }

  const carriedBoard = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.04, 2.08), mdfLabeledMat);
  carriedBoard.position.set(0, 0.88, 0);
  carriedBoard.visible = false;
  infeedGroup.add(carriedBoard);

  // 4 Grounded Steel Support Columns + Floor Plates + Overhead Rails (No floating bars!)
  [-1.52, 1.52].forEach((px) => {
    [-1.42, 1.42].forEach((pz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.25, 0.14), matWhite);
      col.position.set(px, 1.125, pz);
      col.castShadow = true;
      infeedGroup.add(col);
      const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.26), matDark);
      basePlate.position.set(px, 0.02, pz);
      infeedGroup.add(basePlate);
    });
  });

  // Top X-bridge rails spanning the 4 columns and extending slightly toward CNC bed
  [-1.42, 1.42].forEach((rz) => {
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.16, 0.16), matWhite);
    topRail.position.set(0.45, 2.22, rz);
    topRail.castShadow = true;
    infeedGroup.add(topRail);
  });

  // Traveling Overhead Vacuum Loader Carriage
  const loaderArmGroup = new THREE.Group();
  loaderArmGroup.position.set(-0.6, 2.15, 0);
  infeedGroup.add(loaderArmGroup);

  const armBeam = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 2.98), matWhite);
  armBeam.position.set(0, 0.08, 0);
  armBeam.castShadow = true;
  loaderArmGroup.add(armBeam);

  // Dual Vertical Pneumatic Piston Cylinders connecting armBeam -> cupHeadGroup
  const pistonSleeves = [];
  const pistonRods = [];
  [-0.45, 0.45].forEach((pz) => {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.45, 12), matDark);
    sleeve.position.set(0, -0.15, pz);
    loaderArmGroup.add(sleeve);
    pistonSleeves.push(sleeve);

    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.65, 10), matSteel);
    rod.position.set(0, -0.45, pz);
    loaderArmGroup.add(rod);
    pistonRods.push(rod);
  });

  // Suction Cup Head Frame (6 Blue Vacuum Cups)
  const cupHeadGroup = new THREE.Group();
  cupHeadGroup.position.set(0, -0.78, 0);
  loaderArmGroup.add(cupHeadGroup);
  cupHeadGroup.add(new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.055, 1.45), matDark));
  const cupMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.35 });
  [-0.5, 0.5].forEach((cx) => [-0.5, 0, 0.5].forEach((cz) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.11, 0.12, 12), cupMat);
    cup.position.set(cx, -0.08, cz);
    cupHeadGroup.add(cup);
  }));

  function updateLoaderPistons() {
    const topY = -0.15;
    const botY = cupHeadGroup.position.y;
    const len = Math.max(0.15, topY - botY);
    pistonRods.forEach((r) => {
      r.scale.y = len / 0.65;
      r.position.y = (topY + botY) * 0.5;
    });
  }
  updateLoaderPistons();

  // White Barcode Printer Box mounted solidly on the Loader Beam
  const labelXMat = new THREE.MeshStandardMaterial({
    map: tex.makeModulePlateTexture('BARKOD ÜNİTESİ', 'Otomatik Etiketleme', '#f1f5f9', '#06b6d4'),
    emissive: 0x000000,
    roughness: 0.35,
  });
  const labelXBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.34), [
    labelXMat, labelXMat, matWhite, matWhite, labelXMat, labelXMat,
  ]);
  labelXBox.position.set(0.32, -0.08, -1.18);
  loaderArmGroup.add(labelXBox);

  const stampLaser = new THREE.Mesh(
    new THREE.ConeGeometry(0.12, 0.72, 12),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 })
  );
  stampLaser.position.set(0.32, -0.62, -0.78);
  stampLaser.visible = false;
  loaderArmGroup.add(stampLaser);

  // =========================================================================
  // 2. CENTER SECTION: CNC BED + 18-ZONE VACUBOOST + CUT GROOVES
  // =========================================================================
  const cncGroup = new THREE.Group();
  scene.add(cncGroup);

  const cncBase = new THREE.Mesh(new THREE.BoxGeometry(5.55, 0.62, 2.68), matWhite);
  cncBase.position.set(0, 0.42, 0); cncBase.castShadow = true; cncBase.receiveShadow = true;
  cncGroup.add(cncBase);

  const baseDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(5.54, 0.61),
    new THREE.MeshStandardMaterial({ map: tex.makeBaseAesLogoTexture(), roughness: 0.4 })
  );
  baseDecal.position.set(0, 0.42, 1.345);
  cncGroup.add(baseDecal);

  [-2.5, -0.8, 0.9, 2.5].forEach((fx) => [-1.2, 1.2].forEach((fz) => {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.12, 10), matDark);
    foot.position.set(fx, 0.06, fz); cncGroup.add(foot);
  }));

  const speedTrailMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 0.1 });
  const railPulses = [];
  [-1.38, 1.38].forEach((rz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.07, 0.08), matSteel);
    rail.position.set(0, 0.74, rz); cncGroup.add(rail);
    const trail = new THREE.Mesh(new THREE.BoxGeometry(5.45, 0.015, 0.025), speedTrailMat);
    trail.position.set(0, 0.78, rz); cncGroup.add(trail);
    for (let p = 0; p < 3; p++) {
      const rp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.03, 0.05), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
      rp.visible = false; rp.position.set(-2.2 + p * 1.8, 0.79, rz);
      cncGroup.add(rp); railPulses.push({ mesh: rp, phase: p / 3, z: rz });
    }
  });

  // 18-Zone VacuBoost Matrix
  const vacZones = [];
  const vacRings = [];
  for (let c = 0; c < 6; c++) {
    for (let r = 0; r < 3; r++) {
      const zx = (c - 2.5) * 0.86;
      const zz = (r - 1) * 0.74;
      const zMat = new THREE.MeshStandardMaterial({
        color: 0x161b22, emissive: 0x06b6d4, emissiveIntensity: 0.06, roughness: 0.55,
      });
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.045, 0.7), zMat);
      pad.position.set(zx, 0.76, zz); pad.receiveShadow = true;
      cncGroup.add(pad);
      vacZones.push({ mat: zMat, x: zx, z: zz });

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.14, 0.24, 18),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide, transparent: true, opacity: 0 })
      );
      ring.rotation.x = -Math.PI / 2; ring.position.set(zx, 0.86, zz);
      cncGroup.add(ring);
      vacRings.push({ mesh: ring, x: zx, z: zz, phase: (c + r) * 0.2 });
    }
  }

  const activePanelMat = new THREE.MeshStandardMaterial({
    map: tex.makeLabeledBoardTexture(false), roughness: 0.75, transparent: true, opacity: 1.0,
  });
  const activePanel = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.048, 2.12), activePanelMat);
  activePanel.position.set(0, 0.808, 0); activePanel.castShadow = true; activePanel.receiveShadow = true;
  cncGroup.add(activePanel);

  const sweepBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 2.3), matDark);
  sweepBar.position.set(2.74, 0.76, 0); cncGroup.add(sweepBar);

  // Nesting Cut Grooves
  const cutWaypoints = [
    new THREE.Vector3(-2.0, 0.836, -0.78), new THREE.Vector3(-0.6, 0.836, -0.78),
    new THREE.Vector3(-0.6, 0.836,  0.78), new THREE.Vector3(-2.0, 0.836,  0.78),
    new THREE.Vector3(-2.0, 0.836, -0.78),
    new THREE.Vector3(-0.3, 0.836, -0.80), new THREE.Vector3( 0.9, 0.836, -0.80),
    new THREE.Vector3( 0.9, 0.836,  0.02), new THREE.Vector3(-0.3, 0.836,  0.02),
    new THREE.Vector3(-0.3, 0.836, -0.80),
    new THREE.Vector3( 1.15, 0.836, -0.80), new THREE.Vector3( 2.15, 0.836, -0.80),
    new THREE.Vector3( 2.15, 0.836,  0.80), new THREE.Vector3( 1.15, 0.836,  0.80),
    new THREE.Vector3( 1.15, 0.836, -0.80),
  ];
  const sampledPath = [];
  const totalSteps = 320;
  let totalLen = 0;
  const segLens = [];
  for (let i = 0; i < cutWaypoints.length - 1; i++) {
    const d = cutWaypoints[i].distanceTo(cutWaypoints[i + 1]);
    segLens.push(d); totalLen += d;
  }
  for (let s = 0; s <= totalSteps; s++) {
    const td = (s / totalSteps) * totalLen;
    let acc = 0;
    for (let i = 0; i < segLens.length; i++) {
      if (acc + segLens[i] >= td || i === segLens.length - 1) {
        const lt = segLens[i] > 0 ? (td - acc) / segLens[i] : 0;
        sampledPath.push(new THREE.Vector3().lerpVectors(cutWaypoints[i], cutWaypoints[i + 1], Math.min(1, Math.max(0, lt))));
        break;
      }
      acc += segLens[i];
    }
  }
  const cutGrooveGeo = new THREE.BufferGeometry().setFromPoints(sampledPath);
  cutGrooveGeo.setDrawRange(0, 0);
  cncGroup.add(new THREE.Line(cutGrooveGeo, new THREE.LineBasicMaterial({ color: 0x2b1708 })));

  const cutGlowGeo = new THREE.BufferGeometry().setFromPoints(
    sampledPath.map((p) => new THREE.Vector3(p.x, p.y + 0.004, p.z))
  );
  cutGlowGeo.setDrawRange(0, 0);
  cncGroup.add(new THREE.Line(cutGlowGeo, new THREE.LineBasicMaterial({ color: 0x22d3ee })));

  // =========================================================================
  // 3. RIGHT SECTION: 2136 OUTFEED CONVEYOR
  // =========================================================================
  const outfeedGroup = new THREE.Group();
  outfeedGroup.position.set(4.85, 0, 0);
  scene.add(outfeedGroup);

  const beltTex = tex.makeDustyBeltTexture();
  const outfeedBelt = new THREE.Mesh(
    new THREE.BoxGeometry(4.15, 0.08, 2.24),
    new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.85 })
  );
  outfeedBelt.position.set(0, 0.74, 0); outfeedBelt.receiveShadow = true;
  outfeedGroup.add(outfeedBelt);

  const outfeedBody = new THREE.Mesh(new THREE.BoxGeometry(4.05, 0.42, 2.3), matDark);
  outfeedBody.position.set(0, 0.51, 0); outfeedBody.castShadow = true;
  outfeedGroup.add(outfeedBody);

  const sidePlateMat = new THREE.MeshStandardMaterial({ map: tex.makeOutfeedSideTexture(), roughness: 0.4 });
  [-1.16, 1.16].forEach((sz) => {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 0.54), sidePlateMat);
    plate.position.set(0, 0.52, sz);
    if (sz < 0) plate.rotation.y = Math.PI;
    outfeedGroup.add(plate);
  });

  const optSensorMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.7 });
  const optSensor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.08), optSensorMat);
  optSensor.position.set(2.04, 0.8, 1.08);
  outfeedGroup.add(optSensor);

  const optBeamMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.45 });
  const optBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.1, 6), optBeamMat);
  optBeam.rotation.x = Math.PI / 2; optBeam.position.set(2.0, 0.82, 0);
  outfeedGroup.add(optBeam);

  [-1.65, -0.55, 0.55, 1.65].forEach((lx) => [-1.02, 1.02].forEach((lz) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.35, 0.07), matDark);
    leg.position.set(lx, 0.175, lz); outfeedGroup.add(leg);
  }));

  const footPedal = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.1, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
  );
  footPedal.position.set(-0.5, 0.05, 1.38);
  outfeedGroup.add(footPedal);

  const outBoard = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 0.046, 1.98),
    new THREE.MeshStandardMaterial({ map: tex.makeLabeledBoardTexture(true), roughness: 0.75 })
  );
  outBoard.position.set(-2.2, 0.805, 0); outBoard.visible = false;
  outfeedGroup.add(outBoard);

  // =========================================================================
  // 4. ENCLOSED GANTRY WITH CUTAWAY SHUTTER & CONNECTED INTERNAL MECHANICS
  // =========================================================================
  const gantryGroup = new THREE.Group();
  gantryGroup.position.set(-0.6, 0, 0);
  scene.add(gantryGroup);

  // Always-solid outer wings, rear portal, and roof (never turns into a hollow aquarium!)
  [-1.46, 1.46].forEach((wz) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.14, 1.32, 0.44), matWhite);
    wing.position.set(0, 1.44, wz); wing.castShadow = true;
    gantryGroup.add(wing);
  });

  const gantryTex = tex.makeGantryFrontTexture();
  const rearPortalMat = new THREE.MeshStandardMaterial({
    map: gantryTex, roughness: 0.35, metalness: 0.15,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const rearPortalPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.36, 1.32), rearPortalMat);
  rearPortalPlane.rotation.y = -Math.PI / 2; rearPortalPlane.position.set(-0.592, 1.44, 0);
  gantryGroup.add(rearPortalPlane);

  // Cutaway Front Maintenance Shutter (opaque when closed, transparent only when opened!)
  const frontShutterMat = new THREE.MeshStandardMaterial({
    map: gantryTex, roughness: 0.35, metalness: 0.15,
    transparent: false, depthWrite: true, opacity: 1.0,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const frontShutterPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.36, 1.32), frontShutterMat);
  frontShutterPlane.rotation.y = Math.PI / 2;
  frontShutterPlane.position.set(0.592, 1.44, 0);
  gantryGroup.add(frontShutterPlane);

  // Top Bridge Roof Plates
  [-1.32, 1.32].forEach((rz) => {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.14, 0.72), matWhite);
    roof.position.set(0, 2.04, rz); gantryGroup.add(roof);
  });

  // Side Blue-Tinted Inspection Windows + Turquoise Corner Stripe
  const glassWinMat = new THREE.MeshPhysicalMaterial({ color: 0x0284c7, transparent: true, opacity: 0.42, roughness: 0.1 });
  [1.69, -1.69].forEach((gz) => {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.92), glassWinMat);
    win.position.set(-0.08, 1.36, gz); if (gz < 0) win.rotation.y = Math.PI;
    gantryGroup.add(win);
    const cyanCorner = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.24, 0.04), matCyan);
    cyanCorner.position.set(-0.44, 1.42, gz * 0.99);
    gantryGroup.add(cyanCorner);
  });

  // Vertical LED Corner Bars
  const ledStripMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 1.2 });
  [-1.67, 1.67].forEach((lz) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.9, 0.065), ledStripMat);
    strip.position.set(0.58, 1.36, lz); gantryGroup.add(strip);
  });

  // White Strip Brush Curtain (recessed strictly inside front/rear portal planes!)
  const brushMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.9 });
  [0.48, -0.48].forEach((bx) => {
    const brush = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 2.25), brushMat);
    brush.position.set(bx, 0.96, 0); gantryGroup.add(brush);
  });

  const pushSweeper = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 2.15), matCyan);
  pushSweeper.position.set(-0.48, 0.87, 0); pushSweeper.visible = false;
  gantryGroup.add(pushSweeper);

  // --- Mechanically Connected Internal Architecture (kept safely inside ±0.59) ---
  // Heavy Y-Crossbeam bolted between left and right wings
  const internalBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 2.84), matDark);
  internalBeam.position.set(-0.12, 1.72, 0);
  gantryGroup.add(internalBeam);

  // Y linear rail on front of internalBeam
  const yRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 2.75), matSteel);
  yRail.position.set(0.04, 1.72, 0);
  gantryGroup.add(yRail);

  // Energy Drag-Chain Arch on Top
  const dragChainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.1, 2.1, -0.8),
    new THREE.Vector3(-0.1, 2.78, -0.25),
    new THREE.Vector3(-0.1, 2.75, 0.3),
    new THREE.Vector3(0.15, 2.0, 0.4),
  ]);
  gantryGroup.add(new THREE.Mesh(new THREE.TubeGeometry(dragChainCurve, 18, 0.045, 6, false), matDark));

  // 12-Slot Rotary Tool Changer mounted on a steel bracket bolted to wing
  const carouselBracket = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 0.22), matSteel);
  carouselBracket.position.set(-0.18, 1.66, -1.16);
  gantryGroup.add(carouselBracket);

  const toolCarousel = new THREE.Group();
  toolCarousel.position.set(-0.18, 1.54, -1.05); gantryGroup.add(toolCarousel);
  toolCarousel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 20), matDark));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.015, 0.13, 8),
      i % 2 === 0 ? matCyan : new THREE.MeshStandardMaterial({ color: 0xf59e0b })
    );
    cone.position.set(Math.cos(a) * 0.24, -0.08, Math.sin(a) * 0.24);
    toolCarousel.add(cone);
  }

  // Moving Y-Carriage Saddle + Z-Axis Guide Plate (physically holds Spindle + DH22!)
  const carriageGroup = new THREE.Group();
  carriageGroup.position.set(0.06, 1.62, 0);
  gantryGroup.add(carriageGroup);

  const saddlePlate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.62), matDark);
  carriageGroup.add(saddlePlate);

  const zGuideRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.54, 0.12), matSteel);
  zGuideRail.position.set(0.06, -0.04, 0);
  carriageGroup.add(zGuideRail);

  const spindleGroup = new THREE.Group();
  spindleGroup.position.set(0.12, -0.14, 0);
  carriageGroup.add(spindleGroup);
  spindleGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.44, 18), matSteel));
  const spindleGlowMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 0.9 });
  const spindleRing = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.128, 0.055, 18), spindleGlowMat);
  spindleRing.position.y = -0.14; spindleGroup.add(spindleRing);
  const spindleBit = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.012, 0.25, 8),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.2 })
  );
  spindleBit.position.y = -0.32; spindleGroup.add(spindleBit);

  // Brush Dust Shoe Collar around Spindle Bit
  const spindleDustShoe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.19, 0.14, 16, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x334155, side: THREE.DoubleSide })
  );
  spindleDustShoe.position.y = -0.28;
  spindleGroup.add(spindleDustShoe);

  // Bold 3D Red STO Lock Halo
  const stoBeacon = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.06, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  stoBeacon.rotation.x = Math.PI / 2; stoBeacon.position.set(0, 2.45, 0); stoBeacon.visible = false;
  gantryGroup.add(stoBeacon);

  // DH22 Drill Block mounted to the same carriage
  const drillGroup = new THREE.Group();
  drillGroup.position.set(0.12, -0.06, 0.34);
  carriageGroup.add(drillGroup);
  drillGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.32, 0.24), matDark));
  for (let dx = -0.05; dx <= 0.05; dx += 0.05) {
    for (let dz = -0.06; dz <= 0.06; dz += 0.06) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.16, 6), matSteel);
      b.position.set(dx, -0.22, dz); drillGroup.add(b);
    }
  }

  // Twin Roof Dust Manifolds
  [-0.42, 0.42].forEach((hz) => {
    const hoodBox = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.32, 6), matDark);
    hoodBox.position.set(0, 2.34, hz);
    hoodBox.rotation.z = hz < 0 ? 0.35 : -0.25;
    gantryGroup.add(hoodBox);
  });

  // Internal Corrugated Suction Hose connecting Spindle Dust Shoe -> Roof Manifold (strictly inside ±0.59!)
  const internalHoseMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.65 });
  let internalHoseMesh = null;
  function updateInternalHose() {
    if (internalHoseMesh) { gantryGroup.remove(internalHoseMesh); internalHoseMesh.geometry.dispose(); }
    const cz = carriageGroup.position.z;
    const sy = carriageGroup.position.y + spindleGroup.position.y - 0.16;
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.2, sy, cz),
      new THREE.Vector3(0.15, 2.1, cz * 0.5),
      new THREE.Vector3(0.0, 2.34, 0.42),
    ]);
    internalHoseMesh = new THREE.Mesh(new THREE.TubeGeometry(c, 14, 0.065, 8, false), internalHoseMat);
    gantryGroup.add(internalHoseMesh);
  }
  updateInternalHose();

  const atexBlockRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.05, 10, 24),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  atexBlockRing.position.set(0, 2.6, -0.42); atexBlockRing.visible = false;
  gantryGroup.add(atexBlockRing);

  return {
    infeedGroup,
    carriedBoard,
    loaderArmGroup,
    cupHeadGroup,
    updateLoaderPistons,
    labelXBox,
    labelXMat,
    stampLaser,
    cncGroup,
    speedTrailMat,
    railPulses,
    vacZones,
    vacRings,
    activePanel,
    activePanelMat,
    sampledPath,
    cutGrooveGeo,
    cutGlowGeo,
    outfeedGroup,
    beltTex,
    optSensorMat,
    optBeamMat,
    outBoard,
    gantryGroup,
    frontShutterMat,
    frontShutterPlane,
    ledStripMat,
    pushSweeper,
    toolCarousel,
    carriageGroup,
    spindleGroup,
    spindleGlowMat,
    spindleBit,
    stoBeacon,
    drillGroup,
    updateInternalHose,
    atexBlockRing,
  };
};
