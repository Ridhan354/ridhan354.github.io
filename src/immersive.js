import * as THREE from 'three';
import { createInfrastructureScene } from './scene.js';

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

export function initializeImmersiveExperience() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const shortViewport = matchMedia('(max-height: 620px)');
  const root = document.documentElement;
  let effectsEnabled = !reduced.matches;
  const effectsButton = document.querySelector('#effects-toggle');
  const section = document.querySelector('#system');
  const stage = document.querySelector('.explorer-stage');
  const explorerHost = document.querySelector('#explorer-canvas');
  let explorer = null, explorerAttempted = false, progress = 0, manualProgress = 0;
  let activePhase = -1;
  const stepButtons = [...document.querySelectorAll('.explorer-step')];

  const pointer = { x: 0, y: 0, nx: 0, ny: 0, ringX: 0, ringY: 0, visible: false };
  const dot = document.querySelector('#cursor-dot');
  const cursor = document.querySelector('#cursor-ring');
  const cursorLabel = cursor.querySelector('span');
  let cursorMode = '';

  function syncCursorVisibility() {
    const visible = pointer.visible && effectsEnabled && finePointer.matches;
    dot.classList.toggle('visible', visible);
    cursor.classList.toggle('visible', visible);
    root.classList.toggle('has-cursor', visible);
  }

  function updateCursorLabel() {
    cursorLabel.textContent = cursorMode === 'drag'
      ? (root.lang === 'id' ? 'GESER' : 'DRAG')
      : cursorMode === 'open'
        ? (root.lang === 'id' ? 'BUKA' : 'OPEN')
        : '';
  }

  function clearCursor() {
    pointer.visible = false;
    cursor.classList.remove('is-pressed');
    syncCursorVisibility();
  }

  const dimensionalCards = [...document.querySelectorAll('.expertise-card, .project-card')];
  const magneticCleanups = [];

  dimensionalCards.forEach(card => {
    card.classList.add('dimensional');
    card.addEventListener('pointermove', event => {
      if (!effectsEnabled || !finePointer.matches || event.pointerType !== 'mouse') return;
      const rect = card.getBoundingClientRect();
      const x = clamp((event.clientX - rect.left) / rect.width), y = clamp((event.clientY - rect.top) / rect.height);
      card.style.setProperty('--rx', `${(y - .5) * -11}deg`);
      card.style.setProperty('--ry', `${(x - .5) * 13}deg`);
      card.style.setProperty('--shine-x', `${x * 100}%`); card.style.setProperty('--shine-y', `${y * 100}%`);
      card.classList.add('is-tilted');
    });
    const resetCard = () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
      card.classList.remove('is-tilted');
    };
    card.addEventListener('pointerleave', resetCard);
    card.addEventListener('pointercancel', resetCard);
    magneticCleanups.push(resetCard);
  });

  document.querySelectorAll('.button, .nav-contact, .social-links a, .scene-controls button, .email-actions button').forEach(button => {
    let tx = 0, ty = 0;
    const resetButton = () => {
      tx = 0; ty = 0;
      button.style.transform = '';
    };
    button.addEventListener('pointermove', event => {
      if (!effectsEnabled || !finePointer.matches || event.pointerType !== 'mouse' || button.disabled) return;
      const rect = button.getBoundingClientRect();
      const centerX = rect.left - tx + rect.width / 2;
      const centerY = rect.top - ty + rect.height / 2;
      tx = (event.clientX - centerX) * .18;
      ty = (event.clientY - centerY) * .22;
      button.style.transform = `translate3d(${tx}px,${ty}px,0)`;
    });
    button.addEventListener('pointerleave', resetButton);
    button.addEventListener('pointercancel', resetButton);
    magneticCleanups.push(resetButton);
  });

  function resetInteractiveTransforms() {
    magneticCleanups.forEach(reset => reset());
  }

  const ambient = createAmbientScene(document.querySelector('#ambient-canvas'));
  let rafId = 0;
  let lastFrame = 0;

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function frame(time) {
    if (!effectsEnabled || document.hidden) {
      rafId = 0;
      return;
    }
    rafId = requestAnimationFrame(frame);
    if (time - lastFrame < 1000 / 40) return;
    lastFrame = time;
    const visible = pointer.visible && effectsEnabled && finePointer.matches;
    if (visible) {
      pointer.ringX += (pointer.x - pointer.ringX) * .26;
      pointer.ringY += (pointer.y - pointer.ringY) * .26;
      dot.style.transform = `translate3d(${pointer.x}px,${pointer.y}px,0)`;
      cursor.style.transform = `translate3d(${pointer.ringX}px,${pointer.ringY}px,0)`;
    }
    ambient?.render(time, pointer, effectsEnabled);
  }

  function startLoop() {
    if (!rafId && effectsEnabled && !document.hidden) {
      lastFrame = 0;
      rafId = requestAnimationFrame(frame);
    }
  }

  function isExplorerScrollDriven() {
    return (
      effectsEnabled &&
      !reduced.matches &&
      !shortViewport.matches &&
      !section.classList.contains('explorer-unavailable') &&
      section.offsetHeight > innerHeight + 40
    );
  }

  function updateEffects(notify = true) {
    if (reduced.matches) effectsEnabled = false;
    root.classList.toggle('effects-paused', !effectsEnabled);
    const isId = root.lang === 'id';
    effectsButton.disabled = reduced.matches;
    effectsButton.setAttribute('aria-pressed', String(!effectsEnabled));
    const label = reduced.matches
      ? (isId ? 'Efek visual dijeda (mengikuti preferensi gerak sistem)' : 'Visual effects paused (follows system reduced motion)')
      : effectsEnabled
        ? (isId ? 'Kurangi efek visual' : 'Reduce visual effects')
        : (isId ? 'Aktifkan efek visual' : 'Enable visual effects');
    effectsButton.setAttribute('aria-label', label);
    effectsButton.title = label;

    if (effectsEnabled) {
      ambient?.setVisible(true);
      syncCursorVisibility();
      startLoop();
    } else {
      stopLoop();
      clearCursor();
      resetInteractiveTransforms();
      ambient?.setVisible(false);
    }

    if (notify) document.dispatchEvent(new CustomEvent('effectschange', { detail: { enabled: effectsEnabled } }));
    updateScroll();
  }

  effectsButton.addEventListener('click', () => {
    if (reduced.matches) return;
    if (effectsEnabled) manualProgress = progress;
    effectsEnabled = !effectsEnabled;
    updateEffects();
  });
  reduced.addEventListener('change', () => {
    if (effectsEnabled) manualProgress = progress;
    effectsEnabled = !reduced.matches;
    updateEffects();
  });
  finePointer.addEventListener('change', () => {
    if (!finePointer.matches) clearCursor();
    else syncCursorVisibility();
  });
  shortViewport.addEventListener('change', updateScroll);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else startLoop();
  });
  document.addEventListener('languagechange', () => {
    updateEffects(false);
    updateExplorerUI(progress, true);
    updateCursorLabel();
  });

  function ensureExplorer() {
    if (explorerAttempted) return;
    explorerAttempted = true;
    try {
      explorer = createInfrastructureScene(explorerHost, { scrollDriven: true });
      window.explorerScene = explorer;
      if (explorer) explorer.setProgress(progress);
      else section.classList.add('explorer-unavailable');
    } catch {
      section.classList.add('explorer-unavailable');
      explorerHost.querySelector('.scene-fallback').hidden = false;
    }
  }
  const explorerObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) { ensureExplorer(); explorerObserver.disconnect(); }
  }, { rootMargin: '400px' });
  explorerObserver.observe(section);

  function updateExplorerUI(value, force = false) {
    const phase = value < .27 ? 0 : value < .69 ? 1 : 2;
    document.querySelector('#explorer-percentage').textContent = `${String(Math.round(value * 100)).padStart(3, '0')}%`;
    if (phase === activePhase && !force) return;
    activePhase = phase; stage.dataset.phase = phase;
    stepButtons.forEach((button, i) => { button.classList.toggle('active', i === phase); button.setAttribute('aria-pressed', String(i === phase)); });
    const labels = root.lang === 'id' ? ['SISTEM / TERSUSUN', 'AKSES / TERBUKA', 'LAPISAN / TERUNGKAP'] : ['SYSTEM / ASSEMBLED', 'ACCESS / UNLOCKED', 'LAYERS / REVEALED'];
    document.querySelector('#explorer-layer-label').textContent = labels[phase];
  }
  stepButtons.forEach((button, index) => button.addEventListener('click', () => {
    ensureExplorer();
    manualProgress = [0, .48, 1][index];
    if (!isExplorerScrollDriven()) {
      progress = manualProgress;
      explorer?.setProgress(progress);
      updateExplorerUI(progress);
    } else {
      const top = section.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + manualProgress * Math.max(section.offsetHeight - innerHeight, 0), behavior: 'smooth' });
    }
  }));

  document.addEventListener('pointermove', event => {
    pointer.x = event.clientX; pointer.y = event.clientY;
    pointer.nx = event.clientX / innerWidth * 2 - 1;
    pointer.ny = event.clientY / innerHeight * 2 - 1;
    const wasVisible = pointer.visible;
    pointer.visible = event.pointerType === 'mouse';
    if (!wasVisible && pointer.visible) {
      pointer.ringX = pointer.x;
      pointer.ringY = pointer.y;
      dot.style.transform = `translate3d(${pointer.x}px,${pointer.y}px,0)`;
      cursor.style.transform = `translate3d(${pointer.ringX}px,${pointer.ringY}px,0)`;
    }
    syncCursorVisibility();
    const target = event.target instanceof Element ? event.target : null;
    const nextMode = target?.closest('#scene-host') ? 'drag' : target?.closest('.project-card') ? 'open' : target?.closest('a,button,summary') ? 'link' : '';
    if (nextMode !== cursorMode) {
      cursorMode = nextMode;
      cursor.dataset.mode = nextMode;
      updateCursorLabel();
    }
  }, { passive: true });
  document.addEventListener('pointerout', event => { if (!event.relatedTarget) clearCursor(); });
  document.documentElement.addEventListener('pointerleave', clearCursor);
  window.addEventListener('blur', clearCursor);
  document.addEventListener('pointerdown', event => { if (event.pointerType === 'mouse') cursor.classList.add('is-pressed'); });
  document.addEventListener('pointerup', () => { cursor.classList.remove('is-pressed'); });
  document.addEventListener('pointercancel', () => { cursor.classList.remove('is-pressed'); });

  function updateScroll() {
    const total = Math.max(document.documentElement.scrollHeight - innerHeight, 1);
    document.querySelector('#scroll-progress').style.transform = `scaleX(${clamp(scrollY / total)})`;
    const rect = section.getBoundingClientRect();
    if (isExplorerScrollDriven()) {
      progress = clamp(-rect.top / Math.max(rect.height - innerHeight, 1));
      manualProgress = progress;
    } else {
      progress = manualProgress;
    }
    explorer?.setProgress(progress);
    updateExplorerUI(progress);
    const timeline = document.querySelector('.timeline');
    const timelineRect = timeline.getBoundingClientRect();
    timeline.style.setProperty('--timeline-progress', String(clamp((innerHeight * .65 - timelineRect.top) / Math.max(timelineRect.height, 1))));
    if (ambient) ambient.setScroll(scrollY / total);
  }
  let scrollPending = false;
  window.addEventListener('scroll', () => { if (!scrollPending) { scrollPending = true; requestAnimationFrame(() => { updateScroll(); scrollPending = false; }); } }, { passive: true });
  window.addEventListener('resize', updateScroll, { passive: true });
  updateEffects();

  return { get progress() { return progress; }, get effectsEnabled() { return effectsEnabled; } };
}

