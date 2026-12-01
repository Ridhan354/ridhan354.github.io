import * as THREE from 'three';

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smoothstep = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

const PHASE_TARGETS = [0, 0.5, 1];
const FRAME_INTERVAL = 1000 / 28;

function createRenderer(host) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'low-power'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.4));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.42;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);
  return renderer;
}

function makeRing(radius, y, color, opacity, parent) {
  const segments = 128;
  const points = Array.from({ length: segments + 1 }, (_, i) => {
    const angle = (i / segments) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
  });
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  );
  parent.add(line);
  return line;
}

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
}

function makeCanvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

function createEuroOfficeTexture() {
  return makeCanvasTexture(512, 384, (ctx, w, h) => {
    // Dark slate editor chrome
    ctx.fillStyle = '#141c15';
    ctx.fillRect(0, 0, w, h);

    // Top title bar
    ctx.fillStyle = '#1c271d';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#2d3f2d';
    ctx.fillRect(0, 45, w, 2);

    // Window dots
    ['#c1f779', '#6fd4cf', '#5a6e54'].forEach((color, idx) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(22 + idx * 18, 23, 5, 0, Math.PI * 2);
      ctx.fill();
    });

    // App title
    ctx.fillStyle = '#eef4e8';
    ctx.font = '600 17px Space, DM, system-ui, sans-serif';
    ctx.fillText('EURO OFFICE', 82, 29);

    ctx.fillStyle = '#8fa889';
    ctx.font = '500 13px DM, system-ui, sans-serif';
    ctx.fillText('· Infrastructure-Plan.odt', 202, 29);

    // Saved badge
    ctx.fillStyle = '#243a1f';
    ctx.strokeStyle = '#6ea847';
    ctx.lineWidth = 1.5;
    drawRoundRect(ctx, w - 118, 12, 102, 22, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c1f779';
    ctx.font = '600 11px Space, system-ui, sans-serif';
    ctx.fillText('SYNCED · NC', w - 104, 27);

    // Formatting toolbar
    ctx.fillStyle = '#19221a';
    ctx.fillRect(0, 47, w, 38);
    ctx.fillStyle = '#283629';
    ctx.fillRect(0, 84, w, 1.5);

    const tools = ['B', 'I', 'U', 'H1', '≡', '•'];
    tools.forEach((label, idx) => {
      const tx = 18 + idx * 42;
      ctx.fillStyle = idx === 0 ? '#2b3e24' : '#202b21';
      ctx.strokeStyle = idx === 0 ? '#79b24e' : '#354534';
      ctx.lineWidth = 1;
      drawRoundRect(ctx, tx, 54, 34, 24, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = idx === 0 ? '#c1f779' : '#c3d0bc';
      ctx.font = `${idx === 0 ? '700' : '500'} 13px DM, system-ui, sans-serif`;
      ctx.fillText(label, tx + (label.length > 1 ? 8 : 12), 70);
    });

    // Share pill on toolbar right
    ctx.fillStyle = '#c1f779';
    drawRoundRect(ctx, w - 94, 54, 78, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#131d10';
    ctx.font = '700 11px Space, system-ui, sans-serif';
    ctx.fillText('COLLAB', w - 77, 70);

    // Document canvas workspace background
    ctx.fillStyle = '#121913';
    ctx.fillRect(0, 86, w, h - 86);

    // Raised document sheet
    ctx.fillStyle = '#e7efe2';
    drawRoundRect(ctx, 42, 102, w - 84, h - 118, 6);
    ctx.fill();

    // Document header stripe & title
    ctx.fillStyle = '#213a27';
    ctx.fillRect(66, 124, 152, 10);
    ctx.fillStyle = '#4e9b93';
    ctx.fillRect(226, 124, 62, 10);

    // Paragraph lines (readable editorial document structure)
    ctx.fillStyle = '#4f6250';
    const lines = [
      [66, 152, 346],
      [66, 170, 318],
      [66, 188, 286],
      [66, 224, 340],
      [66, 242, 294]
    ];
    lines.forEach(([x, y, len]) => {
      ctx.fillRect(x, y, len, 7);
    });

    // Highlighted collaborative edit strip
    ctx.fillStyle = '#d3f2a6';
    ctx.fillRect(64, 266, 244, 24);
    ctx.fillStyle = '#294022';
    ctx.fillRect(72, 275, 140, 7);

    // Collaborator pill tag
    ctx.fillStyle = '#2a8580';
    drawRoundRect(ctx, 316, 266, 86, 24, 4);
    ctx.fill();
    ctx.fillStyle = '#e9fffd';
    ctx.font = '600 11px Space, system-ui, sans-serif';
    ctx.fillText('EDITING', 332, 282);

    // Lower notes / bullet lines
    ctx.fillStyle = '#6c7f6c';
    ctx.fillRect(66, 312, 232, 6);
    ctx.fillRect(66, 328, 186, 6);
  });
}

function createNextcloudTalkTexture() {
  return makeCanvasTexture(512, 384, (ctx, w, h) => {
    // Deep slate-teal conference window
    ctx.fillStyle = '#11191a';
    ctx.fillRect(0, 0, w, h);

    // Top bar
    ctx.fillStyle = '#182426';
    ctx.fillRect(0, 0, w, 46);
    ctx.fillStyle = '#284245';
    ctx.fillRect(0, 45, w, 2);

    // Live indicator dot
    ctx.fillStyle = '#c1f779';
    ctx.beginPath();
    ctx.arc(24, 23, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#eef7f4';
    ctx.font = '600 17px Space, DM, system-ui, sans-serif';
    ctx.fillText('NEXTCLOUD TALK', 40, 29);

    // On-premises pill
    ctx.fillStyle = '#1d373b';
    ctx.strokeStyle = '#5ebcc2';
    ctx.lineWidth = 1.5;
    drawRoundRect(ctx, w - 134, 12, 118, 22, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8ee4eb';
    ctx.font = '600 11px Space, system-ui, sans-serif';
    ctx.fillText('ON-PREM CALL', w - 122, 27);

    // 2x2 participant video grid
    const participants = [
      { label: 'SYS-ENG', accent: '#c1f779', bg: '#1b2b20', speaking: true },
      { label: 'NET-OPS', accent: '#76d8d2', bg: '#18272a', speaking: false },
      { label: 'INFRA', accent: '#9cc48a', bg: '#1a2520', speaking: false },
      { label: 'TEAM', accent: '#80c6e0', bg: '#172329', speaking: false }
    ];
    const padX = 20, padY = 58, gap = 12;
    const tileW = (w - padX * 2 - gap) / 2;
    const tileH = 114;

    participants.forEach((p, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = padX + col * (tileW + gap);
      const y = padY + row * (tileH + gap);

      ctx.fillStyle = p.bg;
      ctx.strokeStyle = p.speaking ? '#c1f779' : '#314948';
      ctx.lineWidth = p.speaking ? 2.5 : 1.2;
      drawRoundRect(ctx, x, y, tileW, tileH, 8);
      ctx.fill();
      ctx.stroke();

      // Avatar circle + shoulders silhouette
      const cx = x + tileW / 2;
      const cy = y + 48;
      ctx.fillStyle = '#243834';
      ctx.beginPath();
      ctx.arc(cx, cy, 26, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.arc(cx, cy - 6, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy + 16, 15, Math.PI, 0);
      ctx.fill();

      // Nameplate
      ctx.fillStyle = '#101817cc';
      drawRoundRect(ctx, x + 10, y + tileH - 26, 80, 18, 4);
      ctx.fill();
      ctx.fillStyle = p.speaking ? '#c1f779' : '#cfe0d8';
      ctx.font = '600 10px Space, system-ui, sans-serif';
      ctx.fillText(p.label, x + 18, y + tileH - 13);

      // Active speaker badge
      if (p.speaking) {
        ctx.fillStyle = '#c1f779';
        ctx.fillRect(x + tileW - 28, y + 12, 4, 12);
        ctx.fillRect(x + tileW - 21, y + 8, 4, 16);
        ctx.fillRect(x + tileW - 14, y + 14, 4, 10);
      }
    });

    // Bottom conference control dock
    ctx.fillStyle = '#162122';
    drawRoundRect(ctx, 86, h - 64, w - 172, 46, 23);
    ctx.fill();
    ctx.strokeStyle = '#334d4d';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const controls = [
      { label: 'MIC', bg: '#253924', fg: '#c1f779', border: '#6ea847' },
      { label: 'CAM', bg: '#1d363a', fg: '#82dde6', border: '#4e9ba5' },
      { label: 'DOC', bg: '#213128', fg: '#cde0c6', border: '#4a6650' },
      { label: 'END', bg: '#5e2b29', fg: '#ffd7d1', border: '#b85b52' }
    ];
    controls.forEach((ctrl, idx) => {
      const bx = 104 + idx * 80;
      const by = h - 55;
      ctx.fillStyle = ctrl.bg;
      ctx.strokeStyle = ctrl.border;
      ctx.lineWidth = 1.2;
      drawRoundRect(ctx, bx, by, 64, 28, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ctrl.fg;
      ctx.font = '700 11px Space, system-ui, sans-serif';
      ctx.fillText(ctrl.label, bx + 18, by + 18);
    });
  });
}

function createNextcloudScene(host) {
  const renderer = createRenderer(host);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(5.2, 3.2, 7.2);

  scene.add(new THREE.AmbientLight('#a9be92', 1.25));
  const key = new THREE.DirectionalLight('#e6ffd6', 3.9);
  key.position.set(4.5, 8.5, 5.5);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#b4f46a', 3.0);
  rim.position.set(-5.5, 4.2, -3.5);
  scene.add(rim);
  const tealFill = new THREE.DirectionalLight('#6fd4cf', 2.2);
  tealFill.position.set(-2.5, 1.8, 5.0);
  scene.add(tealFill);
  const glow = new THREE.PointLight('#bdff76', 7.5, 9);
  glow.position.set(0, 0.4, 2.8);
  scene.add(glow);

  const world = new THREE.Group();
  scene.add(world);

  const matBody = new THREE.MeshStandardMaterial({ color: '#222c20', metalness: 0.72, roughness: 0.36 });
  const matDark = new THREE.MeshStandardMaterial({ color: '#10160f', metalness: 0.55, roughness: 0.55 });
  const matEdge = new THREE.MeshStandardMaterial({ color: '#6f8455', metalness: 0.74, roughness: 0.28 });
  const matFront = new THREE.MeshStandardMaterial({ color: '#2e3b29', metalness: 0.68, roughness: 0.34 });
  const matSlot = new THREE.MeshStandardMaterial({ color: '#0d140c', metalness: 0.25, roughness: 0.8 });
  const matLime = new THREE.MeshStandardMaterial({ color: '#c1f779', emissive: '#88cb3d', emissiveIntensity: 1.5, roughness: 0.24 });
  const matTeal = new THREE.MeshStandardMaterial({ color: '#8de5df', emissive: '#359c97', emissiveIntensity: 1.25, roughness: 0.28 });
  const matGlass = new THREE.MeshStandardMaterial({
    color: '#88a86a',
    transparent: true,
    opacity: 0.14,
    metalness: 0.65,
    roughness: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const matTileFace = new THREE.MeshStandardMaterial({ color: '#1a261c', metalness: 0.55, roughness: 0.38 });
  const matPanelFrame = new THREE.MeshStandardMaterial({ color: '#1b241c', metalness: 0.68, roughness: 0.32 });
  const matTalkFrame = new THREE.MeshStandardMaterial({ color: '#182426', metalness: 0.68, roughness: 0.32 });
  const matEndCall = new THREE.MeshStandardMaterial({ color: '#e27d6f', emissive: '#8f342a', emissiveIntensity: 0.9, roughness: 0.35 });

  const boxCache = new Map();
  function box(w, h, d, material, x, y, z, parent = world) {
    const keyName = `${w},${h},${d}`;
    if (!boxCache.has(keyName)) boxCache.set(keyName, new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(boxCache.get(keyName), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  // Architectural base platform and routing traces anchored under the vault.
  const vaultCluster = new THREE.Group();
  world.add(vaultCluster);

  const baseOuter = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.35, 0.14, 64), matDark);
  baseOuter.position.y = -1.48;
  vaultCluster.add(baseOuter);
  const baseInner = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.1, 0.09, 64), matBody);
  baseInner.position.y = -1.36;
  vaultCluster.add(baseInner);
  makeRing(2.12, -1.3, '#b5ef6d', 0.58, vaultCluster);
  makeRing(1.78, -1.3, '#63c7c0', 0.34, vaultCluster);
  makeRing(2.68, -1.52, '#6f874f', 0.24, vaultCluster);

  // Storage vault chassis.
  const vault = new THREE.Group();
  vault.position.y = -0.05;
  vaultCluster.add(vault);
  box(2.38, 2.42, 1.55, matBody, 0, 0, -0.18, vault);
  box(2.12, 2.16, 0.08, matDark, 0, 0, 0.57, vault);
  box(2.5, 0.12, 1.72, matEdge, 0, 1.24, -0.14, vault);
  box(2.5, 0.12, 1.72, matEdge, 0, -1.24, -0.14, vault);
  box(0.11, 2.44, 0.16, matEdge, -1.16, 0, 0.61, vault);
  box(0.11, 2.44, 0.16, matEdge, 1.16, 0, 0.61, vault);
  box(2.08, 0.04, 0.04, matLime, 0, 1.12, 0.64, vault);
  // Translucent side inset & cooling louvers.
  box(0.03, 1.96, 1.18, matGlass, 1.21, 0, -0.16, vault);
  for (let i = 0; i < 10; i++) {
    box(0.04, 0.02, 0.84, matEdge, 1.22, -0.78 + i * 0.17, -0.16, vault);
  }

  // Iconic three connected Nextcloud rings mounted above the vault.
  const cloudEmblem = new THREE.Group();
  cloudEmblem.position.set(0, 1.78, 0.12);
  vault.add(cloudEmblem);
  const centerRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.088, 16, 48), matLime);
  const leftRing = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.07, 16, 40), matTeal);
  leftRing.position.x = -0.62;
  const rightRing = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.07, 16, 40), matTeal);
  rightRing.position.x = 0.62;
  cloudEmblem.add(centerRing, leftRing, rightRing);
  box(0.045, 0.24, 0.045, matEdge, -0.34, -0.36, 0, cloudEmblem);
  box(0.045, 0.24, 0.045, matEdge, 0.34, -0.36, 0, cloudEmblem);

  // Three extending drive drawers.
  const drawers = [];
  const leds = [];
  const drawerYs = [0.64, 0.0, -0.64];
  drawerYs.forEach((y, index) => {
    const drawer = new THREE.Group();
    drawer.position.set(0, y, 0);
    vault.add(drawer);
    drawers.push(drawer);

    box(2.02, 0.5, 1.18, matFront, 0, 0, 0.04, drawer);
    box(2.06, 0.54, 0.1, matFront, 0, 0, 0.64, drawer);
    box(0.06, 0.34, 0.14, matEdge, -0.94, 0, 0.72, drawer);
    box(0.06, 0.34, 0.14, matEdge, 0.94, 0, 0.72, drawer);
    box(0.04, 0.08, 1.24, matEdge, -1.02, -0.18, 0.04, drawer);
    box(0.04, 0.08, 1.24, matEdge, 1.02, -0.18, 0.04, drawer);

    for (let bay = 0; bay < 4; bay++) {
      const bx = -0.63 + bay * 0.36;
      box(0.3, 0.32, 0.03, matSlot, bx, 0, 0.7, drawer);
      box(0.22, 0.025, 0.04, matEdge, bx, -0.1, 0.71, drawer);
      box(0.28, 0.05, 0.92, bay % 2 === 0 ? matDark : matBody, bx, 0.23, 0.02, drawer);
      box(0.24, 0.015, 0.78, index === 1 ? matTeal : matLime, bx, 0.26, 0.02, drawer);
    }

    const ledMat = (index % 2 === 0 ? matLime : matTeal).clone();
    const diode = box(0.055, 0.055, 0.03, ledMat, 0.78, 0.09, 0.71, drawer);
    leds.push(diode);
    box(0.12, 0.025, 0.03, matEdge, 0.76, -0.08, 0.71, drawer);
  });

  // Compact synced file tiles flanking the vault without cluttering the collaboration panels.
  const tileSpecs = [
    { end: new THREE.Vector3(-2.1, 0.45, 0.85), rot: new THREE.Euler(0.06, 0.4, 0.04), accent: matLime },
    { end: new THREE.Vector3(-1.9, -0.65, 1.2), rot: new THREE.Euler(-0.05, 0.35, -0.04), accent: matTeal }
  ];
  const tiles = [];
  tileSpecs.forEach(spec => {
    const tile = new THREE.Group();
    const start = new THREE.Vector3(spec.end.x * 0.25, spec.end.y * 0.28, 0.45);
    tile.position.copy(start);
    vaultCluster.add(tile);

    box(0.56, 0.7, 0.04, matTileFace, 0, 0, 0, tile);
    box(0.58, 0.72, 0.018, matEdge, 0, 0, -0.018, tile);
    box(0.38, 0.048, 0.026, spec.accent, -0.03, 0.22, 0.025, tile);
    box(0.36, 0.024, 0.022, matEdge, -0.04, 0.07, 0.025, tile);
    box(0.28, 0.024, 0.022, matEdge, -0.08, -0.04, 0.025, tile);
    box(0.32, 0.024, 0.022, matEdge, -0.06, -0.15, 0.025, tile);

    tiles.push({ group: tile, start, end: spec.end, rot: spec.rot });
  });

  // Stage 2: Euro Office 3D collaborative document editor panel.
  const euroOffice = new THREE.Group();
  euroOffice.name = 'euro-office-editor';
  world.add(euroOffice);

  const officeW = 2.52;
  const officeH = 1.88;
  box(officeW + 0.14, officeH + 0.14, 0.1, matPanelFrame, 0, 0, -0.06, euroOffice);
  // Crisp perimeter bezel trim
  box(officeW + 0.18, 0.045, 0.12, matEdge, 0, officeH / 2 + 0.07, -0.04, euroOffice);
  box(officeW + 0.18, 0.045, 0.12, matEdge, 0, -officeH / 2 - 0.07, -0.04, euroOffice);
  box(0.045, officeH + 0.14, 0.12, matEdge, -officeW / 2 - 0.07, 0, -0.04, euroOffice);
  box(0.045, officeH + 0.14, 0.12, matEdge, officeW / 2 + 0.07, 0, -0.04, euroOffice);
  // Top glowing lime accent bar
  box(1.1, 0.03, 0.04, matLime, -0.4, officeH / 2 + 0.095, 0.01, euroOffice);

  const officeScreenMat = new THREE.MeshBasicMaterial({ map: createEuroOfficeTexture() });
  const officeScreen = new THREE.Mesh(new THREE.PlaneGeometry(officeW, officeH), officeScreenMat);
  officeScreen.position.z = 0.005;
  euroOffice.add(officeScreen);

  // Tactile 3D toolbar indicator studs protruding slightly from the top bar.
  for (let i = 0; i < 4; i++) {
    box(0.14, 0.04, 0.03, i === 0 ? matLime : matTeal, -0.98 + i * 0.21, 0.61, 0.02, euroOffice);
  }
  // 3D writing cursor and animated typing bar over the document sheet's highlighted row.
  const typingBar = box(0.38, 0.042, 0.025, matLime, -0.06, -0.42, 0.022, euroOffice);
  const typingCursorMat = matLime.clone();
  const typingCursor = box(0.026, 0.115, 0.035, typingCursorMat, 0.16, -0.42, 0.03, euroOffice);

  // Curved glowing connections from the Nextcloud vault to Euro Office (focus & docked).
  const officeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.1, 0.5, 0.05),
    new THREE.Vector3(-0.15, 0.95, 0.55),
    new THREE.Vector3(0.65, 0.45, 0.85)
  ]);
  const officeLinkMat = new THREE.MeshBasicMaterial({ color: '#b4f46a', transparent: true, opacity: 0 });
  const officeLink = new THREE.Mesh(new THREE.TubeGeometry(officeCurve, 26, 0.018, 6, false), officeLinkMat);
  world.add(officeLink);
  const officeDockedCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.55, 0.72, -0.22),
    new THREE.Vector3(-0.98, 1.38, -0.02),
    new THREE.Vector3(-0.35, 1.48, 0.1)
  ]);
  const officeDockedLinkMat = new THREE.MeshBasicMaterial({ color: '#b4f46a', transparent: true, opacity: 0 });
  const officeDockedLink = new THREE.Mesh(new THREE.TubeGeometry(officeDockedCurve, 24, 0.016, 6, false), officeDockedLinkMat);
  world.add(officeDockedLink);
  const officePulse = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), matLime);
  officePulse.position.copy(officeCurve.getPoint(0.25));
  officePulse.visible = false;
  world.add(officePulse);

  // Stage 3: Nextcloud Talk 3D on-premises meeting panel.
  const nextcloudTalk = new THREE.Group();
  nextcloudTalk.name = 'nextcloud-talk-meeting';
  world.add(nextcloudTalk);

  const talkW = 2.6;
  const talkH = 1.94;
  box(talkW + 0.14, talkH + 0.14, 0.1, matTalkFrame, 0, 0, -0.06, nextcloudTalk);
  box(talkW + 0.18, 0.045, 0.12, matTeal, 0, talkH / 2 + 0.07, -0.04, nextcloudTalk);
  box(talkW + 0.18, 0.045, 0.12, matEdge, 0, -talkH / 2 - 0.07, -0.04, nextcloudTalk);
  box(0.045, talkH + 0.14, 0.12, matEdge, -talkW / 2 - 0.07, 0, -0.04, nextcloudTalk);
  box(0.045, talkH + 0.14, 0.12, matEdge, talkW / 2 + 0.07, 0, -0.04, nextcloudTalk);

  const talkScreenMat = new THREE.MeshBasicMaterial({ map: createNextcloudTalkTexture() });
  const talkScreen = new THREE.Mesh(new THREE.PlaneGeometry(talkW, talkH), talkScreenMat);
  talkScreen.position.z = 0.005;
  nextcloudTalk.add(talkScreen);

  // Raised 3D active-speaker glowing perimeter frame around the top-left participant tile.
  const speakerRingMat = matLime.clone();
  const speakerRing = new THREE.Group();
  speakerRing.position.set(-0.62, 0.38, 0.025);
  nextcloudTalk.add(speakerRing);
  box(1.16, 0.028, 0.025, speakerRingMat, 0, 0.29, 0, speakerRing);
  box(1.16, 0.028, 0.025, speakerRingMat, 0, -0.29, 0, speakerRing);
  box(0.028, 0.6, 0.025, speakerRingMat, -0.57, 0, 0, speakerRing);
  box(0.028, 0.6, 0.025, speakerRingMat, 0.57, 0, 0, speakerRing);

  // Animated 3D audio equalizer bars on the active speaker tile.
  const eqBars = [];
  for (let b = 0; b < 3; b++) {
    const bar = box(0.028, 0.11, 0.028, matLime, -0.2 + b * 0.048, 0.55, 0.032, nextcloudTalk);
    eqBars.push(bar);
  }

  // Physical 3D call control buttons protruding slightly along the bottom dock (mic, cam, share, end).
  const talkButtons = [matLime, matTeal, matEdge, matEndCall];
  talkButtons.forEach((mat, idx) => {
    box(0.28, 0.09, 0.035, mat, -0.6 + idx * 0.4, -0.76, 0.026, nextcloudTalk);
  });

  // Curved glowing connection from the Nextcloud vault to Nextcloud Talk.
  const talkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.35, -0.15, 0.05),
    new THREE.Vector3(-0.15, -0.55, 0.72),
    new THREE.Vector3(0.68, -0.15, 0.92)
  ]);
  const talkLinkMat = new THREE.MeshBasicMaterial({ color: '#6ed9d4', transparent: true, opacity: 0 });
  const talkLink = new THREE.Mesh(new THREE.TubeGeometry(talkCurve, 26, 0.018, 6, false), talkLinkMat);
  world.add(talkLink);
  const talkPulse = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), matTeal);
  talkPulse.position.copy(talkCurve.getPoint(0.6));
  talkPulse.visible = false;
  world.add(talkPulse);

  const target = new THREE.Vector3(0, 0.18, 0.2);
  const officePos = new THREE.Vector3();
  const officeStartPos = new THREE.Vector3(0.15, 0.25, 0.35);
  const officeFocusPos = new THREE.Vector3(1.36, 0.28, 1.02);
  const officeDockedPos = new THREE.Vector3(-0.12, 1.56, 0.16);
  const talkStartPos = new THREE.Vector3(0.25, -0.1, 0.35);
  const talkFocusPos = new THREE.Vector3(1.44, -0.06, 0.95);

  function applyProgress(progress, time, animateAmbient) {
    const drawerOpen = smoothstep(0.08, 0.46, progress);
    const officeReveal = smoothstep(0.18, 0.48, progress);
    const talkReveal = smoothstep(0.58, 0.88, progress);

    // Extend storage drawers smoothly across Stage 1 -> Stage 2 and keep open.
    drawers.forEach((drawer, i) => {
      const localOpen = smoothstep(0.06 + i * 0.06, 0.42 + i * 0.07, progress);
      drawer.position.z = localOpen * (0.95 + (2 - i) * 0.16);
    });

    // Shift & scale the vault smoothly left as collaboration panels join so all 3 stages fit cleanly.
    vaultCluster.position.x = -officeReveal * 1.18 - talkReveal * 0.58;
    vaultCluster.position.y = -talkReveal * 0.26;
    vaultCluster.position.z = -talkReveal * 0.38;
    vaultCluster.scale.setScalar(1 - officeReveal * 0.12 - talkReveal * 0.1);

    cloudEmblem.position.y = 1.78 + drawerOpen * 0.14 + (animateAmbient ? Math.sin(time * 0.0018) * 0.04 : 0);
    cloudEmblem.rotation.y = officeReveal * 0.18 + talkReveal * 0.14;

    // Compact flanking file tiles emerge early and tuck away gracefully once Talk joins.
    const tilePresence = smoothstep(0.06, 0.34, progress) * (1 - talkReveal * 0.65);
    tiles.forEach((entry, i) => {
      const bob = animateAmbient ? Math.sin(time * 0.002 + i * 1.3) * 0.04 * tilePresence : 0;
      entry.group.position.lerpVectors(entry.start, entry.end, tilePresence);
      entry.group.position.y += bob;
      entry.group.rotation.set(entry.rot.x * tilePresence, entry.rot.y * tilePresence, entry.rot.z * tilePresence);
      entry.group.scale.setScalar(0.01 + tilePresence * 0.99);
      entry.group.visible = tilePresence > 0.03;
    });

    // Stage 2: Euro Office editor panel (hero at ~0.5, docked & clearly visible at ~1.0).
    officePos.lerpVectors(officeStartPos, officeFocusPos, officeReveal).lerp(officeDockedPos, talkReveal);
    const officeFloat = animateAmbient ? Math.sin(time * 0.0019) * 0.04 * officeReveal : 0;
    euroOffice.position.set(officePos.x, officePos.y + officeFloat, officePos.z);
    euroOffice.rotation.set(
      0.03 * talkReveal,
      -0.26 * officeReveal + 0.18 * talkReveal,
      0.02 * (1 - talkReveal)
    );
    const officeScale = officeReveal * (1 - talkReveal * 0.42);
    euroOffice.scale.setScalar(Math.max(0.01, officeScale));
    euroOffice.visible = officeReveal > 0.03;

    // Stylized live document typing cursor & active line animation.
    if (animateAmbient && euroOffice.visible) {
      const cycle = (time * 0.00055) % 1;
      const typed = 0.25 + cycle * 0.75;
      typingBar.scale.x = typed;
      typingBar.position.x = -0.25 + (0.38 * typed) / 2;
      typingCursor.position.x = -0.25 + 0.38 * typed + 0.035;
      typingCursorMat.emissiveIntensity = Math.sin(time * 0.008) > -0.15 ? 1.8 : 0.25;
    } else {
      typingBar.scale.x = 0.85;
      typingBar.position.x = -0.09;
      typingCursor.position.x = 0.11;
      typingCursorMat.emissiveIntensity = 1.5;
    }

    const focusLinkWeight = officeReveal * (1 - talkReveal);
    const dockedLinkWeight = officeReveal * talkReveal;
    officeLink.visible = focusLinkWeight > 0.06;
    officeLinkMat.opacity = focusLinkWeight * 0.62;
    officeDockedLink.visible = dockedLinkWeight > 0.06;
    officeDockedLinkMat.opacity = dockedLinkWeight * 0.56;
    officePulse.visible = officeReveal > 0.18;
    if (officePulse.visible) {
      const t = animateAmbient ? (time * 0.00028) % 1 : 0.45;
      const activeCurve = talkReveal > 0.5 ? officeDockedCurve : officeCurve;
      officePulse.position.copy(activeCurve.getPoint(t));
    }

    // Stage 3: Nextcloud Talk on-premises meeting panel (joins & focuses at ~1.0).
    const talkFloat = animateAmbient ? Math.sin(time * 0.0021 + 1.2) * 0.04 * talkReveal : 0;
    nextcloudTalk.position.lerpVectors(talkStartPos, talkFocusPos, talkReveal);
    nextcloudTalk.position.y += talkFloat;
    nextcloudTalk.rotation.set(0.02, -0.24 * talkReveal, 0);
    nextcloudTalk.scale.setScalar(Math.max(0.01, talkReveal));
    nextcloudTalk.visible = talkReveal > 0.03;

    // Active speaker pulse ring & audio equalizer bars.
    if (animateAmbient && nextcloudTalk.visible) {
      speakerRingMat.emissiveIntensity = 1.15 + Math.sin(time * 0.005) * 0.55;
      eqBars.forEach((bar, b) => {
        bar.scale.y = 0.45 + Math.abs(Math.sin(time * 0.007 + b * 1.4)) * 0.95;
      });
    } else {
      speakerRingMat.emissiveIntensity = 1.45;
      eqBars.forEach((bar, b) => { bar.scale.y = [0.7, 1.0, 0.6][b]; });
    }

    talkLink.visible = talkReveal > 0.08;
    talkLinkMat.opacity = talkReveal * 0.62;
    talkPulse.visible = talkReveal > 0.18;
    if (talkPulse.visible) {
      const t = animateAmbient ? (time * 0.00032 + 0.35) % 1 : 0.6;
      talkPulse.position.copy(talkCurve.getPoint(t));
    }

    if (animateAmbient) {
      leds.forEach((led, i) => {
        led.material.emissiveIntensity = 1.1 + Math.sin(time * 0.0025 + i * 1.8) * 0.5;
      });
    }

    // Smooth cinematic camera framing across all 3 stages and aspect ratios (390px -> 1440px).
    world.rotation.y = -0.22 + officeReveal * 0.14 + talkReveal * 0.08;
    const aspectBoost = camera.aspect < 1.15 ? 1 + (1.15 - camera.aspect) * 0.58 : 1;
    const dist = (1 + officeReveal * 0.14 + talkReveal * 0.16) * aspectBoost;
    camera.position.set(
      (3.6 - officeReveal * 0.85 - talkReveal * 0.35) * dist,
      (2.4 + officeReveal * 0.2 + talkReveal * 0.28) * aspectBoost,
      (7.4 + officeReveal * 0.7 + talkReveal * 0.9) * dist
    );
    target.set(
      officeReveal * 0.12 - talkReveal * 0.06,
      0.16 + officeReveal * 0.12 + talkReveal * 0.1,
      0.24 + officeReveal * 0.18
    );
    camera.lookAt(target);
  }

  return {
    renderer,
    scene,
    camera,
    world,
    drawers,
    tiles: tiles.map(t => t.group),
    cloudEmblem,
    euroOffice,
    nextcloudTalk,
    applyProgress
  };
}

