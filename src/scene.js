import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';

// Original procedural model. No external models, textures, or render services.
export function createInfrastructureScene(host, { scrollDriven = false } = {}) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const fallback = host.querySelector('.scene-fallback');
  const scene = new THREE.Scene();
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    if (fallback?.querySelector('p')) fallback.querySelector('p').textContent = document.documentElement.lang === 'id' ? 'Ilustrasi infrastruktur · WebGL tidak tersedia' : 'Infrastructure illustration · WebGL unavailable';
    if (!scrollDriven) { for (const button of document.querySelectorAll('.scene-controls button')) button.disabled = true; document.querySelector('.scene-hint').hidden = true; }
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.5;
  host.append(renderer.domElement);
  if (fallback) fallback.hidden = true;
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 80);
  camera.position.set(7.9, 5.8, 9.8);
  const controls = new OrbitControls(camera, renderer.domElement);
  renderer.domElement.style.touchAction = 'pan-y';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  controls.target.set(0, 1.8, 0);
  controls.enableDamping = true;
  controls.dampingFactor = .06;
  controls.enablePan = false;
  // Leave scrolling and pinch-to-zoom to the browser on mobile.
  controls.enableZoom = false;
  controls.enabled = !scrollDriven;
  controls.minPolarAngle = .45;
  controls.maxPolarAngle = Math.PI / 2.05;
  controls.autoRotate = !scrollDriven && !reducedMotion.matches && !document.documentElement.classList.contains('effects-paused');
  controls.autoRotateSpeed = .65;
  controls.update();
  controls.saveState();
  function resetView() {
    const damping = controls.enableDamping, autoRotate = controls.autoRotate;
    controls.enableDamping = false; controls.autoRotate = false;
    controls.update(); // Consume the remaining drag inertia before restoring the saved state.
    controls.reset(); controls.update();
    controls.enableDamping = damping; controls.autoRotate = autoRotate;
  }
  host.addEventListener('keydown', event => {
    if (scrollDriven) return;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Home') { resetView(); return; }
    const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    if (event.key === 'ArrowLeft') spherical.theta -= .15;
    if (event.key === 'ArrowRight') spherical.theta += .15;
    if (event.key === 'ArrowUp') spherical.phi = Math.max(controls.minPolarAngle, spherical.phi - .12);
    if (event.key === 'ArrowDown') spherical.phi = Math.min(controls.maxPolarAngle, spherical.phi + .12);
    camera.position.copy(new THREE.Vector3().setFromSpherical(spherical).add(controls.target));
    controls.update();
  });
  scene.add(new THREE.AmbientLight('#a8bd8d', 1.1));
  const key = new THREE.DirectionalLight('#e4ffd2', 4.4); key.position.set(4, 9, 5); scene.add(key);
  const rim = new THREE.DirectionalLight('#b1f267', 3.5); rim.position.set(-5, 4, -3); scene.add(rim);
  const fill = new THREE.DirectionalLight('#96bfc3', 1.5); fill.position.set(2, 2, -4); scene.add(fill);
  const glow = new THREE.PointLight('#bdff76', 9, 7); glow.position.set(0, .3, 2); scene.add(glow);

  const world = new THREE.Group(); scene.add(world);
  const body = new THREE.MeshStandardMaterial({ color: '#263023', metalness: .72, roughness: .38 });
  const edge = new THREE.MeshStandardMaterial({ color: '#6e8153', metalness: .7, roughness: .3 });
  const dark = new THREE.MeshStandardMaterial({ color: '#10170f', metalness: .5, roughness: .56 });
  const front = new THREE.MeshStandardMaterial({ color: '#34402d', metalness: .7, roughness: .35 });
  const slot = new THREE.MeshStandardMaterial({ color: '#11190e', metalness: .2, roughness: .8 });
  const lime = new THREE.MeshStandardMaterial({ color: '#bcf974', emissive: '#88cb3d', emissiveIntensity: 1.6, roughness: .25 });
  const blue = new THREE.MeshStandardMaterial({ color: '#b5e1cf', emissive: '#5ea7a1', emissiveIntensity: 1.3 });
  const transparent = new THREE.MeshStandardMaterial({ color: '#8ba365', transparent: true, opacity: .11, metalness: .7, roughness: .18, side: THREE.DoubleSide, depthWrite: false });
  const wireMaterials = [body, edge, dark, front, slot, transparent];
  const geometries = new Map();
  function box(w, h, d, material, x, y, z, parent = world) {
    const k = `${w},${h},${d}`;
    if (!geometries.has(k)) geometries.set(k, new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geometries.get(k), material);
    mesh.position.set(x, y, z); parent.add(mesh); return mesh;
  }
  function cylinder(r, h, material, x, y, z, parent = world) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 64), material);
    mesh.position.set(x, y, z); parent.add(mesh); return mesh;
  }
  function ring(radius, y, color, opacity = .4, parent = world) {
    const points = Array.from({ length: 161 }, (_, i) => {
      const a = i / 160 * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius);
    });
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
    parent.add(line); return line;
  }
  // Architectural pedestal, concentric routing traces and platform markers.
  cylinder(2.65, .17, dark, 0, .08, 0);
  cylinder(2.53, .12, body, 0, .22, 0);
  cylinder(2.40, .035, new THREE.MeshStandardMaterial({ color: '#36432b', metalness: .65, roughness: .48 }), 0, .30, 0);
  ring(2.46, .30, '#b0e969', .68);
  ring(2.62, .17, '#627c47', .38);
  ring(2.15, .325, '#7da24f', .38);
  ring(3.15, .02, '#758e54', .28);
  ring(3.65, .015, '#6f874c', .16);
  for (let i = 0; i < 48; i++) {
    const angle = i / 48 * Math.PI * 2;
    const marker = box(.02, .015, i % 4 === 0 ? .16 : .07, edge, Math.sin(angle) * 2.3, .33, Math.cos(angle) * 2.3);
    marker.rotation.y = angle;
  }
  const rack = new THREE.Group(); rack.position.y = .34; world.add(rack);
  box(1.65, 3.65, 1.35, body, 0, 1.87, 0, rack);
  box(1.46, 3.34, .06, dark, 0, 1.87, .705, rack);
  box(.09, 3.58, .12, edge, -.79, 1.87, .71, rack);
  box(.09, 3.58, .12, edge, .79, 1.87, .71, rack);
  box(1.76, .12, 1.49, edge, 0, 3.72, 0, rack);
  box(1.76, .12, 1.49, edge, 0, .06, 0, rack);
  box(1.52, .05, .03, lime, 0, 3.57, .755, rack);
  // Servers with individual drive bays, ventilation, handles and status indicators.
  const leds = [], serverUnits = [];
  for (let unit = 0; unit < 7; unit++) {
    const y = .42 + unit * .425;
    const server = new THREE.Group(); rack.add(server); serverUnits.push(server);
    box(1.39, .35, scrollDriven ? .96 : .12, front, 0, y, scrollDriven ? .33 : .75, server);
    box(.055, .22, .13, edge, -.62, y, .82, server);
    box(.055, .22, .13, edge, .62, y, .82, server);
    for (let bay = 0; bay < 3; bay++) {
      box(.28, .21, .025, slot, -.4 + bay * .3, y, .82, server);
      box(.22, .015, .029, edge, -.4 + bay * .3, y - .064, .838, server);
      for (let stripe = 0; stripe < 4; stripe++) box(.012, .10, .025, front, -.47 + bay * .3 + stripe * .045, y + .014, .84, server);
    }
    for (let led = 0; led < 2; led++) {
      const diode = box(.035, .035, .025, led === 0 ? lime.clone() : blue.clone(), .43 + led * .07, y + .055, .84, server);
      leds.push(diode);
    }
    box(.10, .018, .025, edge, .46, y - .056, .84, server);
  }
  const door = new THREE.Group(); door.position.set(-.82, 1.87, .93); rack.add(door);
  door.visible = scrollDriven;
  box(1.60, 3.30, .025, transparent, .8, 0, 0, door);
  box(.035, 3.34, .045, edge, 0, 0, 0, door);
  box(.035, 3.34, .045, edge, 1.6, 0, 0, door);
  box(1.60, .035, .045, edge, .8, 1.65, 0, door);
  box(1.60, .035, .045, edge, .8, -1.65, 0, door);
  box(.035, .30, .08, lime, 1.48, 0, .06, door);
  // Side panel: translucent inset with visible vertical rails and ventilation.
  box(.025, 3.08, 1.10, dark, .835, 1.89, -.01, rack);
  box(.03, 3.08, 1.10, transparent, .86, 1.89, -.01, rack);
  for (let vent = 0; vent < 17; vent++) box(.035, .018, .68, edge, .867, .67 + vent * .143, -.02, rack);
  box(.04, 3.3, .035, edge, .865, 1.88, .58, rack);
  box(.04, 3.3, .035, edge, .865, 1.88, -.59, rack);
  for (let vent = 0; vent < 8; vent++) box(1.06, .015, .035, dark, 0, 3.79, -.43 + vent * .12, rack);
  box(.16, .008, .25, lime, .56, 3.791, .35, rack);
  // Peripheral nodes connected with circuit-style cable paths.
  const nodes = [ { x: -2.65, z: .65, h: .52 }, { x: 2.6, z: .9, h: .72 }, { x: -.1, z: -2.9, h: .42 } ];
  const pulses = [];
  for (const [index, n] of nodes.entries()) {
    const group = new THREE.Group(); group.position.set(n.x, .15, n.z); world.add(group);
    cylinder(.45, .10, body, 0, .0, 0, group);
    ring(.47, .06, '#a4d36a', .55, group);
    box(.55, n.h, .55, front, 0, n.h / 2 + .1, 0, group);
    box(.58, .045, .58, edge, 0, n.h + .115, 0, group);
    box(.31, .035, .03, lime, 0, n.h * .65, .29, group);
    for (let s = 0; s < 3; s++) box(.30, .018, .025, slot, 0, .19 + s * .08, .29, group);
    const path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(n.x, .2, n.z),
      new THREE.Vector3(n.x * .78, .15, n.z * .9),
      new THREE.Vector3(n.x * .55, .18, n.z * .45),
      new THREE.Vector3(n.x * .2, .24, n.z * .25)
    ]);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(path, 30, .012, 5, false), new THREE.MeshBasicMaterial({ color: '#73994a', transparent: true, opacity: .7 })); world.add(cable);
    const pulse = new THREE.Mesh(new THREE.SphereGeometry(.038, 8, 8), lime);
    pulse.position.copy(path.getPoint(index / 3));
    world.add(pulse);
    pulses.push({ mesh: pulse, path, offset: index / 3 });
  }
  // Fine orbital construction line behind the model.
  const orbit = ring(2.65, 0, '#a2cb70', .19);
  orbit.rotation.x = Math.PI * .38; orbit.position.y = 2.1;
  const particles = new THREE.Group(); world.add(particles);
  for (let i = 0; i < 24; i++) {
    const a = i * 2.39996;
    const r = 2.4 + (i % 5) * .27;
    const p = new THREE.Mesh(new THREE.SphereGeometry(.009 + i % 3 * .004, 5, 5), new THREE.MeshBasicMaterial({ color: '#94ba61', transparent: true, opacity: .2 + i % 4 * .12 }));
    p.position.set(Math.cos(a) * r, .6 + (i % 7) * .48, Math.sin(a) * r); particles.add(p);
  }
  function resize() {
    const { width, height } = host.getBoundingClientRect();
    renderer.setSize(width, height, false);
    camera.aspect = width / Math.max(height, 1); camera.updateProjectionMatrix();
  }
  const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(host); resize();
  let visible = true;
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, { rootMargin: '80px' }).observe(host);
  let last = 0;
  const motionButton = document.querySelector('#scene-motion');
  function updateMotionLabel() {
    const isId = document.documentElement.lang === 'id';
    motionButton.textContent = controls.autoRotate ? 'Ⅱ' : '▷';
    motionButton.setAttribute('aria-label', controls.autoRotate ? (isId ? 'Jeda putaran 3D' : 'Pause 3D rotation') : (isId ? 'Putar model 3D' : 'Resume 3D rotation'));
    motionButton.title = motionButton.getAttribute('aria-label');
  }
  if (!scrollDriven) {
  updateMotionLabel();
  motionButton.addEventListener('click', () => { controls.autoRotate = !controls.autoRotate; updateMotionLabel(); });
  const wireframeButton = document.querySelector('#scene-wireframe');
  wireframeButton.addEventListener('click', () => {
    const wireframe = wireframeButton.getAttribute('aria-pressed') !== 'true';
    wireframeButton.setAttribute('aria-pressed', String(wireframe));
    wireMaterials.forEach(material => { material.wireframe = wireframe; });
  });
  document.querySelector('#scene-reset').addEventListener('click', resetView);
  reducedMotion.addEventListener('change', () => { controls.autoRotate = !reducedMotion.matches; updateMotionLabel(); });
  document.addEventListener('languagechange', updateMotionLabel);
  document.addEventListener('effectschange', event => { controls.autoRotate = event.detail.enabled; updateMotionLabel(); });
  }
  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer.domElement.hidden = true;
    if (fallback) fallback.hidden = false;
    if (fallback?.querySelector('p')) fallback.querySelector('p').textContent = 'Infrastructure illustration';
    if (!scrollDriven) for (const button of document.querySelectorAll('.scene-controls button')) button.disabled = true;
  });
  let targetProgress = 0, displayedProgress = 0;
  const smoothstep = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  function applyProgress(progress) {
    const opening = smoothstep(.08, .48, progress);
    const separation = smoothstep(.40, .96, progress);
    door.rotation.y = -opening * Math.PI * .72;
    serverUnits.forEach((server, i) => {
      server.position.z = separation * (1.25 + i * .14);
      server.position.x = separation * (i % 2 === 0 ? -.42 : .42);
      server.position.y = separation * (i - 3) * .17;
    });
    world.rotation.y = .18 - progress * .48;
    const distance = 1 + separation * .12;
    camera.position.set(7.9 * distance, 5.8 + separation, 9.8 * distance);
    controls.target.set(0, 1.8 + separation * .15, separation * .4);
    camera.lookAt(controls.target);
  }
  renderer.setAnimationLoop(time => {
    if (!visible || document.hidden || time - last < 1000 / 30) return;
    const dt = Math.min((time - last) / 1000, .1); last = time;
    const effectsPaused = document.documentElement.classList.contains('effects-paused');
    if (scrollDriven) {
      displayedProgress = (reducedMotion.matches || effectsPaused) ? targetProgress : THREE.MathUtils.damp(displayedProgress, targetProgress, 7, dt);
      applyProgress(displayedProgress);
    } else controls.update(dt);
    const animateDetails = !reducedMotion.matches && (scrollDriven ? !effectsPaused : controls.autoRotate);
    if (animateDetails) {
      pulses.forEach(({ mesh, path, offset }) => mesh.position.copy(path.getPoint((time * .00017 + offset) % 1)));
      leds.forEach((led, i) => { led.material.emissiveIntensity = 1.1 + Math.sin(time * .002 + i * 2) * .6; });
    }
    renderer.render(scene, camera);
  });
  return { renderer, scene, camera, controls, door, serverUnits, setProgress(progress) { targetProgress = THREE.MathUtils.clamp(progress, 0, 1); } };
}