function createAmbientScene(host) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, powerPreference: 'low-power' }); } catch { host.hidden = true; return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);
  let contextLost = false;
  renderer.domElement.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    contextLost = true;
    host.hidden = true;
    renderer.domElement.remove();
  });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, .1, 60); camera.position.z = 13;
  const geometry = new THREE.IcosahedronGeometry(3.6, 1);
  const material = new THREE.LineBasicMaterial({ color: '#859e61', transparent: true, opacity: .18 });
  const structure = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), material); structure.position.set(7, -1.2, -2); scene.add(structure);
  const inner = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.OctahedronGeometry(2, 0)), material.clone());
  inner.material.opacity = .13; structure.add(inner);
  const points = [];
  for (let i = 0; i < 150; i++) { points.push(Math.sin(i * 127.1) * 14, Math.cos(i * 311.7) * 10, -2 - (i % 7)); }
  const cloud = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3)), new THREE.PointsMaterial({ color: '#adc97c', size: .025, transparent: true, opacity: .28, sizeAttenuation: true })); scene.add(cloud);
  function resize() {
    if (contextLost) return;
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize, { passive: true }); resize();
  let scroll = 0, currentScroll = 0, last = 0;
  return {
    setScroll(value) { scroll = value; },
    setVisible(enabled) {
      if (contextLost) return;
      host.style.opacity = enabled ? '1' : '0';
    },
    render(time, pointer, enabled) {
      if (contextLost) return;
      if (!enabled) { host.style.opacity = '0'; return; }
      host.style.opacity = '1';
      if (time - last < 1000 / 24) return; last = time;
      currentScroll += (scroll - currentScroll) * .08;
      structure.rotation.y = currentScroll * Math.PI * 3 + time * .00004;
      structure.rotation.z = currentScroll * 1.8;
      structure.position.x = 6.5 - Math.sin(currentScroll * Math.PI * 3) * 3.5;
      structure.position.y = Math.cos(currentScroll * Math.PI * 4) * 1.8;
      inner.rotation.x = time * .00009;
      cloud.rotation.z = currentScroll * .3;
      camera.position.x += (pointer.nx * .35 - camera.position.x) * .04;
      camera.position.y += (-pointer.ny * .2 - camera.position.y) * .04;
      camera.lookAt(0, 0, 0); renderer.render(scene, camera);
    }
  };
}