function createZimbraScene(host) {
  const renderer = createRenderer(host);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.set(4.6, 2.9, 6.9);

  scene.add(new THREE.AmbientLight('#a4bec0', 1.2));
  const key = new THREE.DirectionalLight('#e7ffd8', 3.9);
  key.position.set(4.5, 8.5, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#b4f46a', 3.0);
  rim.position.set(-5, 4.5, -3);
  scene.add(rim);
  const blueFill = new THREE.DirectionalLight('#64bfd4', 2.4);
  blueFill.position.set(-3.2, 2.4, 4.8);
  scene.add(blueFill);
  const glow = new THREE.PointLight('#90f2b0', 7, 8);
  glow.position.set(0, 0.8, 2.4);
  scene.add(glow);

  const world = new THREE.Group();
  scene.add(world);

  const matEnvelope = new THREE.MeshStandardMaterial({ color: '#212d28', metalness: 0.68, roughness: 0.36 });
  const matEnvelopeInner = new THREE.MeshStandardMaterial({ color: '#111815', metalness: 0.45, roughness: 0.6 });
  const matEdge = new THREE.MeshStandardMaterial({ color: '#5f847c', metalness: 0.72, roughness: 0.28 });
  const matLime = new THREE.MeshStandardMaterial({ color: '#c1f779', emissive: '#88cb3d', emissiveIntensity: 1.5, roughness: 0.25 });
  const matBlue = new THREE.MeshStandardMaterial({ color: '#8ad9ea', emissive: '#388ca8', emissiveIntensity: 1.25, roughness: 0.26 });
  const matLetter = new THREE.MeshStandardMaterial({ color: '#dce6d8', metalness: 0.18, roughness: 0.48 });
  const matInk = new THREE.MeshStandardMaterial({ color: '#394c40', metalness: 0.3, roughness: 0.6 });
  const matNodeBody = new THREE.MeshStandardMaterial({ color: '#1b2623', metalness: 0.7, roughness: 0.36 });

  // Ground routing rings echoing enterprise mail routing / DNS topology.
  makeRing(2.35, -1.42, '#62b3c2', 0.42, world);
  makeRing(1.9, -1.42, '#b5ef6d', 0.52, world);
  makeRing(3.0, -1.46, '#56786d', 0.22, world);

  const envelope = new THREE.Group();
  envelope.position.set(0, -0.2, 0);
  world.add(envelope);

  const envW = 2.86;
  const envH = 1.82;
  const envD = 0.24;

  // Substantial envelope back wall, side walls, bottom, and recessed pocket.
  const backPanel = new THREE.Mesh(new THREE.BoxGeometry(envW, envH, 0.06), matEnvelope);
  backPanel.position.z = -envD / 2;
  envelope.add(backPanel);

  const innerWall = new THREE.Mesh(new THREE.BoxGeometry(envW - 0.14, envH - 0.12, 0.03), matEnvelopeInner);
  innerWall.position.z = -envD / 2 + 0.04;
  envelope.add(innerWall);

  const bottomWall = new THREE.Mesh(new THREE.BoxGeometry(envW, 0.08, envD), matEdge);
  bottomWall.position.set(0, -envH / 2 + 0.04, 0);
  envelope.add(bottomWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, envH, envD), matEdge);
  leftWall.position.set(-envW / 2 + 0.04, 0, 0);
  envelope.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, envH, envD), matEdge);
  rightWall.position.set(envW / 2 - 0.04, 0, 0);
  envelope.add(rightWall);

  // Sculpted front pocket with diagonal envelope fold seams.
  const pocketShape = new THREE.Shape();
  pocketShape.moveTo(-envW / 2, -envH / 2);
  pocketShape.lineTo(envW / 2, -envH / 2);
  pocketShape.lineTo(envW / 2, envH / 2 - 0.04);
  pocketShape.lineTo(0, -0.08);
  pocketShape.lineTo(-envW / 2, envH / 2 - 0.04);
  pocketShape.closePath();
  const pocketGeom = new THREE.ExtrudeGeometry(pocketShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2
  });
  const frontPocket = new THREE.Mesh(pocketGeom, matEnvelope);
  frontPocket.position.z = envD / 2 - 0.065;
  envelope.add(frontPocket);

  // Subtle metallic accent trim along the front diagonal seams and base.
  const seamZ = envD / 2 + 0.005;
  const seamPointsLeft = [new THREE.Vector3(-envW / 2 + 0.04, envH / 2 - 0.06, seamZ), new THREE.Vector3(0, -0.08, seamZ)];
  const seamPointsRight = [new THREE.Vector3(envW / 2 - 0.04, envH / 2 - 0.06, seamZ), new THREE.Vector3(0, -0.08, seamZ)];
  const seamMat = new THREE.LineBasicMaterial({ color: '#7fd6c9', transparent: true, opacity: 0.65 });
  envelope.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(seamPointsLeft), seamMat));
  envelope.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(seamPointsRight), seamMat));

  const baseStatus = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.035, 0.03), matLime);
  baseStatus.position.set(0, -envH / 2 + 0.18, seamZ);
  envelope.add(baseStatus);

  // Rising letter inside the envelope pocket.
  const letter = new THREE.Group();
  letter.position.set(0, -0.06, -0.02);
  envelope.add(letter);

  const letterCard = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.54, 0.045), matLetter);
  letter.add(letterCard);
  const letterFrame = new THREE.Mesh(new THREE.BoxGeometry(2.42, 1.58, 0.018), matEdge);
  letterFrame.position.z = -0.022;
  letter.add(letterFrame);

  // Header bar, verified routing badge, and structured message lines on the letter.
  const headerBar = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.12, 0.02), matBlue);
  headerBar.position.set(-0.08, 0.48, 0.03);
  letter.add(headerBar);

  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 24), matLime);
  badge.rotation.x = Math.PI / 2;
  badge.position.set(0.92, 0.48, 0.03);
  letter.add(badge);

  const lineWidths = [1.82, 1.54, 1.68, 1.18];
  lineWidths.forEach((w, idx) => {
    const lineMesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.02), matInk);
    lineMesh.position.set(-0.98 + w / 2, 0.2 - idx * 0.18, 0.03);
    letter.add(lineMesh);
  });

  // Hinged top envelope flap pivoting cleanly along the top crease.
  const flap = new THREE.Group();
  flap.position.set(0, envH / 2, 0.01);
  envelope.add(flap);

  const flapLeaf = new THREE.Group();
  flapLeaf.rotation.x = -0.14;
  flap.add(flapLeaf);

  const flapShape = new THREE.Shape();
  flapShape.moveTo(-envW / 2, 0);
  flapShape.lineTo(envW / 2, 0);
  flapShape.lineTo(0.14, -1.04);
  flapShape.lineTo(-0.14, -1.04);
  flapShape.closePath();
  const flapGeom = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2
  });
  const flapMesh = new THREE.Mesh(flapGeom, matEnvelope);
  flapMesh.position.z = -0.02;
  flapLeaf.add(flapMesh);

  // Glowing lime/teal seal medallion at the tip of the flap.
  const sealRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 12, 32), matLime);
  sealRing.position.set(0, -0.96, 0.045);
  flapLeaf.add(sealRing);
  const sealCore = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 20), matBlue);
  sealCore.rotation.x = Math.PI / 2;
  sealCore.position.set(0, -0.96, 0.045);
  flapLeaf.add(sealCore);

  // Peripheral mail relay nodes & curved routing paths.
  const nodeSpecs = [
    { end: new THREE.Vector3(-2.65, 1.18, 0.55), accent: matBlue },
    { end: new THREE.Vector3(2.65, 1.22, 0.45), accent: matLime },
    { end: new THREE.Vector3(-2.5, -0.92, 1.05), accent: matLime },
    { end: new THREE.Vector3(2.55, -0.88, 1.0), accent: matBlue }
  ];

  const nodes = [];
  const routes = [];
  const pulses = [];

  nodeSpecs.forEach((spec, i) => {
    const node = new THREE.Group();
    const start = new THREE.Vector3(spec.end.x * 0.42, spec.end.y * 0.42, -0.2);
    node.position.copy(start);
    world.add(node);

    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.08, 32), matNodeBody);
    pad.position.y = -0.22;
    node.add(pad);
    makeRing(0.4, -0.17, i % 2 === 0 ? '#78d2e0' : '#b7f272', 0.55, node);

    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.44), matNodeBody);
    node.add(pod);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.04, 0.48), matEdge);
    cap.position.y = 0.2;
    node.add(cap);
    const indicator = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.03), spec.accent);
    indicator.position.set(0, 0.04, 0.23);
    node.add(indicator);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(spec.end.x * 0.22, 0.52, 0.1),
      new THREE.Vector3(spec.end.x * 0.62, spec.end.y * 0.72 + 0.32, spec.end.z * 0.65 + 0.25),
      spec.end.clone()
    ]);
    const routeMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? '#6fc9d9' : '#a8e86b',
      transparent: true,
      opacity: 0
    });
    const route = new THREE.Mesh(new THREE.TubeGeometry(curve, 26, 0.014, 5, false), routeMat);
    world.add(route);
    routes.push(route);

    const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), spec.accent);
    pulse.position.copy(curve.getPoint(i / nodeSpecs.length));
    pulse.visible = false;
    world.add(pulse);
    pulses.push({ mesh: pulse, curve, offset: i / nodeSpecs.length });

    nodes.push({ group: node, start, end: spec.end });
  });

  const target = new THREE.Vector3(0, 0.2, 0);

  function applyProgress(progress, time, animateAmbient) {
    const flapOpen = smoothstep(0.08, 0.52, progress);
    const letterRise = smoothstep(0.26, 0.78, progress);
    const networkOut = smoothstep(0.48, 0.96, progress);

    // Open flap upward and slightly back behind the rising letter around the top crease.
    flap.rotation.x = -flapOpen * Math.PI * 1.12;
    flap.position.z = 0.01 - flapOpen * 0.06;

    // Rise letter out of the envelope pocket cleanly in front of the open flap.
    const floatOffset = animateAmbient ? Math.sin(time * 0.0022) * 0.045 * letterRise : 0;
    letter.position.y = -0.06 + letterRise * 1.38 + floatOffset;
    letter.position.z = -0.02 + letterRise * 0.14;
    letter.rotation.x = -letterRise * 0.06;

    // Expand peripheral mail nodes and illuminate routing arcs.
    nodes.forEach((entry, i) => {
      const local = smoothstep(0.45 + (i % 2) * 0.07, 0.92 + (i % 2) * 0.04, progress);
      entry.group.position.lerpVectors(entry.start, entry.end, local);
      if (animateAmbient) {
        entry.group.position.y += Math.sin(time * 0.002 + i * 1.4) * 0.05 * local;
      }
      entry.group.scale.setScalar(0.01 + local * 0.99);
      entry.group.visible = local > 0.02;
    });

    routes.forEach(route => {
      route.material.opacity = networkOut * 0.58;
      route.visible = networkOut > 0.04;
    });

    pulses.forEach(({ mesh, curve, offset }) => {
      mesh.visible = networkOut > 0.15;
      if (mesh.visible) {
        const t = animateAmbient ? (time * 0.00028 + offset) % 1 : offset;
        mesh.position.copy(curve.getPoint(t));
      }
    });

    world.rotation.y = 0.3 - progress * 0.44;
    const aspectBoost = camera.aspect < 1.05 ? 1 + (1.05 - camera.aspect) * 0.55 : 1;
    const dist = (1 + networkOut * 0.25) * aspectBoost;
    camera.position.set(3.9 * dist, (2.35 + letterRise * 0.55) * aspectBoost, 6.8 * dist);
    target.set(0, 0.12 + letterRise * 0.32, 0.05);
    camera.lookAt(target);
  }

  return {
    renderer,
    scene,
    camera,
    world,
    flap,
    letter,
    nodes: nodes.map(n => n.group),
    applyProgress
  };
}

