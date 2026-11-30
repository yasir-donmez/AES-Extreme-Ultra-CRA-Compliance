// Main Entry: 3-Scenario Automated Director Mode (75s) + Optional Manual Control
window.AES = window.AES || {};

(function () {
  const container = document.getElementById('canvas-container');
  const statusDot = document.getElementById('status-dot');
  const stageLabel = document.getElementById('scenario-stage-label');
  const timeLabel = document.getElementById('scenario-time-label');
  const progressBar = document.getElementById('scenario-progress');

  const state = {
    manualMode: false,
    running: false,
    stoActive: false,
    drillMode: false,
    xray: false,
    labelsVisible: true,
    toolTargetAngle: 0,
    highlightSpeed: false,
    highlightVacuum: false,
    attackSurface: false,
    activeSurface: 'all',
    atexSabotage: false,
    atexTimer: 0,
    atexExploded: false,
    shakePower: 0,
    iecShield: false,
    fanSpeed: 1.0,
    dustAccumulation: 0,
    pathProgress: 0,
    feeding: false,
    feedPhase: 0,
    outfeeding: false,
    outfeedPhase: 0,
    operatorWalkT: 0,
  };

  // --- Automated 3-Scenario Director State ---
  const director = {
    active: false,
    mode: null, // 'all' | 's1' | 's2' | 's3'
    elapsed: 0,
    duration: 25,
    lastBeat: '',
    camPos: new THREE.Vector3(8.6, 5.2, 8.9),
    camTarget: new THREE.Vector3(0.5, 1.15, 0.0),
    track: {
      p0: new THREE.Vector3(8.6, 5.2, 8.9),
      p1: new THREE.Vector3(8.6, 5.2, 8.9),
      t0: new THREE.Vector3(0.5, 1.15, 0.0),
      t1: new THREE.Vector3(0.5, 1.15, 0.0),
      start: 0,
      dur: 8,
    },
  };

  // --- Scene, Camera, Renderer ---
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d131c);
  scene.fog = new THREE.FogExp2(0x0d131c, 0.015);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 140);
  camera.position.set(8.6, 5.2, 8.9);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  container.appendChild(renderer.domElement);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minDistance = 2.4;
  controls.maxDistance = 23;
  controls.target.set(0.5, 1.15, 0.0);

  // --- Manual Camera Presets ---
  const cameraPresets = {
    overview: { pos: new THREE.Vector3(8.6, 5.2, 8.9),  target: new THREE.Vector3(0.5, 1.15, 0.0) },
    infeed:   { pos: new THREE.Vector3(-5.2, 2.9, 3.4), target: new THREE.Vector3(-4.0, 1.5, -0.5) },
    gantry:   { pos: new THREE.Vector3(2.8, 2.6, 3.9),  target: new THREE.Vector3(-0.2, 1.35, 0.0) },
    hmi:      { pos: new THREE.Vector3(5.2, 2.1, 4.0),  target: new THREE.Vector3(3.85, 1.2, 1.8) },
    cabinet:  { pos: new THREE.Vector3(5.5, 2.1, 1.0),  target: new THREE.Vector3(3.8, 1.15, -2.25) },
  };
  let camTween = null;

  function focusCamera(key) {
    const p = cameraPresets[key];
    if (!p) return;
    camTween = {
      startPos: camera.position.clone(),
      endPos: p.pos.clone(),
      startTarget: controls.target.clone(),
      endTarget: p.target.clone(),
      t: 0,
    };
    document.querySelectorAll('.cam-btn').forEach((b) => b.classList.toggle('active', b.dataset.cam === key));
  }
  renderer.domElement.addEventListener('pointerdown', () => { camTween = null; });

  // --- Workshop Lighting & Floor ---
  scene.add(new THREE.AmbientLight(0xe2e8f0, 0.72));
  scene.add(new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 0.58));
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.32);
  keyLight.position.set(8, 13, 8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 36;
  keyLight.shadow.camera.left = -10;
  keyLight.shadow.camera.right = 10;
  keyLight.shadow.camera.top = 7;
  keyLight.shadow.camera.bottom = -7;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.52);
  rimLight.position.set(-9, 6, -7);
  scene.add(rimLight);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 46),
    new THREE.MeshStandardMaterial({ color: 0x111822, roughness: 0.86, metalness: 0.15 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const gridHelper = new THREE.GridHelper(32, 32, 0x243244, 0x16202e);
  gridHelper.position.y = 0.004;
  scene.add(gridHelper);

  const clickActions = [];
  function bindClick(obj, fn) {
    obj.traverse((ch) => {
      if (ch.isMesh) {
        ch.userData.onClick = fn;
        clickActions.push(ch);
      }
    });
  }

  const machine = AES.buildMachine(scene, state, bindClick);
  const systems = AES.buildSystems(scene, machine, state, bindClick, triggerSTO);
  const effects = AES.createEffects(scene, machine, systems);

  function triggerSTO(enable) {
    state.stoActive = enable;
    if (enable) {
      state.operatorWalkT = 0;
      systems.operatorGroup.visible = true;
    } else {
      systems.operatorGroup.visible = false;
    }
    syncUI();
  }

  function resetAllStates() {
    state.running = false;
    state.drillMode = false;
    state.xray = false;
    state.highlightSpeed = false;
    state.highlightVacuum = false;
    state.attackSurface = false;
    state.activeSurface = 'all';
    state.atexSabotage = false;
    state.atexTimer = 0;
    state.atexExploded = false;
    state.shakePower = 0;
    state.iecShield = false;
    state.feeding = false;
    state.outfeeding = false;
    machine.carriedBoard.visible = false;
    machine.stampLaser.visible = false;
    machine.activePanel.visible = true;
    machine.outBoard.visible = false;
    machine.pushSweeper.visible = false;
    machine.cutGrooveGeo.setDrawRange(0, 0);
    machine.cutGlowGeo.setDrawRange(0, 0);
    effects.resetExplosion();
    triggerSTO(false);
  }

  function setDirectorTrack(p0, p1, t0, t1, startSec, durSec) {
    director.track.p0.set(p0[0], p0[1], p0[2]);
    director.track.p1.set(p1[0], p1[1], p1[2]);
    director.track.t0.set(t0[0], t0[1], t0[2]);
    director.track.t1.set(t1[0], t1[1], t1[2]);
    director.track.start = startSec;
    director.track.dur = durSec;
  }

  function startDirector(mode) {
    resetAllStates();
    director.active = true;
    director.mode = mode;
    director.elapsed = 0;
    director.duration = mode === 'all' ? 120.62 : mode === 's1' ? 33 : mode === 's2' ? 40 : 47.62;
    director.lastBeat = '';
    controls.enabled = false;
    camTween = null;

    ['btn-play-all', 'btn-play-s1', 'btn-play-s2', 'btn-play-s3'].forEach((id) => {
      document.getElementById(id).classList.remove('active-toggle');
    });
    const activeId = mode === 'all' ? 'btn-play-all' : mode === 's1' ? 'btn-play-s1' : mode === 's2' ? 'btn-play-s2' : 'btn-play-s3';
    document.getElementById(activeId).classList.add('active-toggle');
    document.getElementById('btn-stop-dir').classList.remove('hidden');
    syncUI();
  }

  function stopDirector(keepPose) {
    director.active = false;
    controls.enabled = true;
    ['btn-play-all', 'btn-play-s1', 'btn-play-s2', 'btn-play-s3'].forEach((id) => {
      document.getElementById(id).classList.remove('active-toggle');
    });
    document.getElementById('btn-stop-dir').classList.add('hidden');
    if (!keepPose) {
      stageLabel.textContent = 'Hazır — Başlatmak için bir senaryo seç';
      timeLabel.textContent = '00 / 121 sn';
      progressBar.style.width = '0%';
      systems.setActiveLabels(null);
      resetAllStates();
    }
  }

  // Run timed scenario choreography synced to 120.62s audio
  function stepDirector(dt) {
    if (!director.active) return;
    director.elapsed += dt;

    const totalDur = director.duration;
    const t = director.elapsed;

    const pct = Math.min(100, (t / totalDur) * 100);
    progressBar.style.width = `${pct.toFixed(1)}%`;
    timeLabel.textContent = `${String(Math.min(Math.ceil(totalDur), Math.floor(t))).padStart(2, '0')} / ${Math.ceil(totalDur)} sn`;

    if (t >= totalDur) {
      stageLabel.textContent = 'Sunum Tamamlandı ✅';
      stopDirector(true);
      return;
    }

    let scen = 1;
    let lt = t;
    if (director.mode === 'all') {
      if (t < 33) { scen = 1; lt = t; }
      else if (t < 73) { scen = 2; lt = t - 33; }
      else { scen = 3; lt = t - 73; }
    } else if (director.mode === 's2') {
      scen = 2; lt = t;
    } else if (director.mode === 's3') {
      scen = 3; lt = t;
    }

    let beat = '';
    if (scen === 1) {
      if (lt < 6) {
        beat = 's1-intro';
        if (director.lastBeat !== beat) {
          director.lastBeat = beat;
          resetAllStates();
          state.running = true;
          systems.setActiveLabels([]);
          setDirectorTrack([9.4, 5.4, 9.2], [6.4, 4.4, 7.6], [0.4, 1.15, 0.0], [-1.5, 1.15, 0.0], 0, 6);
          stageLabel.textContent = 'Senaryo 1/3 • AES CNC Nesting ve Delik Otomasyon Hattı';
          syncUI();
        }
      } else if (lt < 16) {
        beat = 's1-feed';
        if (director.lastBeat !== beat) {
          director.lastBeat = beat;
          state.running = false;
          state.feeding = true;
          state.feedPhase = 0;
          systems.setActiveLabels(['besleme', 'etiket']);
          setDirectorTrack([-6.8, 3.6, 5.6], [-4.0, 2.7, 4.3], [-4.3, 1.2, 0.0], [-2.8, 1.1, -0.2], 6, 10);
          stageLabel.textContent = 'Senaryo 1/3 • Otomatik Besleme & Barkod Etiketleme';
          syncUI();
        }
      } else if (lt < 25) {
        beat = 's1-cut';
        if (director.lastBeat !== beat) {
          director.lastBeat = beat;
          state.feeding = false;
          machine.carriedBoard.visible = false;
          machine.stampLaser.visible = false;
          machine.activePanel.visible = true;
          state.running = true;
          systems.setActiveLabels(['kesici', 'emis']);
          setDirectorTrack([-2.6, 3.9, 6.6], [4.6, 3.6, 6.2], [-0.4, 1.25, -0.2], [0.4, 1.25, -0.5], 16, 9);
          stageLabel.textContent = 'Senaryo 1/3 • Kesim İşlemi & Talaş Emiş Hattı';
          syncUI();
        }
      } else {
        beat = 's1-out';
        if (director.lastBeat !== beat) {
          director.lastBeat = beat;
          state.outfeeding = true;
          state.outfeedPhase = 0;
          machine.outBoard.visible = true;
          systems.setActiveLabels(['cikis', 'sensor']);
          setDirectorTrack([3.4, 2.8, 5.2], [7.2, 2.3, 4.2], [2.8, 0.9, 0.2], [5.8, 0.85, 0.4], 25, 8);
          stageLabel.textContent = 'Senaryo 1/3 • Çıkış Konveyörü & Optik Durdurma Sensörü';
          syncUI();
        }
      }
    } else if (scen === 2) {
      if (lt < 12) {
        beat = 's2-speed';
        if (director.lastBeat !== beat) {
          director.lastBeat = beat;
          resetAllStates();
          state.running = true;
          state.highlightSpeed = true;
          state.xray = true;
          state.drillMode = true;
          state.toolTargetAngle += Math.PI / 2;
          systems.setActiveLabels(['kesici', 'sarjor']);
          setDirectorTrack([3.6, 2.6, 4.2], [1.9, 2.05, 2.5], [0.0, 1.45, 0.1], [-0.3, 1.48, -0.3], 0, 12);
          stageLabel.textContent = 'Senaryo 2/3 • Güçlü Yön: Hız, Kesici Kafa & Takım Değiştirici';
          syncUI();
        }
      } else if (lt < 25) {
        beat = 's2-vac';
        if (director.lastBeat !== beat) {
          director.lastBeat = beat;
          state.highlightSpeed = false;
          state.xray = false;
          state.drillMode = false;
          state.highlightVacuum = true;
          systems.setActiveLabels(['vakum_tabla', 'vakum_pompa']);
          setDirectorTrack([3.4, 5.2, 5.0], [-2.4, 4.8, 4.2], [0.2, 0.85, -0.4], [0.2, 0.85, -1.2], 12, 13);
          stageLabel.textContent = 'Senaryo 2/3 • Güçlü Yön: 18 Bölgeli Akıllı Vakum Tablası';
          syncUI();
        }
      } else {
        beat = 's2-sto';
        if (director.lastBeat !== beat) {
          director.lastBeat = beat;
          state.highlightVacuum = false;
          systems.setActiveLabels(['isik_perdesi', 'emniyet_plc', 'emis']);
          triggerSTO(true);
          setDirectorTrack([4.8, 2.7, 6.6], [6.8, 3.8, 5.6], [0.2, 1.15, 0.8], [-0.4, 1.55, -0.6], 25, 15);
          stageLabel.textContent = 'Senaryo 2/3 • Güçlü Yön: Işık Perdesi Emniyeti & Talaş Emiş';
          syncUI();
        }
      }
    } else if (scen === 3) {
      if (lt < 9) {
        beat = 's3-usb';
        if (director.lastBeat !== beat) {
          director.lastBeat = beat;
          resetAllStates();
          state.running = true;
          state.attackSurface = true;
          state.activeSurface = 'usb';
          systems.setActiveLabels(['usb']);
          setDirectorTrack([5.8, 2.3, 4.5], [4.8, 1.85, 3.2], [3.85, 1.25, 2.05], [3.95, 1.18, 2.15], 0, 9);
          stageLabel.textContent = 'Senaryo 3/3 • Zayıf Yön 1: Operatör Ekranı USB Girişi';
          syncUI();
        }
      } else if (lt < 16) {
        beat = 's3-labelx';
        if (director.lastBeat !== beat) {
          director.lastBeat = beat;
          state.activeSurface = 'labelx';
          systems.setActiveLabels(['etiket']);
          setDirectorTrack([-6.0, 3.2, 4.0], [-3.4, 2.7, 3.2], [-4.1, 1.8, -0.8], [-3.8, 1.9, -1.1], 9, 7);
          stageLabel.textContent = 'Senaryo 3/3 • Zayıf Yön 2: Barkod Etiketleme & Tasarım Ağı';
          syncUI();
        }
      } else if (lt < 26) {
        beat = 's3-gateway';
        if (director.lastBeat !== beat) {
          director.lastBeat = beat;
          state.activeSurface = 'all';
          systems.setActiveLabels(['uzak_erisim']);
          setDirectorTrack([6.2, 2.5, 1.8], [5.1, 2.0, 0.5], [3.8, 1.2, -2.1], [3.8, 1.15, -2.25], 16, 10);
          stageLabel.textContent = 'Senaryo 3/3 • Zayıf Yön 3: Uzak Erişim & Pano Ağ Girişi';
          syncUI();
        }
      } else if (lt < 35) {
        beat = 's3-atex';
        if (director.lastBeat !== beat) {
          director.lastBeat = beat;
          state.activeSurface = 'gateway';
          state.atexSabotage = true;
          state.atexTimer = 0;
          state.atexExploded = false;
          effects.resetExplosion();
          systems.setActiveLabels(['emis']);
          setDirectorTrack([3.8, 3.2, 5.4], [6.8, 4.2, 6.8], [-0.8, 1.4, -1.0], [-0.4, 1.35, -0.3], 26, 9);
          stageLabel.textContent = 'Senaryo 3/3 • Tehdit: Talaş Emiş Sabotajı & Toz Patlaması!';
          syncUI();
        }
      } else {
        beat = 's3-shield';
        if (director.lastBeat !== beat) {
          director.lastBeat = beat;
          state.atexSabotage = false;
          state.atexExploded = false;
          state.activeSurface = 'all';
          effects.resetExplosion();
          state.iecShield = true;
          systems.setActiveLabels(['guvenlik_duvari', 'emniyet_plc']);
          setDirectorTrack([6.0, 2.4, 1.5], [4.9, 1.85, 0.3], [3.8, 1.2, -2.2], [3.8, 1.0, -2.25], 35, 12.62);
          stageLabel.textContent = 'Senaryo 3/3 • Çözüm: Güvenlik Duvarı & İzole Emniyet PLC\'si';
          syncUI();
        }
      }
    }

    // Continuous smoothstep camera track motion across current beat
    const u = Math.min(1, Math.max(0, (lt - director.track.start) / director.track.dur));
    const s = u * u * (3 - 2 * u);
    director.camPos.lerpVectors(director.track.p0, director.track.p1, s);
    director.camTarget.lerpVectors(director.track.t0, director.track.t1, s);

    camera.position.lerp(director.camPos, Math.min(1, dt * 3.2));
    controls.target.lerp(director.camTarget, Math.min(1, dt * 3.5));
  }

  function syncUI() {
    const cutting = state.running && !state.stoActive && !state.atexExploded;
    statusDot.className = 'brand-dot';
    if (state.stoActive || state.atexSabotage || (state.attackSurface && !state.iecShield)) {
      statusDot.classList.add('alert');
    } else if (cutting) {
      statusDot.classList.add('running');
    }

    document.getElementById('btn-toggle-run').textContent = state.running ? '⏸ Duraklat' : '▶ Çalıştır';
    document.getElementById('btn-drill-mode').classList.toggle('active-toggle', state.drillMode);
    document.getElementById('btn-xray').classList.toggle('active-toggle', state.xray);
    document.getElementById('btn-labels').classList.toggle('active-toggle', state.labelsVisible);
    document.getElementById('btn-manual-mode').classList.toggle('active-toggle', state.manualMode);
    document.getElementById('btn-str-speed').classList.toggle('active-toggle', state.highlightSpeed);
    document.getElementById('btn-str-vacuum').classList.toggle('active-toggle', state.highlightVacuum);
    document.getElementById('btn-str-sto').classList.toggle('active-toggle', state.stoActive);
    document.getElementById('btn-weak-surface').classList.toggle('active-toggle', state.attackSurface);
    document.getElementById('btn-weak-atex').classList.toggle('active-toggle', state.atexSabotage);
    document.getElementById('btn-def-iec').classList.toggle('active-toggle', state.iecShield);

    // Toggle Director vs Manual UI panels
    document.getElementById('director-dock').classList.toggle('hidden', state.manualMode);
    document.getElementById('manual-dock').classList.toggle('hidden', !state.manualMode);
    document.getElementById('cam-strip').classList.toggle('hidden', !state.manualMode);
    document.getElementById('btn-xray').classList.toggle('hidden', !state.manualMode);
    document.getElementById('btn-reset-cam').classList.toggle('hidden', !state.manualMode);

    systems.labelsGroup.visible = state.labelsVisible;
    machine.activePanelMat.opacity = state.highlightVacuum ? 0.22 : 1.0;

    if (state.stoActive || state.atexExploded) {
      machine.ledStripMat.color.setHex(0xef4444); machine.ledStripMat.emissive.setHex(0xef4444);
      systems.laserMat.color.setHex(0xef4444); systems.laserMat.opacity = 0.85;
    } else if (state.atexSabotage) {
      machine.ledStripMat.color.setHex(0xf97316); machine.ledStripMat.emissive.setHex(0xf97316);
      systems.laserMat.color.setHex(0x22d3ee); systems.laserMat.opacity = 0.35;
    } else {
      machine.ledStripMat.color.setHex(0x10b981); machine.ledStripMat.emissive.setHex(0x10b981);
      systems.laserMat.color.setHex(0x22d3ee); systems.laserMat.opacity = 0.35;
    }

    machine.stoBeacon.visible = state.stoActive;
    machine.atexBlockRing.visible = state.atexSabotage;
    systems.tanHoseMat.color.setHex(state.atexSabotage ? 0x3f2e21 : 0xc29b6c);

    machine.spindleGlowMat.color.setHex(state.stoActive ? 0xef4444 : 0x22d3ee);
    machine.spindleGlowMat.emissive.copy(machine.spindleGlowMat.color);

    systems.atexFanMat.color.setHex(state.atexSabotage ? 0xef4444 : 0x10b981);
    systems.atexFanMat.emissive.setHex(state.atexSabotage ? 0x991b1b : 0x059669);

    systems.pumpGlowMat.color.setHex(state.atexSabotage ? 0xef4444 : 0x10b981);
    systems.pumpGlowMat.emissive.setHex(state.atexSabotage ? 0x991b1b : 0x059669);

    systems.shieldMat.opacity = state.iecShield ? 0.92 : 0.0;
    systems.cabShieldDome.visible = state.iecShield;
    systems.usbShieldDome.visible = state.iecShield;

    systems.modGateway.mat.emissive.setHex(state.attackSurface ? 0x7f1d1d : 0x000000);
    systems.modVfd.mat.emissive.setHex((state.attackSurface || state.atexSabotage) && !state.iecShield ? 0x7c2d12 : 0x000000);
    systems.usbDriveMat.emissive.setHex(state.attackSurface ? 0xef4444 : 0x000000);
    machine.labelXMat.emissive.setHex(state.attackSurface ? 0x991b1b : 0x000000);

    systems.drawHmiScreen();
  }

  // --- Director Buttons ---
  document.getElementById('btn-play-all').addEventListener('click', () => startDirector('all'));
  document.getElementById('btn-play-s1').addEventListener('click', () => startDirector('s1'));
  document.getElementById('btn-play-s2').addEventListener('click', () => startDirector('s2'));
  document.getElementById('btn-play-s3').addEventListener('click', () => startDirector('s3'));
  document.getElementById('btn-stop-dir').addEventListener('click', () => stopDirector(false));

  // Toggle Manual Mode
  document.getElementById('btn-manual-mode').addEventListener('click', () => {
    state.manualMode = !state.manualMode;
    if (state.manualMode) {
      if (director.active) stopDirector(true);
      systems.setActiveLabels(null);
    }
    controls.enabled = true;
    syncUI();
  });

  // --- Manual Mode Wiring ---
  document.querySelectorAll('.tab-btn').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.tab;
      ['run', 'strengths', 'weaknesses'].forEach((p) => {
        document.getElementById(`panel-${p}`).classList.toggle('hidden', p !== target);
      });
    });
  });

  document.querySelectorAll('.cam-btn').forEach((b) => b.addEventListener('click', () => focusCamera(b.dataset.cam)));
  document.getElementById('btn-reset-cam').addEventListener('click', () => focusCamera('overview'));
  document.getElementById('btn-xray').addEventListener('click', () => { state.xray = !state.xray; syncUI(); });
  document.getElementById('btn-labels').addEventListener('click', () => { state.labelsVisible = !state.labelsVisible; syncUI(); });

  document.getElementById('btn-toggle-run').addEventListener('click', () => {
    if (state.stoActive || state.atexExploded) resetAllStates();
    state.running = !state.running;
    syncUI();
  });

  document.getElementById('btn-feed-panel').addEventListener('click', () => {
    state.feeding = true; state.feedPhase = 0; state.pathProgress = 0;
    machine.cutGrooveGeo.setDrawRange(0, 0); machine.cutGlowGeo.setDrawRange(0, 0);
    focusCamera('infeed');
  });

  document.getElementById('btn-drill-mode').addEventListener('click', () => {
    state.drillMode = !state.drillMode;
    if (state.drillMode && !state.running) state.running = true;
    syncUI();
  });

  document.getElementById('btn-tool-change').addEventListener('click', () => {
    state.toolTargetAngle += Math.PI / 6;
    if (!state.xray) { state.xray = true; syncUI(); }
  });

  document.getElementById('btn-outfeed-panel').addEventListener('click', () => {
    state.outfeeding = true; state.outfeedPhase = 0; machine.outBoard.visible = true;
    focusCamera('hmi');
  });

  document.getElementById('btn-str-speed').addEventListener('click', () => {
    state.highlightSpeed = !state.highlightSpeed;
    if (state.highlightSpeed) { if (!state.running) state.running = true; focusCamera('gantry'); }
    syncUI();
  });

  document.getElementById('btn-str-vacuum').addEventListener('click', () => {
    state.highlightVacuum = !state.highlightVacuum;
    if (state.highlightVacuum) focusCamera('overview');
    syncUI();
  });

  document.getElementById('btn-str-sto').addEventListener('click', () => {
    focusCamera('overview'); triggerSTO(!state.stoActive);
  });

  document.getElementById('btn-clear-sto').addEventListener('click', () => {
    resetAllStates(); focusCamera('overview');
  });

  document.getElementById('btn-weak-surface').addEventListener('click', () => {
    state.attackSurface = !state.attackSurface;
    if (state.attackSurface) focusCamera('overview');
    syncUI();
  });

  document.getElementById('btn-weak-atex').addEventListener('click', () => {
    state.atexSabotage = !state.atexSabotage;
    state.atexTimer = 0; state.atexExploded = false; effects.resetExplosion();
    if (state.atexSabotage) {
      if (!state.running) state.running = true;
      state.stoActive = false; systems.operatorGroup.visible = false;
      focusCamera('overview');
    }
    syncUI();
  });

  document.getElementById('btn-def-iec').addEventListener('click', () => {
    state.iecShield = !state.iecShield;
    if (state.iecShield) focusCamera('cabinet');
    syncUI();
  });

  document.getElementById('btn-clear-risk').addEventListener('click', () => {
    resetAllStates(); focusCamera('overview');
  });

  // --- Raycast Clicks & Hotkeys ---
  const raycaster = new THREE.Raycaster();
  const downPos = new THREE.Vector2();
  renderer.domElement.addEventListener('pointerdown', (e) => downPos.set(e.clientX, e.clientY));
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (director.active) return;
    if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
    const ndc = new THREE.Vector2(
      (e.clientX / window.innerWidth) * 2 - 1,
      -(e.clientY / window.innerHeight) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(clickActions, false);
    if (hits.length > 0 && hits[0].object.userData.onClick) hits[0].object.userData.onClick();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'l' || e.key === 'L') { state.labelsVisible = !state.labelsVisible; syncUI(); }
    if (e.key === 'm' || e.key === 'M') { document.getElementById('btn-manual-mode').click(); }
    if (!director.active) {
      if (e.key === 'r' || e.key === 'R') focusCamera('overview');
      if (e.key === 'x' || e.key === 'X') { state.xray = !state.xray; syncUI(); }
      if (e.key === ' ') { e.preventDefault(); document.getElementById('btn-toggle-run').click(); }
    }
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // --- Animation Loop & Deterministic Offline Frame Renderer ---
  const urlParams = new URLSearchParams(window.location.search);
  const isClean = urlParams.get('clean') === '1' || urlParams.get('render') === '1';
  const isRender = urlParams.get('render') === '1';
  if (isClean) {
    document.body.classList.add('clean-mode');
  }

  const clock = new THREE.Clock();
  let simElapsed = 0;

  function stepFrame(dt, elapsed) {
    if (director.active) {
      stepDirector(dt);
    } else if (camTween) {
      camTween.t = Math.min(1, camTween.t + dt * 2.2);
      const ease = 1 - Math.pow(1 - camTween.t, 3);
      camera.position.lerpVectors(camTween.startPos, camTween.endPos, ease);
      controls.target.lerpVectors(camTween.startTarget, camTween.endTarget, ease);
      if (camTween.t >= 1) camTween = null;
    }
    controls.update();

    if (state.shakePower > 0.002) {
      camera.position.x += (Math.random() - 0.5) * state.shakePower;
      camera.position.y += (Math.random() - 0.5) * state.shakePower;
      state.shakePower *= Math.pow(0.05, dt);
    }

    const cutting = state.running && !state.stoActive && !state.atexExploded;

    if (cutting) {
      const spd = state.highlightSpeed ? 0.145 : 0.085;
      state.pathProgress += dt * spd;
      if (state.pathProgress >= 1) state.pathProgress = 0;

      const fIdx = state.pathProgress * (machine.sampledPath.length - 1);
      const i0 = Math.floor(fIdx);
      const i1 = Math.min(machine.sampledPath.length - 1, i0 + 1);
      const pos = new THREE.Vector3().lerpVectors(machine.sampledPath[i0], machine.sampledPath[i1], fIdx - i0);

      machine.gantryGroup.position.x = pos.x - 0.42;
      machine.carriageGroup.position.z = pos.z;
      machine.cutGrooveGeo.setDrawRange(0, i1 + 1);
      machine.cutGlowGeo.setDrawRange(0, i1 + 1);
      machine.spindleBit.rotation.y += dt * 55;

      const tDrillY = state.drillMode ? -0.36 - Math.abs(Math.sin(elapsed * 5)) * 0.08 : -0.06;
      machine.drillGroup.position.y += (tDrillY - machine.drillGroup.position.y) * Math.min(1, dt * 10);
      const tSpindleY = state.drillMode ? 0.04 : -0.32;
      machine.spindleGroup.position.y += (tSpindleY - machine.spindleGroup.position.y) * Math.min(1, dt * 10);

      machine.updateInternalHose();
      systems.updateAtexHoses();
      if (Math.floor(state.pathProgress * 40) !== Math.floor((state.pathProgress - dt * spd) * 40)) {
        systems.drawHmiScreen();
      }
    } else {
      machine.spindleGroup.position.y += (-0.14 - machine.spindleGroup.position.y) * Math.min(1, dt * 6);
      machine.drillGroup.position.y += (-0.06 - machine.drillGroup.position.y) * Math.min(1, dt * 6);
    }

    if (state.feeding) {
      state.feedPhase += dt * 0.42;
      const p = state.feedPhase;
      if (p < 0.28) {
        const k = p / 0.28;
        machine.loaderArmGroup.position.x = -0.6 + k * 0.6;
        machine.cupHeadGroup.position.y = -0.78 - Math.sin(k * Math.PI) * 0.42;
        machine.updateLoaderPistons();
        machine.stampLaser.visible = true;
        machine.stampLaser.position.z = -0.7 + Math.sin(k * Math.PI * 3) * 0.55;
      } else if (p < 0.85) {
        machine.stampLaser.visible = false;
        const k = (p - 0.28) / 0.57;
        machine.carriedBoard.visible = true;
        machine.carriedBoard.position.y = 0.88 + Math.sin(k * Math.PI) * 0.35;
        machine.carriedBoard.position.x = k * 3.8;
        machine.loaderArmGroup.position.x = k * 3.8;
        machine.cupHeadGroup.position.y = -0.78 - Math.sin(k * Math.PI) * 0.1;
        machine.updateLoaderPistons();
      } else if (p < 1.0) {
        machine.carriedBoard.visible = false;
        machine.activePanel.visible = true;
        const k = (p - 0.85) / 0.15;
        machine.loaderArmGroup.position.x = 3.8 * (1 - k) - 0.6 * k;
        machine.cupHeadGroup.position.y = -0.78;
        machine.updateLoaderPistons();
      } else {
        state.feeding = false;
        machine.loaderArmGroup.position.set(-0.6, 2.15, 0);
        machine.cupHeadGroup.position.y = -0.78;
        machine.updateLoaderPistons();
      }
    }

    if (state.outfeeding) {
      state.outfeedPhase += dt * 0.44;
      const k = Math.min(1, state.outfeedPhase);
      machine.pushSweeper.visible = k < 0.45;
      if (k < 0.45) {
        machine.gantryGroup.position.x = -0.5 + (k / 0.45) * 2.5;
        systems.updateAtexHoses();
      }
      machine.outBoard.position.x = -2.2 + k * 2.85;
      machine.beltTex.offset.x -= dt * 0.35;
      const hitSensor = k >= 0.92;
      machine.optSensorMat.emissive.setHex(hitSensor ? 0x10b981 : 0xef4444);
      machine.optBeamMat.color.setHex(hitSensor ? 0x10b981 : 0xef4444);
      if (state.outfeedPhase >= 1) {
        state.outfeeding = false;
        machine.pushSweeper.visible = false;
      }
    }

    machine.toolCarousel.rotation.y += (state.toolTargetAngle - machine.toolCarousel.rotation.y) * Math.min(1, dt * 8);

    machine.speedTrailMat.emissiveIntensity = state.highlightSpeed && cutting ? 1.0 : 0.1;
    machine.railPulses.forEach((rp) => {
      rp.mesh.visible = state.highlightSpeed && cutting;
      if (!rp.mesh.visible) return;
      rp.phase = (rp.phase + dt * 1.4) % 1;
      rp.mesh.position.x = -2.5 + rp.phase * 5.0;
    });

    if (state.stoActive) {
      state.operatorWalkT = Math.min(1, state.operatorWalkT + dt * 2.6);
      systems.operatorGroup.position.z = 2.85 - state.operatorWalkT * 0.65;
      machine.stoBeacon.scale.setScalar(1 + Math.sin(elapsed * 8) * 0.1);
    }

    effects.update(dt, elapsed, state, syncUI);
    renderer.render(scene, camera);
  }

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();
    stepFrame(dt, elapsed);
  }

  syncUI();
  if (isRender) {
    const port = urlParams.get('port');
    const fps = 30;
    const totalFrames = Math.ceil(120.62 * fps);
    startDirector('all');
    (async function runDeterministicCapture() {
      for (let f = 0; f < totalFrames; f++) {
        simElapsed += 1 / fps;
        stepFrame(1 / fps, simElapsed);
        const blob = await new Promise((res) => renderer.domElement.toBlob(res, 'image/jpeg', 0.92));
        await fetch(`http://127.0.0.1:${port}/frame`, { method: 'POST', body: blob });
      }
      await fetch(`http://127.0.0.1:${port}/done`, { method: 'POST' });
    })();
  } else {
    if (isClean) startDirector('all');
    animate();
  }
})();
