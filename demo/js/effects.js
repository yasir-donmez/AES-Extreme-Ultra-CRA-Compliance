// Visual Effects, Conduit Signal Pulses, Dust Cloud & ATEX Explosion Climax
window.AES = window.AES || {};

AES.createEffects = function (scene, machine, systems) {
  // 1. Bright Green Suction Rings racing into ATEX Cyclone
  const suctionRings = [];
  for (let i = 0; i < 10; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.026, 8, 18),
      new THREE.MeshBasicMaterial({ color: 0x10b981 })
    );
    scene.add(ring);
    suctionRings.push({ mesh: ring, t: i / 10 });
  }

  // 2. Cyan Vacuum Flow inside Rear Manifold Pipes
  const vacFlowPts = [];
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    m.visible = false;
    scene.add(m);
    vacFlowPts.push({ mesh: m, t: (i % 6) / 6, pipeIdx: i < 6 ? 0 : 1 });
  }

  // 3. Wood Chips flying from Spindle Bit
  const chipCount = 70;
  const chipPos = new Float32Array(chipCount * 3);
  const chipVels = Array.from({ length: chipCount }, () => ({ x: 0, y: 0, z: 0, life: Math.random() }));
  const chipGeo = new THREE.BufferGeometry();
  chipGeo.setAttribute('position', new THREE.BufferAttribute(chipPos, 3));
  const chipPoints = new THREE.Points(
    chipGeo,
    new THREE.PointsMaterial({ color: 0xfbbf24, size: 0.038, transparent: true, opacity: 0.9 })
  );
  chipPoints.frustumCulled = false;
  scene.add(chipPoints);

  // 4. ATEX Combustible Dust Cloud & Post-Explosion Smoke Plume
  const dustCount = 240;
  const dustPos = new Float32Array(dustCount * 3);
  const dustOffsets = Array.from({ length: dustCount }, () => ({
    rx: (Math.random() - 0.5) * 4.2,
    ry: Math.random() * 2.2,
    rz: (Math.random() - 0.5) * 2.8,
    spd: 0.5 + Math.random() * 1.0,
  }));
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xea580c, size: 0.3, transparent: true, opacity: 0.0, depthWrite: false,
  });
  const dustCloud = new THREE.Points(dustGeo, dustMat);
  dustCloud.frustumCulled = false;
  scene.add(dustCloud);

  // 5. Explosion Fireball (Outer Flame + Bright Core) & Shockwave Ring
  const fireballOuterMat = new THREE.MeshBasicMaterial({ color: 0xff6b00, transparent: true, opacity: 0 });
  const fireballOuter = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 24), fireballOuterMat);
  fireballOuter.visible = false;
  scene.add(fireballOuter);

  const fireballCoreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0 });
  const fireballCore = new THREE.Mesh(new THREE.SphereGeometry(0.65, 20, 20), fireballCoreMat);
  fireballCore.visible = false;
  scene.add(fireballCore);

  const shockwaveMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a, side: THREE.DoubleSide, transparent: true, opacity: 0,
  });
  const shockwaveRing = new THREE.Mesh(new THREE.RingGeometry(0.7, 1.05, 32), shockwaveMat);
  shockwaveRing.rotation.x = -Math.PI / 2;
  shockwaveRing.visible = false;
  scene.add(shockwaveRing);

  const explosionLight = new THREE.PointLight(0xff6b00, 0, 16);
  explosionLight.position.set(0, 1.8, 0);
  scene.add(explosionLight);

  // 6. Attacker Cloud Node & Target Threat Beacons
  const attackerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.042, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0xef4444 })
  );
  attackerRing.position.set(5.35, 2.85, -2.25);
  attackerRing.visible = false;
  scene.add(attackerRing);

  function makeThreatRing(radius) {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.036, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    m.rotation.x = Math.PI / 2;
    m.visible = false;
    return m;
  }
  const usbThreatRing = makeThreatRing(0.22);
  usbThreatRing.position.set(0.32, 1.25, 0.24);
  systems.hmiGroup.add(usbThreatRing);

  const labelXThreatRing = makeThreatRing(0.35);
  labelXThreatRing.position.set(0.32, 0.22, -1.18);
  machine.loaderArmGroup.add(labelXThreatRing);

  const cabThreatRing = makeThreatRing(0.68);
  cabThreatRing.position.set(0, 2.15, 0);
  systems.cabinetGroup.add(cabThreatRing);

  const UP_AXIS = new THREE.Vector3(0, 1, 0);
  function updateConduitPulses(conduit, active, colorHex, speed, maxT, dt) {
    conduit.tubeMat.emissive.setHex(active ? colorHex : 0x1e293b);
    conduit.tubeMat.emissiveIntensity = active ? 0.48 : 0.05;
    conduit.pulses.forEach((p) => {
      p.mesh.visible = active;
      if (!active) return;
      p.t = (p.t + dt * speed) % maxT;
      const clampedT = Math.min(0.999, p.t);
      conduit.curve.getPoint(clampedT, p.mesh.position);
      const tan = conduit.curve.getTangent(clampedT);
      p.mesh.quaternion.setFromUnitVectors(UP_AXIS, tan);
      p.mesh.material.color.setHex(colorHex);
    });
  }

  function resetExplosion() {
    fireballOuter.visible = false;
    fireballCore.visible = false;
    shockwaveRing.visible = false;
    explosionLight.intensity = 0;
  }

  function update(dt, elapsed, state, syncUI) {
    const cutting = state.running && !state.stoActive && !state.atexExploded;
    const gx = machine.gantryGroup.position.x;

    // A) Cutaway Front Shutter (opaque when closed so internal chips never bleed through!)
    const openShutter = state.xray || state.highlightSpeed;
    const targetShutterY = openShutter ? 2.18 : 1.44;
    const targetShutterOp = openShutter ? 0.14 : 1.0;
    machine.frontShutterPlane.position.y += (targetShutterY - machine.frontShutterPlane.position.y) * Math.min(1, dt * 8);
    machine.frontShutterMat.opacity += (targetShutterOp - machine.frontShutterMat.opacity) * Math.min(1, dt * 8);
    const needTransp = machine.frontShutterMat.opacity < 0.98;
    if (machine.frontShutterMat.transparent !== needTransp) {
      machine.frontShutterMat.transparent = needTransp;
      machine.frontShutterMat.depthWrite = !needTransp;
      machine.frontShutterMat.needsUpdate = true;
    }

    // Keep moving gantry 3D labels aligned above the gantry
    systems.labelsByKey.kesici.position.x = gx;
    systems.labelsByKey.sarjor.position.x = gx - 0.2;

    // B) 18-Zone VacuBoost + Physical Pipe Suction Pulses
    const headPos = new THREE.Vector3();
    machine.spindleGroup.getWorldPosition(headPos);
    machine.vacZones.forEach((z) => {
      const dist = Math.hypot(z.x - headPos.x, z.z - headPos.z);
      let target = 0.06;
      if (state.highlightVacuum) target = dist < 1.35 ? 1.45 : 0.5;
      else if (cutting) target = dist < 1.15 ? 0.9 : 0.1;
      z.mat.emissiveIntensity += (target - z.mat.emissiveIntensity) * Math.min(1, dt * 8);
    });

    machine.vacRings.forEach((vr) => {
      const active = state.highlightVacuum && Math.hypot(vr.x - headPos.x, vr.z - headPos.z) < 2.2;
      if (!active) { vr.mesh.material.opacity = 0; return; }
      vr.phase = (vr.phase + dt * 1.3) % 1;
      vr.mesh.position.y = 1.08 - vr.phase * 0.28;
      vr.mesh.scale.setScalar(1.2 - vr.phase * 0.7);
      vr.mesh.material.opacity = (1 - vr.phase) * 0.85;
    });

    vacFlowPts.forEach((vp) => {
      vp.mesh.visible = state.highlightVacuum || cutting;
      if (!vp.mesh.visible) return;
      vp.t = (vp.t + dt * 0.85) % 1;
      // Reverse along pipe curve: CNC Bed -> Pump!
      systems.vacPipeCurves[vp.pipeIdx].getPoint(1 - vp.t, vp.mesh.position);
    });

    // C) ATEX Cyclone Fan + Green Suction Rings rushing into Cyclone (runs during STO!)
    const targetFan = state.atexSabotage ? 0.0 : 1.0;
    state.fanSpeed += (targetFan - state.fanSpeed) * Math.min(1, dt * 4);
    systems.atexFanBlades.rotation.z += dt * 14 * state.fanSpeed;

    const atexCurve = systems.getAtexCurve(gx);
    suctionRings.forEach((sr) => {
      sr.mesh.visible = !state.atexSabotage;
      if (state.atexSabotage) return;
      sr.t = (sr.t + dt * 0.58 * state.fanSpeed) % 1;
      atexCurve.getPoint(sr.t, sr.mesh.position);
      const tangent = atexCurve.getTangent(sr.t);
      sr.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
    });

    // D) Wood Chips (clamped inside gantry hood bounds so they never poke through outer wall)
    const cAttr = chipGeo.getAttribute('position');
    for (let i = 0; i < chipCount; i++) {
      const v = chipVels[i];
      if (!cutting) { cAttr.setXYZ(i, 0, -10, 0); continue; }
      v.life += dt * 2.4;
      if (v.life >= 1) {
        v.life = 0;
        cAttr.setXYZ(i, headPos.x + (Math.random() - 0.5) * 0.12, 0.86, headPos.z + (Math.random() - 0.5) * 0.12);
        v.x = (Math.random() - 0.5) * 0.25; v.y = 0.95 + Math.random() * 0.55; v.z = (Math.random() - 0.5) * 0.35;
      } else {
        const nx = Math.max(gx - 0.38, Math.min(gx + 0.38, cAttr.getX(i) + v.x * dt));
        const ny = cAttr.getY(i) + v.y * dt;
        const nz = cAttr.getZ(i) + v.z * dt;
        cAttr.setXYZ(i, nx, ny, nz);
      }
    }
    cAttr.needsUpdate = true;

    // E) Safety & Cyber Physical Conduits
    updateConduitPulses(
      systems.conduitSafetyIn,
      state.stoActive,
      0xef4444,
      0.95,
      1.0,
      dt
    );
    updateConduitPulses(
      systems.conduitSafetyOut,
      state.stoActive,
      0xef4444,
      0.95,
      1.0,
      dt
    );

    const surf = state.activeSurface || 'all';
    const usbActive = state.attackSurface && (surf === 'all' || surf === 'usb');
    const labelXActive = state.attackSurface && (surf === 'all' || surf === 'labelx');
    const gatewayActive = (state.attackSurface && (surf === 'all' || surf === 'gateway')) || state.atexSabotage;
    const shieldOn = state.iecShield;

    updateConduitPulses(
      systems.conduitUsb,
      usbActive,
      shieldOn ? 0x10b981 : 0xef4444,
      0.75,
      shieldOn ? 0.14 : 1.0,
      dt
    );
    updateConduitPulses(
      systems.conduitLabelX,
      labelXActive,
      shieldOn ? 0x10b981 : 0xf59e0b,
      0.7,
      shieldOn ? 0.92 : 1.0,
      dt
    );
    updateConduitPulses(
      systems.conduitRemote,
      gatewayActive,
      shieldOn ? 0x10b981 : 0xef4444,
      0.65,
      shieldOn ? 0.42 : 1.0,
      dt
    );
    updateConduitPulses(
      systems.conduitCncToAtex,
      state.atexSabotage,
      0xef4444,
      0.8,
      1.0,
      dt
    );

    // Threat Beacons
    usbThreatRing.visible = usbActive && !shieldOn;
    labelXThreatRing.visible = labelXActive && !shieldOn;
    cabThreatRing.visible = gatewayActive && !shieldOn;
    attackerRing.visible = gatewayActive;
    attackerRing.rotation.z += dt * 1.4;
    attackerRing.rotation.x = Math.sin(elapsed) * 0.4;
    const bScale = 1 + Math.sin(elapsed * 9) * 0.16;
    usbThreatRing.scale.setScalar(bScale);
    labelXThreatRing.scale.setScalar(bScale);
    cabThreatRing.scale.setScalar(bScale);

    // F) ATEX Dust Accumulation & Explosion Climax!
    if (state.atexSabotage) {
      state.atexTimer += dt;
      machine.atexBlockRing.scale.setScalar(1 + Math.sin(elapsed * 9) * 0.14);
      if (state.atexTimer >= 2.2 && !state.atexExploded) {
        state.atexExploded = true;
        state.shakePower = 0.32;
        fireballOuter.visible = true;
        fireballCore.visible = true;
        shockwaveRing.visible = true;
        fireballOuter.position.set(gx, 1.35, 0);
        fireballCore.position.set(gx, 1.35, 0);
        shockwaveRing.position.set(gx, 0.9, 0);
        explosionLight.position.set(gx, 1.85, 0);
        syncUI();
      }
    }

    if (state.atexExploded) {
      const expT = state.atexTimer - 2.2;
      if (expT < 1.25) {
        const k = expT / 1.25;
        fireballOuter.scale.setScalar(0.6 + k * 3.4);
        fireballOuterMat.opacity = Math.max(0, 0.9 * (1 - k));
        fireballCore.scale.setScalar(0.5 + k * 2.5);
        fireballCoreMat.opacity = Math.max(0, 0.95 * (1 - k * 1.15));
        shockwaveRing.scale.setScalar(0.6 + k * 6.8);
        shockwaveMat.opacity = Math.max(0, 0.85 * (1 - k));
        explosionLight.intensity = 7.0 * (1 - k);
      } else {
        fireballOuter.scale.setScalar(1.9 + Math.sin(elapsed * 5) * 0.15);
        fireballOuterMat.opacity = 0.25 + Math.sin(elapsed * 7) * 0.08;
        fireballCore.visible = false;
        shockwaveRing.visible = false;
        explosionLight.intensity = 1.5 + Math.sin(elapsed * 9) * 0.5;
      }
    }

    state.dustAccumulation += ((state.atexSabotage ? 1 : 0) - state.dustAccumulation) * Math.min(1, dt * 2.0);
    dustMat.opacity = state.dustAccumulation * (state.atexExploded ? 0.58 : 0.84);
    dustMat.color.setHex(state.atexExploded ? 0x3b1f0d : 0xea580c);
    const dAttr = dustGeo.getAttribute('position');
    for (let i = 0; i < dustCount; i++) {
      const o = dustOffsets[i];
      dAttr.setXYZ(
        i,
        gx + o.rx + Math.sin(elapsed * o.spd + i) * 0.25,
        0.9 + o.ry * (0.45 + 0.75 * state.dustAccumulation),
        o.rz + Math.cos(elapsed * o.spd + i) * 0.22
      );
    }
    dAttr.needsUpdate = true;
  }

  return { update, resetExplosion };
};