function createProductController(section, key, factory) {
  if (!section) return null;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const shortViewport = matchMedia('(max-height: 620px)');
  const root = document.documentElement;
  const visual = section.querySelector('.product-visual');
  const host = section.querySelector('.product-canvas');
  const fallback = host?.querySelector('.product-fallback');
  const percentageEl = section.querySelector('.product-percentage');
  const phaseButtons = [...section.querySelectorAll('.product-phases button[data-product-phase]')];

  let sceneBundle = null;
  let sceneAttempted = false;
  let visible = false;
  let targetProgress = 0;
  let displayedProgress = 0;
  let manualProgress = 0;
  let activePhase = -1;
  let lastFrame = 0;
  let needsRender = true;
  let resizeObserver = null;
  let visibilityObserver = null;

  const isEffectsEnabled = () => !reducedMotion.matches && !root.classList.contains('effects-paused');
  const isScrollDriven = () => (
    isEffectsEnabled() &&
    !shortViewport.matches &&
    !section.classList.contains('product-unavailable') &&
    section.offsetHeight > window.innerHeight + 40
  );

  function updateUI(value) {
    const pct = `${String(Math.round(value * 100)).padStart(3, '0')}%`;
    if (percentageEl) percentageEl.textContent = pct;
    const phase = value < 0.28 ? 0 : value < 0.72 ? 1 : 2;
    if (phase === activePhase) return;
    activePhase = phase;
    section.dataset.phase = String(phase);
    if (visual) visual.dataset.phase = String(phase);
    phaseButtons.forEach((button, index) => {
      const isActive = index === phase;
      button.classList.toggle('active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
  }

  function resize() {
    if (!sceneBundle || !host) return;
    const { width, height } = host.getBoundingClientRect();
    if (width < 2 || height < 2) return;
    sceneBundle.renderer.setSize(width, height, false);
    sceneBundle.camera.aspect = width / height;
    sceneBundle.camera.updateProjectionMatrix();
    needsRender = true;
  }

  function handleUnavailable() {
    section.classList.add('product-unavailable');
    if (fallback) fallback.hidden = false;
    host?.querySelector('canvas')?.remove();
    sceneBundle = null;
  }

  function ensureScene() {
    if (sceneAttempted || !host) return;
    sceneAttempted = true;
    try {
      sceneBundle = factory(host);
      if (fallback) fallback.hidden = true;

      sceneBundle.renderer.domElement.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        sceneBundle?.renderer.setAnimationLoop(null);
        handleUnavailable();
      });

      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(host);
      resize();

      visibilityObserver = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) needsRender = true;
      }, { rootMargin: '120px 0px' });
      visibilityObserver.observe(host);

      displayedProgress = targetProgress;
      sceneBundle.applyProgress(displayedProgress, performance.now(), isEffectsEnabled());
      sceneBundle.renderer.render(sceneBundle.scene, sceneBundle.camera);

      sceneBundle.renderer.setAnimationLoop(time => {
        if (!visible || document.hidden || time - lastFrame < FRAME_INTERVAL) return;
        const dt = Math.min((time - lastFrame) / 1000, 0.1);
        lastFrame = time;

        const effectsOn = isEffectsEnabled();
        if (effectsOn) {
          displayedProgress = THREE.MathUtils.damp(displayedProgress, targetProgress, 7, dt);
        } else {
          displayedProgress = targetProgress;
        }

        const settling = Math.abs(displayedProgress - targetProgress) > 0.0008;
        if (!effectsOn && !settling && !needsRender) return;

        needsRender = false;
        sceneBundle.applyProgress(displayedProgress, time, effectsOn);
        sceneBundle.renderer.render(sceneBundle.scene, sceneBundle.camera);
      });
    } catch (error) {
      console.warn(`Product 3D scene (${key}) unavailable; showing static fallback.`, error);
      handleUnavailable();
    }
  }

  function updateFromScroll() {
    if (isScrollDriven()) {
      const rect = section.getBoundingClientRect();
      const span = Math.max(rect.height - window.innerHeight, 1);
      targetProgress = clamp(-rect.top / span);
      manualProgress = targetProgress;
    } else {
      targetProgress = manualProgress;
    }
    needsRender = true;
    updateUI(targetProgress);
    if (sceneBundle && !isEffectsEnabled()) {
      displayedProgress = targetProgress;
      sceneBundle.applyProgress(displayedProgress, performance.now(), false);
      sceneBundle.renderer.render(sceneBundle.scene, sceneBundle.camera);
    }
  }

  function setProgress(value) {
    const clamped = clamp(Number(value) || 0);
    manualProgress = clamped;
    targetProgress = clamped;
    needsRender = true;
    updateUI(clamped);
    if (sceneBundle) {
      if (!isEffectsEnabled()) displayedProgress = clamped;
      sceneBundle.applyProgress(displayedProgress, performance.now(), isEffectsEnabled());
      sceneBundle.renderer.render(sceneBundle.scene, sceneBundle.camera);
    }
  }

  phaseButtons.forEach((button, index) => {
    button.addEventListener('click', () => {
      ensureScene();
      const target = PHASE_TARGETS[index] ?? 0;
      manualProgress = target;
      if (isScrollDriven()) {
        const top = section.getBoundingClientRect().top + window.scrollY;
        const span = Math.max(section.offsetHeight - window.innerHeight, 0);
        window.scrollTo({ top: top + target * span, behavior: 'smooth' });
      } else {
        setProgress(target);
      }
    });
  });

  const lazyObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      ensureScene();
      lazyObserver.disconnect();
    }
  }, { rootMargin: '420px 0px' });
  lazyObserver.observe(section);

  let scrollQueued = false;
  const onScroll = () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      updateFromScroll();
      scrollQueued = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => {
    resize();
    updateFromScroll();
  }, { passive: true });
  document.addEventListener('effectschange', updateFromScroll);
  reducedMotion.addEventListener('change', updateFromScroll);
  shortViewport.addEventListener('change', updateFromScroll);

  updateFromScroll();

  const controller = {
    get progress() { return targetProgress; },
    get scene() { return sceneBundle; },
    setProgress,
    ensureScene
  };

  if (key === 'nextcloud') {
    Object.defineProperty(controller, 'drawers', {
      get() { return sceneBundle ? sceneBundle.drawers : []; }
    });
    Object.defineProperty(controller, 'tiles', {
      get() { return sceneBundle ? sceneBundle.tiles : []; }
    });
    Object.defineProperty(controller, 'euroOffice', {
      get() { return sceneBundle ? sceneBundle.euroOffice : null; }
    });
    Object.defineProperty(controller, 'nextcloudTalk', {
      get() { return sceneBundle ? sceneBundle.nextcloudTalk : null; }
    });
  } else if (key === 'zimbra') {
    Object.defineProperty(controller, 'flap', {
      get() { return sceneBundle ? sceneBundle.flap : null; }
    });
    Object.defineProperty(controller, 'letter', {
      get() { return sceneBundle ? sceneBundle.letter : null; }
    });
    Object.defineProperty(controller, 'nodes', {
      get() { return sceneBundle ? sceneBundle.nodes : []; }
    });
  }

  return controller;
}

export function initializeProductExplorers() {
  const nextcloudSection = document.querySelector('.product-explorer[data-product="nextcloud"]');
  const zimbraSection = document.querySelector('.product-explorer[data-product="zimbra"]');

  let nextcloud = null;
  let zimbra = null;

  try {
    nextcloud = createProductController(nextcloudSection, 'nextcloud', createNextcloudScene);
  } catch (error) {
    console.warn('Nextcloud explorer initialization failed.', error);
    nextcloudSection?.classList.add('product-unavailable');
  }

  try {
    zimbra = createProductController(zimbraSection, 'zimbra', createZimbraScene);
  } catch (error) {
    console.warn('Zimbra explorer initialization failed.', error);
    zimbraSection?.classList.add('product-unavailable');
  }

  return { nextcloud, zimbra };
}
