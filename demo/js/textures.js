// Procedural textures, industrial module nameplates, and crisp 3D sprite labels
window.AES = window.AES || {};

AES.tex = (function () {
  function makeGantryFrontTexture() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 384;
    const g = c.getContext('2d');
    g.fillStyle = '#e6eaef';
    g.fillRect(0, 0, 1024, 384);

    // 4 blue PPE circles top-left
    [76, 104, 132, 160].forEach((x) => {
      g.fillStyle = '#1d4ed8';
      g.beginPath(); g.arc(x, 38, 10, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(x, 38, 4, 0, Math.PI * 2); g.fill();
    });

    // Stepped black accent stripe
    g.strokeStyle = '#181c22';
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(40, 148); g.lineTo(295, 148); g.lineTo(325, 178); g.lineTo(950, 178);
    g.stroke();

    // Inner recessed arch
    g.fillStyle = '#14181f';
    g.fillRect(280, 196, 520, 188);

    g.fillStyle = '#ffffff';
    g.font = 'italic 900 22px Segoe UI, sans-serif';
    g.fillText('///AES', 310, 232);

    g.fillStyle = '#06b6d4';
    g.fillRect(625, 160, 130, 30);
    g.fillStyle = '#ffffff';
    g.font = 'bold 16px Segoe UI, sans-serif';
    g.fillText('EXTREME', 636, 180);
    g.fillStyle = '#0f172a';
    g.font = 'bold 11px Segoe UI, sans-serif';
    g.fillText('ULTRA', 668, 198);

    g.fillStyle = '#181c22';
    g.font = 'bold 20px Segoe UI, sans-serif';
    g.fillText('2136', 935, 172);
    g.font = 'bold 26px Segoe UI, sans-serif';
    g.fillText('+Y', 178, 322);

    [[268, 240], [812, 240], [185, 348]].forEach(([tx, ty]) => {
      g.fillStyle = '#facc15';
      g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx - 11, ty + 20); g.lineTo(tx + 11, ty + 20); g.closePath(); g.fill();
      g.strokeStyle = '#111827'; g.lineWidth = 2; g.stroke();
    });

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function makeOutfeedSideTexture() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#1b2026';
    g.fillRect(0, 0, 1024, 256);

    g.fillStyle = '#e5e9ee';
    g.beginPath();
    g.moveTo(0, 18); g.lineTo(1000, 18); g.lineTo(1024, 72); g.lineTo(750, 72);
    g.lineTo(715, 130); g.lineTo(260, 130); g.lineTo(210, 78); g.lineTo(0, 78);
    g.closePath(); g.fill();

    g.fillStyle = '#181c22';
    g.fillRect(20, 48, 360, 10);
    g.font = 'bold 48px Segoe UI, sans-serif';
    g.fillText('2136', 395, 76);
    g.fillRect(530, 48, 440, 10);

    g.fillStyle = '#e5e9ee';
    g.fillRect(790, 130, 110, 95);
    g.strokeStyle = '#64748b'; g.lineWidth = 3;
    g.strokeRect(790, 130, 110, 95);
    return new THREE.CanvasTexture(c);
  }

  function makeDustyBeltTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const g = c.getContext('2d');
    g.fillStyle = '#252a32';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = `rgba(214, 174, 120, ${0.04 + Math.random() * 0.12})`;
      g.fillRect(Math.random() * 512, Math.random() * 512, 18 + Math.random() * 90, 2 + Math.random() * 6);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  function makeHazardTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#facc15'; g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#111827';
    for (let x = -64; x < 320; x += 36) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 18, 0); g.lineTo(x + 42, 64); g.lineTo(x + 24, 64); g.closePath(); g.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(6, 1);
    return tex;
  }

  function makeLabeledBoardTexture(withCutLines) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = '#d6a875'; g.fillRect(0, 0, 512, 256);
    g.fillStyle = 'rgba(130, 85, 45, 0.08)';
    for (let y = 0; y < 256; y += 6) g.fillRect(0, y, 512, 2);

    if (withCutLines) {
      g.strokeStyle = '#2d1a0b'; g.lineWidth = 5;
      g.strokeRect(24, 24, 140, 208);
      g.strokeRect(178, 24, 145, 112);
      g.strokeRect(178, 148, 145, 84);
      g.strokeRect(338, 24, 150, 208);
    }

    [[55, 55], [95, 175], [225, 65], [225, 180], [385, 70], [410, 175]].forEach(([lx, ly]) => {
      g.fillStyle = '#f8fafc'; g.fillRect(lx, ly, 28, 15);
      g.fillStyle = '#1e293b';
      for (let b = 3; b < 24; b += 3) g.fillRect(lx + b, ly + 3, 1.5, 9);
    });
    return new THREE.CanvasTexture(c);
  }

  function makeBaseAesLogoTexture() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = '#dce1e7'; g.fillRect(0, 0, 1024, 160);
    g.fillStyle = '#06b6d4'; g.font = 'italic 900 54px Segoe UI, sans-serif'; g.fillText('///AES', 75, 102);
    g.fillStyle = '#181c22'; g.font = 'bold 34px Segoe UI, sans-serif'; g.fillText('EXTREME', 745, 84);
    g.font = 'bold 22px Segoe UI, sans-serif'; g.fillText('ULTRA', 815, 114);
    return new THREE.CanvasTexture(c);
  }

  function makeModulePlateTexture(title, subtitle, bgColor, accentColor) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = bgColor || '#1e293b';
    g.fillRect(0, 0, 512, 160);

    // Accent bar on left + top status strip
    g.fillStyle = accentColor || '#38bdf8';
    g.fillRect(0, 0, 18, 160);
    g.fillRect(0, 0, 512, 8);

    // RJ45/Status LED dots on right
    [435, 460, 485].forEach((lx, i) => {
      g.fillStyle = i === 0 ? '#22c55e' : accentColor;
      g.beginPath(); g.arc(lx, 36, 7, 0, Math.PI * 2); g.fill();
    });

    g.fillStyle = '#f8fafc';
    g.font = 'bold 34px Segoe UI, sans-serif';
    g.fillText(title, 36, 74);

    g.fillStyle = '#cbd5e1';
    g.font = 'bold 22px Segoe UI, sans-serif';
    g.fillText(subtitle, 36, 118);

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function makeLabelSprite(text, bgColor, borderColor, scaleW) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 96;
    const g = c.getContext('2d');

    const r = 24;
    g.fillStyle = bgColor || 'rgba(12, 18, 29, 0.9)';
    g.strokeStyle = borderColor || '#22d3ee';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(r + 6, 10);
    g.lineTo(506 - r, 10);
    g.quadraticCurveTo(506, 10, 506, 10 + r);
    g.lineTo(506, 86 - r);
    g.quadraticCurveTo(506, 86, 506 - r, 86);
    g.lineTo(r + 6, 86);
    g.quadraticCurveTo(6, 86, 6, 86 - r);
    g.lineTo(6, 10 + r);
    g.quadraticCurveTo(6, 10, r + 6, 10);
    g.closePath();
    g.fill();
    g.stroke();

    g.fillStyle = '#f8fafc';
    g.font = 'bold 32px Segoe UI, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 256, 49);

    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
    const sp = new THREE.Sprite(mat);
    const w = scaleW || 1.65;
    sp.scale.set(w, w * (96 / 512), 1);
    sp.renderOrder = 25;
    return sp;
  }

  return {
    makeGantryFrontTexture,
    makeOutfeedSideTexture,
    makeDustyBeltTexture,
    makeHazardTexture,
    makeLabeledBoardTexture,
    makeBaseAesLogoTexture,
    makeModulePlateTexture,
    makeLabelSprite,
  };
})();
