const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const press = (buttons, on) => buttons.forEach(b => b.setAttribute('aria-pressed', String(b === on)));

// ===== NAV =====
function initNav() {
  const menu = $('.menu'), nav = $('#nav');
  const set = open => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', String(open)); };
  menu.addEventListener('click', () => set(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  // Skip link without leaving a fragment in the address
  $('.skip').addEventListener('click', e => { e.preventDefault(); $('#main').tabIndex = -1; $('#main').focus(); });
}

// Old one-page bookmarks such as /#contact go to the matching page
function redirectOldLinks() {
  const pages = { projects: 'robots.html', skills: 'skills.html', experience: 'experience.html', about: 'experience.html', achievements: 'results.html', contact: 'contact.html', home: './', stack: './' };
  const to = pages[location.hash.slice(1)];
  if (to) location.replace(to);
}

// ===== PROJECT VIEWERS AND FILTERS =====
function initProjects() {
  $$('.station').forEach(station => {
    const views = $$('.view', station), keys = $$('[data-view]', station), kind = $('.kind', station);
    let current = 0, onScreen = false;
    const sync = () => views.forEach((v, i) => {
      const video = $('video', v);
      if (!video) return;
      if (i === current && onScreen && !reduceMotion) video.play().catch(() => {});
      else video.pause();
    });
    if (reduceMotion) $$('video', station).forEach(v => v.controls = true);
    keys.forEach((key, i) => key.addEventListener('click', () => {
      current = i;
      views.forEach((v, j) => v.hidden = i !== j);
      kind.textContent = views[i].dataset.kind;
      press(keys, key);
      sync();
    }));
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }, { threshold: 0.35 }).observe(station);
  });

  // robots.html?robot=p-wareops opens at that robot
  const wanted = document.getElementById(new URLSearchParams(location.search).get('robot'));
  if (wanted) wanted.scrollIntoView();

  const filters = $$('[data-filter]');
  filters.forEach(btn => btn.addEventListener('click', () => {
    press(filters, btn);
    $$('[data-cats]').forEach(el => {
      el.hidden = btn.dataset.filter !== 'all' && !el.dataset.cats.split(' ').includes(btn.dataset.filter);
    });
  }));

  const labKeys = $$('[data-lab]');
  labKeys.forEach(btn => btn.addEventListener('click', () => {
    press(labKeys, btn);
    $$('[data-group]').forEach(el => {
      el.hidden = btn.dataset.lab !== 'all' && el.dataset.group !== btn.dataset.lab;
      if (el.hidden) $$('video', el).forEach(v => v.pause());
    });
  }));
}

// ===== PHOTO AND VIDEO VIEWER =====
// Gallery items open over the page, not as a file, so no server can turn a click into a download.
function initViewer() {
  const items = $$('.shots a[href$=".webp"], .shots a[href$=".jpg"], .shots a[href$=".png"], .shots video');
  if (!items.length) return;
  const box = document.createElement('dialog');
  box.className = 'viewbox';
  box.setAttribute('aria-label', 'Photo and video viewer');
  box.innerHTML = '<figure><img alt=""><video controls loop playsinline></video><figcaption></figcaption></figure>' +
    '<div class="keys"><button type="button" class="key" data-step="-1">Previous</button>' +
    '<button type="button" class="key" data-step="1">Next</button>' +
    '<button type="button" class="key" data-close autofocus>Close</button></div>';
  document.body.append(box);
  const img = $('img', box);
  const clip = $('video', box);
  const caption = $('figcaption', box);
  const isVideo = el => el.tagName === 'VIDEO';
  const stop = () => { clip.pause(); clip.removeAttribute('src'); clip.load(); };
  let set = [], at = 0;
  const show = i => {
    at = (i + set.length) % set.length;
    const item = set[at];
    stop();
    img.hidden = isVideo(item);
    clip.hidden = !isVideo(item);
    if (isVideo(item)) {
      caption.textContent = item.dataset.caption;
      clip.setAttribute('aria-label', item.dataset.caption);
      clip.poster = item.poster;
      clip.src = item.getAttribute('src');
      clip.play().catch(() => {});
    } else {
      img.src = item.getAttribute('href');
      img.alt = caption.textContent = $('img', item).alt;
    }
  };
  const open = item => {
    // Previous and Next walk whatever the gallery filter leaves visible
    set = items.filter(el => el.offsetParent);
    box.showModal();
    show(set.indexOf(item));
  };
  items.forEach(item => {
    if (isVideo(item)) {
      // in the grid a video is only a thumbnail; it plays in the viewer
      item.dataset.caption = item.getAttribute('aria-label') || '';
      item.removeAttribute('controls');
      item.tabIndex = 0;
      item.setAttribute('role', 'button');
      item.setAttribute('aria-label', 'Play video: ' + item.dataset.caption);
      item.closest('figure').classList.add('clip');
      item.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(item); }
      });
    }
    item.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      open(item);
    });
  });
  $$('[data-step]', box).forEach(b => b.addEventListener('click', () => show(at + Number(b.dataset.step))));
  $('[data-close]', box).addEventListener('click', () => box.close());
  box.addEventListener('close', stop);
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('keydown', e => {
    if (e.target === clip) return; // arrows seek inside the player
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'ArrowRight') show(at + 1);
  });
}

// ===== COPY EMAIL =====
function initCopy() {
  const btn = $('#copyMail');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(btn.dataset.mail); btn.textContent = 'Email copied'; }
    catch { btn.textContent = 'Copy failed: select the address above'; }
    setTimeout(() => btn.textContent = 'Copy email', 2500);
  });
}

// ===== 3D WORK CELL =====
function initCell() {
  const box = $('#robot-canvas'), status = $('#cellStatus');
  if (!box) return;
  const fail = () => { box.classList.add('failed'); box.textContent = 'The 3D work cell needs WebGL. The robots are all below.'; $('.pendant').hidden = true; };
  if (!window.THREE) return fail();
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch { return fail(); }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1425);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  box.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x1b2740, 0.9));
  const sun = new THREE.DirectionalLight(0xffffff, 0.45);
  sun.position.set(4, 9, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 });
  scene.add(sun);

  const mat = (color, metalness = 0.25, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, metalness, roughness });
  const accent = mat(0x22d3ee), dark = mat(0x46546d), black = mat(0x0a0e17, 0.2, 0.8), steel = mat(0xaab6c8, 0.6, 0.4), ink = mat(0x7f8ea8);
  const add = (parent, geo, material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const C = (r, h, s = 24) => new THREE.CylinderGeometry(r, r, h, s);
  const flat = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });

  // The mapped floor, its border walls and the obstacles inside it
  const LIMX = 4.4, LIMZ = 3.2;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(LIMX * 2 + 1, LIMZ * 2 + 1), mat(0x1a2540, 0, 1));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new THREE.GridHelper(40, 80, 0x2b3a5c, 0x243150);
  grid.position.y = 0.004;
  grid.scale.set((LIMX * 2 + 1) / 40, 1, (LIMZ * 2 + 1) / 40);
  scene.add(grid);
  [[0, -LIMZ - 0.5, LIMX * 2 + 1.1, 0.1], [0, LIMZ + 0.5, LIMX * 2 + 1.1, 0.1], [-LIMX - 0.5, 0, 0.1, LIMZ * 2 + 1.1], [LIMX + 0.5, 0, 0.1, LIMZ * 2 + 1.1]]
    .forEach(([x, z, w, d]) => add(scene, B(w, 0.22, d), ink, x, 0.11, z));
  const walls = [{ x: -0.5, z: -1.3, hw: 0.9, hd: 0.14 }, { x: 1.45, z: 0.35, hw: 0.14, hd: 0.75 }, { x: -1.25, z: 0.95, hw: 0.28, hd: 0.28 }];
  walls.forEach(w => add(scene, B(w.hw * 2, 0.45, w.hd * 2), ink, w.x, 0.225, w.z));

  const marker = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.22, 32), flat(0xff5c8a));
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.05;
  marker.visible = false;
  scene.add(marker);

  // Costmap: each obstacle grown by the selected robot's radius
  const inflation = new THREE.Group();
  scene.add(inflation);
  const inflate = ({ x, z, hw = 0, hd = 0 }, r, parent) => {
    const s = new THREE.Shape();
    s.absarc(hw, hd, r, 0, Math.PI / 2);
    s.absarc(-hw, hd, r, Math.PI / 2, Math.PI);
    s.absarc(-hw, -hd, r, Math.PI, Math.PI * 1.5);
    s.absarc(hw, -hd, r, Math.PI * 1.5, Math.PI * 2);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 8), flat(0x2dd4bf, 0.13));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.012, z);
    parent.add(m);
    return m;
  };

  // LiDAR scan from the selected robot
  const RAYS = 120;
  const scanLines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xff5c8a, transparent: true, opacity: 0.16 }));
  const scanHits = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xff5c8a, size: 3.5, sizeAttenuation: false }));
  scanLines.frustumCulled = scanHits.frustumCulled = false;
  scene.add(scanLines, scanHits);

  const bots = {};
  const make = (id, x, z) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    // r: footprint radius used by the planner; gx/gz: the goal that was asked for
    g.userData = { id, gx: x, gz: z, r: { rover: 0.82, drone: 0.62, dog: 0.72, arm: 0.48 }[id], path: [], age: 0 };
    const line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0x67e8f9, dashSize: 0.18, gapSize: 0.12 }));
    line.visible = false;
    line.frustumCulled = false;
    scene.add(line);
    g.userData.line = line;
    g.scale.setScalar(0.7);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.1, 48), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.025;
    ring.visible = false;
    g.add(ring);
    g.userData.ring = ring;
    scene.add(g);
    return (bots[id] = g);
  };

  // Six-wheel rover
  const rover = make('rover', 0.3, 2.1);
  const rb = new THREE.Group(); rover.add(rb);
  add(rb, B(1.0, 0.36, 1.3), dark, 0, 0.62, 0);
  add(rb, B(1.04, 0.07, 1.34), accent, 0, 0.83, 0);
  const lidar = add(rb, C(0.16, 0.16), black, 0, 0.96, -0.2);
  add(lidar, B(0.06, 0.05, 0.2), accent, 0, 0.02, 0.09);
  add(rb, B(0.34, 0.2, 0.14), accent, 0, 1.0, 0.45);
  add(rb, C(0.055, 0.06), black, 0, 1.0, 0.54).rotation.x = Math.PI / 2;
  const wheels = [];
  [-0.72, 0, 0.72].forEach(z => [-0.68, 0.68].forEach(x => {
    add(rb, B(0.14, 0.08, 0.5), steel, x * 0.84, 0.52, z * 0.9);
    const w = new THREE.Group(); w.position.set(x, 0.24, z); rb.add(w);
    add(w, C(0.24, 0.17), black).rotation.z = Math.PI / 2;
    add(w, B(0.19, 0.08, 0.3), accent);
    wheels.push(w);
  }));

  // Quadcopter
  const drone = make('drone', 2.6, -2.0);
  const air = new THREE.Group(); air.position.y = 2.1; drone.add(air);
  add(air, B(0.55, 0.2, 0.7), dark);
  add(air, B(0.4, 0.08, 0.5), accent, 0, 0.14, 0);
  add(air, C(0.09, 0.14), black, 0, -0.14, 0.24);
  const props = [];
  [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sz]) => {
    const arm = add(air, B(0.09, 0.07, 1.0), steel, sx * 0.34, 0, sz * 0.34);
    arm.rotation.y = Math.atan2(sx, sz);
    add(air, C(0.1, 0.18), black, sx * 0.68, 0.05, sz * 0.68);
    const p = add(air, B(0.82, 0.015, 0.08), sz > 0 ? accent : steel, sx * 0.68, 0.17, sz * 0.68);
    props.push(p);
  });

  // Quadruped
  const dog = make('dog', 3.1, 0.8);
  dog.rotation.y = -0.5;
  add(dog, B(0.7, 0.34, 1.35), accent, 0, 1.02, 0);
  add(dog, B(0.5, 0.1, 0.9), dark, 0, 1.23, 0);
  add(dog, B(0.36, 0.3, 0.36), dark, 0, 1.18, 0.82);
  add(dog, B(0.26, 0.08, 0.02), black, 0, 1.2, 1.01);
  const legs = [];
  [[0.44, 0.48], [-0.44, 0.48], [0.44, -0.48], [-0.44, -0.48]].forEach(([x, z], i) => {
    const hip = new THREE.Group(); hip.position.set(x, 1.0, z); dog.add(hip);
    add(hip, C(0.13, 0.18), steel).rotation.z = Math.PI / 2;
    const thigh = new THREE.Group(); thigh.rotation.x = 0.45; hip.add(thigh);
    add(thigh, B(0.12, 0.56, 0.16), dark, 0, -0.27, 0);
    const knee = new THREE.Group(); knee.position.y = -0.54; knee.rotation.x = -0.9; thigh.add(knee);
    add(knee, B(0.08, 0.54, 0.1), steel, 0, -0.27, 0);
    add(knee, C(0.08, 0.1), black, 0, -0.53, 0);
    legs.push({ thigh, knee, phase: i === 0 || i === 3 ? 0 : Math.PI });
  });

  // Six-axis style arm, bolted to the floor
  const arm = make('arm', -3.2, -0.6);
  add(arm, C(0.62, 0.16, 32), dark, 0, 0.08, 0);
  const yaw = new THREE.Group(); yaw.position.y = 0.16; arm.add(yaw);
  add(yaw, C(0.45, 0.36, 32), accent, 0, 0.18, 0);
  const shoulder = new THREE.Group(); shoulder.position.y = 0.5; yaw.add(shoulder);
  add(shoulder, C(0.25, 0.62), dark).rotation.z = Math.PI / 2;
  add(shoulder, B(0.3, 1.35, 0.32), accent, 0, 0.68, 0);
  const elbow = new THREE.Group(); elbow.position.y = 1.35; shoulder.add(elbow);
  add(elbow, C(0.21, 0.52), dark).rotation.z = Math.PI / 2;
  add(elbow, B(0.22, 1.1, 0.24), accent, 0, 0.55, 0);
  const wrist = new THREE.Group(); wrist.position.y = 1.1; elbow.add(wrist);
  add(wrist, C(0.14, 0.34), dark).rotation.z = Math.PI / 2;
  add(wrist, B(0.36, 0.1, 0.18), steel, 0, 0.16, 0);
  const fingers = [-1, 1].map(s => add(wrist, B(0.06, 0.28, 0.12), steel, s * 0.14, 0.34, 0));

  // ===== Control =====
  const keys = $$('[data-bot]'), estop = $('.estop');
  const names = { rover: 'rover', drone: 'drone', dog: 'quadruped', arm: 'arm' };
  let selected = 'rover', stopped = false, visible = true, t = 0, last = 0, aim = null;

  const moving = [];
  function drawInflation() {
    inflation.children.slice().forEach(m => { inflation.remove(m); m.geometry.dispose(); });
    moving.length = 0;
    const me = bots[selected];
    if (selected !== 'drone') walls.forEach(w => inflate(w, me.userData.r, inflation));
    Object.values(bots).forEach(o => {
      if (o === me || o === drone || (selected === 'drone' && o !== arm)) return;
      moving.push([inflate(o.position, o.userData.r + me.userData.r, inflation), o]);
    });
  }

  function scan() {
    const from = bots[selected === 'arm' ? 'rover' : selected].position, lines = [], hits = [];
    const boxes = [...walls, ...[rover, dog, arm].filter(o => o.position !== from).map(o => ({ x: o.position.x, z: o.position.z, hw: o.userData.r * 0.6, hd: o.userData.r * 0.6 }))];
    for (let i = 0; i < RAYS; i++) {
      const ang = i / RAYS * Math.PI * 2, dx = Math.cos(ang) || 1e-6, dz = Math.sin(ang) || 1e-6;
      // Start at the border walls, then shorten to the nearest box hit (slab test)
      let d = Math.min(((dx > 0 ? LIMX + 0.45 : -LIMX - 0.45) - from.x) / dx, ((dz > 0 ? LIMZ + 0.45 : -LIMZ - 0.45) - from.z) / dz);
      boxes.forEach(b => {
        const tx1 = (b.x - b.hw - from.x) / dx, tx2 = (b.x + b.hw - from.x) / dx, tz1 = (b.z - b.hd - from.z) / dz, tz2 = (b.z + b.hd - from.z) / dz;
        const near = Math.max(Math.min(tx1, tx2), Math.min(tz1, tz2)), far = Math.min(Math.max(tx1, tx2), Math.max(tz1, tz2));
        if (near > 0 && near <= far && near < d) d = near;
      });
      const x = from.x + dx * d, z = from.z + dz * d;
      lines.push(from.x, 0.2, from.z, x, 0.2, z);
      hits.push(x, 0.24, z);
    }
    scanLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
    scanHits.geometry.setAttribute('position', new THREE.Float32BufferAttribute(hits, 3));
  }

  // Map layer toggles
  const layers = { costmap: true, path: true, scan: true };
  $$('[data-layer]').forEach(btn => btn.addEventListener('click', () => {
    const on = !layers[btn.dataset.layer];
    layers[btn.dataset.layer] = on;
    btn.setAttribute('aria-pressed', String(on));
    inflation.visible = layers.costmap;
    scanLines.visible = scanHits.visible = layers.scan;
  }));

  // Auto patrol: idle robots pick their own goals
  const patrol = $('#patrol');
  let patrolling = false;
  patrol.addEventListener('click', () => {
    patrolling = !patrolling;
    patrol.setAttribute('aria-pressed', String(patrolling));
    if (patrolling) status.textContent = 'Auto patrol on: each robot picks goals and plans its own route.';
  });
  const wander = () => [rover, dog, drone].forEach(bot => {
    const u = bot.userData;
    u.idle = travelling(bot) && u.path.length ? 0 : (u.idle || 0) + 1;
    if (u.idle < 30) return;
    Object.assign(u, { gx: (Math.random() * 2 - 1) * LIMX, gz: (Math.random() * 2 - 1) * LIMZ, path: [], age: 0, idle: 0 });
  });

  function select(id) {
    selected = id;
    Object.values(bots).forEach(b => b.userData.ring.visible = b.userData.id === id);
    press(keys, keys.find(k => k.dataset.bot === id));
    status.textContent = stopped ? 'E-stop engaged. Press it again to resume.'
      : id === 'arm' ? 'The arm is bolted down. Click the map to make it reach there.'
      : `Click the map to set a goal for the ${names[id]}.`;
    drawInflation();
  }
  keys.forEach(k => k.addEventListener('click', () => select(k.dataset.bot)));
  estop.addEventListener('click', () => {
    stopped = !stopped;
    estop.setAttribute('aria-pressed', String(stopped));
    select(selected);
  });

  const ray = new THREE.Raycaster(), pointer = new THREE.Vector2();
  renderer.domElement.addEventListener('click', e => {
    if (travelled >= 5) return;
    const r = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(Object.values(bots), true).find(h => h.object.isMesh && h.object.geometry.type !== 'RingGeometry');
    if (hit) {
      let o = hit.object;
      while (!o.userData.id) o = o.parent;
      return select(o.userData.id);
    }
    const ground = ray.intersectObject(floor)[0];
    if (!ground || stopped) return;
    const x = THREE.MathUtils.clamp(ground.point.x, -LIMX, LIMX), z = THREE.MathUtils.clamp(ground.point.z, -LIMZ, LIMZ);
    marker.position.set(x, 0.03, z);
    marker.visible = true;
    if (selected === 'arm') aim = { x, z };
    else Object.assign(bots[selected].userData, { gx: x, gz: z, path: [], age: 0 });
    status.textContent = `${selected === 'arm' ? 'Arm reaching to' : names[selected][0].toUpperCase() + names[selected].slice(1) + ' planning a route to'} x ${x.toFixed(1)}, y ${(-z).toFixed(1)}.`;
  });

  const turn = (obj, target, k) => {
    const d = Math.atan2(Math.sin(target - obj.rotation.y), Math.cos(target - obj.rotation.y));
    obj.rotation.y += d * k;
  };
  // ===== Path planning: A* on a floor grid, replanned as the other robots move =====
  const CELL = 0.2, NX = Math.round(2 * LIMX / CELL) + 1, NZ = Math.round(2 * LIMZ / CELL) + 1;
  const cx = i => -LIMX + i * CELL, cz = j => -LIMZ + j * CELL;
  const gap = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

  // What this robot has to go around. The drone flies over the ground robots, not over the raised arm.
  const obstaclesFor = bot => Object.values(bots)
    .filter(o => o !== bot && o !== drone && (bot !== drone || o === arm))
    .map(o => ({ x: o.position.x, z: o.position.z, hw: 0, hd: 0, r: o.userData.r + bot.userData.r }))
    .concat(bot === drone ? [] : walls.map(w => ({ ...w, r: bot.userData.r })));
  const away = (x, z, o) => Math.hypot(Math.max(Math.abs(x - o.x) - o.hw, 0), Math.max(Math.abs(z - o.z) - o.hd, 0));
  const free = (x, z, obs) => obs.every(o => away(x, z, o) >= o.r + 0.06);
  const clearLine = (x1, z1, x2, z2, obs) => {
    const n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 0.1);
    for (let k = 1; k <= n; k++) if (!free(x1 + (x2 - x1) * k / n, z1 + (z2 - z1) * k / n, obs)) return false;
    return true;
  };

  function plan(bot) {
    const { gx, gz } = bot.userData, obs = obstaclesFor(bot), from = bot.position;
    // If the goal is occupied, aim for the closest free spot to it
    let goal = { x: gx, z: gz };
    if (!free(gx, gz, obs)) {
      let best = Infinity;
      for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
        const d = Math.hypot(cx(i) - gx, cz(j) - gz);
        if (d < best && free(cx(i), cz(j), obs)) { best = d; goal = { x: cx(i), z: cz(j) }; }
      }
    }
    if (clearLine(from.x, from.z, goal.x, goal.z, obs)) return [goal];

    const id = (i, j) => i + j * NX;
    const si = Math.round((from.x + LIMX) / CELL), sj = Math.round((from.z + LIMZ) / CELL);
    const h = (i, j) => Math.hypot(cx(i) - goal.x, cz(j) - goal.z);
    const cost = new Map([[id(si, sj), 0]]), prev = new Map(), open = [{ i: si, j: sj, f: h(si, sj) }];
    let end = null, closest = h(si, sj);
    while (open.length) {
      let k = 0;
      for (let n = 1; n < open.length; n++) if (open[n].f < open[k].f) k = n;
      const { i, j } = open.splice(k, 1)[0];
      if (h(i, j) < closest) { closest = h(i, j); end = id(i, j); }
      if (closest < CELL) break;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        const a = i + di, b = j + dj;
        if ((!di && !dj) || a < 0 || b < 0 || a >= NX || b >= NZ || !free(cx(a), cz(b), obs)) continue;
        const c = cost.get(id(i, j)) + Math.hypot(di, dj) * CELL;
        if (c < (cost.get(id(a, b)) ?? Infinity)) {
          cost.set(id(a, b), c);
          prev.set(id(a, b), id(i, j));
          open.push({ i: a, j: b, f: c + h(a, b) });
        }
      }
    }
    if (end === null) return [];
    const cells = [];
    for (let n = end; n !== undefined && n !== id(si, sj); n = prev.get(n)) cells.unshift({ x: cx(n % NX), z: cz(Math.floor(n / NX)) });
    if (closest < CELL) cells.push(goal);
    // Straighten the grid path
    const path = [];
    let at = from, n = 0;
    while (n < cells.length) {
      let far = cells.length - 1;
      while (far > n && !clearLine(at.x, at.z, cells[far].x, cells[far].z, obs)) far--;
      at = cells[far];
      path.push(at);
      n = far + 1;
    }
    return path;
  }

  const travelling = bot => gap(bot.position, { x: bot.userData.gx, z: bot.userData.gz }) > 0.05;

  // Returns true while the robot is moving
  function drive(bot, speed, dt) {
    const u = bot.userData;
    u.age -= dt;
    if (!travelling(bot)) { u.line.visible = false; return false; }
    if (u.age <= 0 || !u.path.length) { u.path = plan(bot); u.age = 0.2; }
    while (u.path.length && gap(bot.position, u.path[0]) < 0.04) u.path.shift();
    const next = u.path[0];
    if (!next) { u.line.visible = false; return false; }
    const d = gap(bot.position, next), s = Math.min(d, speed * dt);
    const x = bot.position.x + (next.x - bot.position.x) / d * s, z = bot.position.z + (next.z - bot.position.z) / d * s;
    // Hard stop: never move deeper into another footprint
    if (obstaclesFor(bot).some(o => { const now = away(x, z, o); return now < o.r && now < away(bot.position.x, bot.position.z, o); })) {
      u.age = 0;
      return false;
    }
    turn(bot, Math.atan2(x - bot.position.x, z - bot.position.z), Math.min(1, dt * 10));
    bot.position.x = x;
    bot.position.z = z;
    u.line.geometry.setFromPoints([bot.position, ...u.path].map(p => new THREE.Vector3(p.x, 0.04, p.z)));
    u.line.computeLineDistances();
    u.line.visible = layers.path;
    return true;
  }

  function step(dt) {
    t += dt;
    if (drive(rover, 1.8, dt)) wheels.forEach(w => w.rotation.x += dt * 8);
    drive(drone, 2.4, dt);
    const walking = drive(dog, 1.4, dt);
    legs.forEach(l => {
      const s = walking ? Math.sin(t * 10 + l.phase) : 0;
      l.thigh.rotation.x = 0.45 + s * 0.35;
      l.knee.rotation.x = -0.9 - Math.max(0, s) * 0.4;
    });
    air.position.y = 2.1 + Math.sin(t * 2) * 0.12;
    props.forEach((p, i) => p.rotation.y += dt * (i % 2 ? 28 : -28));
    lidar.rotation.y -= dt * 5;
    // Speed and separation monitoring: the arm stands upright while any robot is inside its reach
    const crowded = [rover, dog, drone].some(b => gap(b.position, arm.position) < 2.0);
    let pose;
    if (crowded) pose = [0, 0.3];
    else if (aim) { turn(yaw, Math.atan2(aim.x - arm.position.x, aim.z - arm.position.z), dt * 4); pose = [0.85, 1.25]; }
    else { yaw.rotation.y = 0.9 + Math.sin(t * 0.6) * 0.7; pose = [0.35 + Math.sin(t * 0.9) * 0.2, 1.1 + Math.cos(t * 0.9) * 0.3]; }
    const k = Math.min(1, dt * (crowded ? 8 : 3));
    shoulder.rotation.x += (pose[0] - shoulder.rotation.x) * k;
    elbow.rotation.x += (pose[1] - elbow.rotation.x) * k;
    wrist.rotation.x = 0.6;
    fingers.forEach((f, i) => f.position.x = (i ? 1 : -1) * (0.12 + Math.sin(t * 2) * 0.04));
  }

  function resize() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    aimCamera();
  }

  // ===== View: rotate, tilt, pan, zoom =====
  const HOME = { x: 0, z: 0.25, dist: 12.7, turn: 0, tilt: 0.49 };
  const view = { ...HOME };
  const limit = THREE.MathUtils.clamp;
  function aimCamera() {
    view.dist = limit(view.dist, 4, 24);
    view.tilt = limit(view.tilt, 0.02, 1.35); // 0 looks straight down
    view.x = limit(view.x, -LIMX, LIMX);
    view.z = limit(view.z, -LIMZ, LIMZ);
    // Pull back on narrow frames so the whole map stays in view
    const r = view.dist * Math.max(1, 1.4 / camera.aspect);
    camera.position.set(view.x + r * Math.sin(view.tilt) * Math.sin(view.turn), r * Math.cos(view.tilt), view.z + r * Math.sin(view.tilt) * Math.cos(view.turn));
    camera.lookAt(view.x, 0, view.z);
  }
  function panBy(dx, dy) {
    const k = view.dist / box.clientHeight * 0.8, c = Math.cos(view.turn), s = Math.sin(view.turn);
    view.x -= (dx * c + dy * s) * k;
    view.z -= (dy * c - dx * s) * k;
  }

  const canvas = renderer.domElement, fingers2 = new Map();
  let travelled = 0, panning = false, spread = 0;
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    if (!fingers2.size) travelled = 0;
    fingers2.set(e.pointerId, { x: e.clientX, y: e.clientY });
    panning = e.button === 1 || e.button === 2 || e.shiftKey;
    spread = 0;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    const last = fingers2.get(e.pointerId);
    if (!last) return;
    const dx = e.clientX - last.x, dy = e.clientY - last.y;
    fingers2.set(e.pointerId, { x: e.clientX, y: e.clientY });
    travelled += Math.abs(dx) + Math.abs(dy);
    if (travelled < 5) return;
    box.classList.add('dragging');
    if (fingers2.size > 1) {
      // Two fingers: pinch to zoom, move together to pan
      const [a, b] = [...fingers2.values()], now = Math.hypot(a.x - b.x, a.y - b.y);
      if (spread) view.dist *= spread / now;
      spread = now;
      panBy(dx / 2, dy / 2);
    } else if (panning) panBy(dx, dy);
    else { view.turn -= dx * 0.008; view.tilt -= dy * 0.006; }
    aimCamera();
  });
  ['pointerup', 'pointercancel'].forEach(type => canvas.addEventListener(type, e => {
    fingers2.delete(e.pointerId);
    spread = 0;
    if (!fingers2.size) box.classList.remove('dragging');
  }));
  // The page keeps scrolling once the zoom limit is reached
  canvas.addEventListener('wheel', e => {
    const before = view.dist;
    view.dist = limit(view.dist * Math.exp(e.deltaY * 0.0012), 4, 24);
    if (view.dist === before) return;
    e.preventDefault();
    aimCamera();
  }, { passive: false });

  $$('[data-cam]').forEach(btn => btn.addEventListener('click', () => {
    const act = btn.dataset.cam;
    if (act === 'in') view.dist *= 0.8;
    if (act === 'out') view.dist *= 1.25;
    if (act === 'rotate') view.turn += Math.PI / 4;
    if (act === 'tilt') view.tilt = view.tilt > 1 ? 0.02 : view.tilt > 0.4 ? 1.1 : 0.49;
    if (act === 'reset') Object.assign(view, HOME);
    aimCamera();
  }));
  new ResizeObserver(resize).observe(box);
  new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(box);

  select('rover');
  step(0.016);
  renderer.setAnimationLoop(now => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!visible) return;
    if (patrolling && !stopped) wander();
    moving.forEach(([m, o]) => m.position.set(o.position.x, 0.012, o.position.z));
    Object.values(bots).forEach(b => { if (!layers.path) b.userData.line.visible = false; });
    const commanded = [rover, dog, drone].some(travelling) || aim;
    if (!stopped && (!reduceMotion || commanded || patrolling)) step(dt);
    if (layers.scan) scan();
    renderer.render(scene, camera);
  });
}

// ===== SKILL GRAPH (SVG: the viewBox is computed from the nodes, so it always fits) =====
function initSkillsGraph() {
  const svg = $('#skillsGraph');
  if (!svg) return;
  const categories = {
    vision: { label: 'Perception', color: '#ff7aa2' },
    ros: { label: 'Autonomy', color: '#22d3ee' },
    uav: { label: 'Flight', color: '#a78bfa' },
    hw: { label: 'Hardware', color: '#34d399' },
    prog: { label: 'Languages', color: '#fbbf24' },
    tools: { label: 'Tools', color: '#94a3b8' }
  };
  const rawSkills = [
    // LANGUAGES
    { label: 'Python', cat: 'prog', level: 'AI, ROS 2 & Autonomy Scripting' },
    { label: 'C++', cat: 'prog', level: 'Core Robotics & Systems' },

    // ROBOTICS & AUTONOMOUS SYSTEMS
    { label: 'ROS 2 (Humble)', cat: 'ros', level: 'Robotics Middleware' },
    { label: 'Nav2', cat: 'ros', level: 'Autonomous Navigation Stack' },
    { label: 'ros2_control', cat: 'ros', level: 'Hardware Control Interfaces' },
    { label: 'SLAM Toolbox', cat: 'ros', level: '2D Mapping & SLAM' },
    { label: 'AMCL', cat: 'ros', level: 'Adaptive Monte Carlo Localization' },
    { label: 'TF2', cat: 'ros', level: 'Transform Tree Framework' },
    { label: 'URDF / Xacro', cat: 'ros', level: 'Kinematic & Robot Modeling' },
    { label: 'MoveIt 2', cat: 'ros', level: 'Manipulator Motion Planning' },
    { label: 'Kinematics', cat: 'ros', level: 'Forward & Inverse Kinematics' },
    { label: 'Trajectory Planning', cat: 'ros', level: 'Path & Motion Planning' },
    { label: 'Sensor Fusion', cat: 'ros', level: 'Multi-Sensor Data Fusion' },
    { label: 'EKF', cat: 'ros', level: 'Extended Kalman Filter' },
    { label: 'RANSAC', cat: 'ros', level: 'Model Fitting & Outlier Rejection' },

    // UAV & FLIGHT SYSTEMS
    { label: 'ArduPilot', cat: 'uav', level: 'Autopilot Firmware' },
    { label: 'PX4', cat: 'uav', level: 'Autopilot Flight Stack' },
    { label: 'Pixhawk', cat: 'uav', level: 'Flight Controller Hardware' },
    { label: 'MAVLink', cat: 'uav', level: 'Telemetry Protocol' },
    { label: 'MAVSDK', cat: 'uav', level: 'API for UAV Autonomy' },
    { label: 'DroneKit', cat: 'uav', level: 'Python Drone Control' },
    { label: 'QGroundControl', cat: 'uav', level: 'Ground Control Station' },
    { label: 'Mission Planner', cat: 'uav', level: 'GCS & Mission Design' },
    { label: 'ArduPilot SITL', cat: 'uav', level: 'Software-In-The-Loop Sim' },
    { label: 'PID Control', cat: 'uav', level: 'Feedback Control Loops' },

    // COMPUTER VISION & PERCEPTION
    { label: 'OpenCV', cat: 'vision', level: 'Computer Vision Pipeline' },
    { label: 'YOLOv8', cat: 'vision', level: 'Real-Time Object Detection' },
    { label: 'YOLOv4-Tiny', cat: 'vision', level: 'Lightweight AI Detection' },
    { label: 'ArUco', cat: 'vision', level: 'Fiducial Marker Tracking' },
    { label: 'Visual Servoing', cat: 'vision', level: 'Vision-Guided Control' },
    { label: 'Pinhole Camera Model', cat: 'vision', level: 'Camera Calibration & Optics' },
    { label: 'ArUco Marker Geolocation', cat: 'vision', level: 'Spatial Position Estimation' },
    { label: 'ORB-SLAM3', cat: 'vision', level: 'Visual-Inertial SLAM' },

    // EMBEDDED SYSTEMS & ELECTRONICS
    { label: 'ESP32-S3', cat: 'hw', level: 'Dual-Core Microcontroller' },
    { label: 'ESP32-CAM', cat: 'hw', level: 'Wi-Fi Vision Module' },
    { label: 'Arduino', cat: 'hw', level: 'Microcontroller Prototyping' },
    { label: 'STM32', cat: 'hw', level: 'ARM Cortex MCU' },
    { label: 'UART / I²C / SPI / PWM', cat: 'hw', level: 'Bus & Control Protocols' },
    { label: 'MPU9250 / MPU6050', cat: 'hw', level: 'Inertial Measurement Units' },
    { label: 'Encoder Motors', cat: 'hw', level: 'Wheel & Joint Odometry' },
    { label: 'Barometer', cat: 'hw', level: 'Pressure & Altitude Sensing' },
    { label: 'NRF24L01 / LoRa', cat: 'hw', level: 'Wireless RF Modules' },
    { label: 'ST7920 Display', cat: 'hw', level: 'SPI LCD Display' },
    { label: 'Custom MOSFET ESC', cat: 'hw', level: 'Motor Speed Controller' },

    // COMPUTE & SENSORS
    { label: 'Raspberry Pi 4/5', cat: 'hw', level: 'Single-Board Computer' },
    { label: 'NVIDIA Jetson Nano/AGX Xavier', cat: 'hw', level: 'Edge AI Compute' },
    { label: 'RPLidar A1M8 / LiDAR', cat: 'hw', level: 'Laser Distance & 2D SLAM' },
    { label: 'Raspberry Pi Camera v3 NoIR', cat: 'hw', level: 'Infrared & Optics Sensor' },

    // SIMULATION & ENGINEERING TOOLS
    { label: 'Gazebo', cat: 'tools', level: '3D Physics Simulator' },
    { label: 'RViz2', cat: 'tools', level: 'ROS 2 Visualization Tool' },
    { label: 'MuJoCo', cat: 'tools', level: 'Physics Engine' },
    { label: 'MATLAB / Simulink', cat: 'tools', level: 'System Modeling' },
    { label: 'Fusion 360', cat: 'tools', level: 'CAD & Mechanical Design' },
    { label: '3D Printing', cat: 'tools', level: 'Additive Manufacturing' },
    { label: 'TinkerCAD', cat: 'tools', level: 'Schematic Prototyping' },
    { label: 'Git', cat: 'tools', level: 'Version Control System' },
    { label: 'Linux (Ubuntu 22.04)', cat: 'tools', level: 'Primary Operating System' }
  ];
  const text = $('#skillText');
  text.innerHTML = Object.entries(categories).map(([k, c]) => `<dt>${c.label}</dt><dd>${rawSkills.filter(s => s.cat === k).map(s => s.label).join(', ')}</dd>`).join('');

  const NS = 'http://www.w3.org/2000/svg', info = $('#graphInfo'), help = info.textContent;
  const make = (tag, attrs, parent) => {
    const el = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    parent.appendChild(el);
    return el;
  };
  const ruler = document.createElement('canvas').getContext('2d');
  const widthOf = (label, size) => { ruler.font = `700 ${size}px Barlow`; return ruler.measureText(label).width + 26; };

  let nodes = [], links = [], boxes = {}, view, home, cols = 0, anim = 0, active = 'all';

  function addNode(label, cat, x, y, size, kind, level) {
    const color = cat ? categories[cat].color : '#e6edf5';
    const w = widthOf(label, size), h = size + 18;
    const g = make('g', { class: `node ${kind}`, tabindex: 0 }, svg);
    make('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: h / 2, fill: kind === 'leaf' ? '#121a2b' : color, stroke: color, 'stroke-width': 2 }, g);
    make('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': size, fill: kind === 'leaf' ? '#e6edf5' : '#07101c' }, g).textContent = label;
    const node = { g, x, y, ox: x, oy: y, cat, w, label, level };
    nodes.push(node);
    return node;
  }
  const addLink = (a, b, cat) => links.push({ a, b, el: make('path', { fill: 'none', stroke: categories[cat].color, 'stroke-width': 1.5, 'data-cat': cat }, svg) });
  const underlay = () => links.forEach(l => svg.prepend(l.el));
  function place() {
    nodes.forEach(n => n.g.setAttribute('transform', `translate(${n.x} ${n.y})`));
    links.forEach(({ a, b, el }) => el.setAttribute('d', `M${a.x} ${a.y}C${a.x} ${(a.y + b.y) / 2} ${b.x} ${(a.y + b.y) / 2} ${b.x} ${b.y}`));
  }

  // One column per group on wide screens, fewer as the box narrows
  function build() {
    const next = svg.clientWidth >= 900 ? 3 : svg.clientWidth >= 560 ? 2 : 1;
    if (next === cols) return;
    cols = next;
    svg.replaceChildren();
    nodes = []; links = []; boxes = {};
    const CW = 400, ROW = 40, total = cols * CW;
    const heights = new Array(cols).fill(110), pending = [];
    Object.entries(categories).forEach(([cat, c]) => {
      // Flow the skills into centred rows
      const rows = [[]];
      let used = 0;
      rawSkills.filter(s => s.cat === cat).forEach(s => {
        const w = widthOf(s.label, 14) + 8;
        if (used + w > CW - 30 && rows.at(-1).length) { rows.push([]); used = 0; }
        rows.at(-1).push({ ...s, w });
        used += w;
      });
      const col = heights.indexOf(Math.min(...heights)), top = heights[col], x = col * CW + CW / 2;
      const h = 60 + rows.length * ROW;
      boxes[cat] = { x: col * CW, y: top - 30, w: CW, h: h + 20 };
      heights[col] += h + 44;
      pending.push({ cat, label: c.label, x, top, rows });
    });
    // Links first so that nodes sit on top of them
    const root = { x: total / 2, y: 26 };
    pending.forEach(p => {
      p.hubAt = { x: p.x, y: p.top };
      addLink(root, p.hubAt, p.cat);
    });
    pending.forEach(p => {
      const hub = addNode(p.label, p.cat, p.x, p.top, 18, 'hub');
      links.find(l => l.b === p.hubAt).b = hub;
      p.rows.forEach((row, r) => {
        let at = p.x - row.reduce((sum, s) => sum + s.w, 0) / 2;
        row.forEach(s => {
          const leaf = addNode(s.label, p.cat, at + s.w / 2, p.top + 52 + r * ROW, 14, 'leaf', s.level);
          addLink(hub, leaf, p.cat);
          at += s.w;
        });
      });
    });
    const top = addNode('Autonomous robotics', null, root.x, root.y, 20, 'root');
    links.forEach(l => { if (l.a === root) l.a = top; });
    links.forEach(l => l.el.setAttribute('stroke-opacity', l.a === top ? 0.5 : 0.22));
    home = { x: -20, y: -16, w: total + 40, h: Math.max(...heights) - 10 };
    nodes.forEach(wire);
    underlay();
    place();
    show(active, false);
  }

  function setView(v) {
    view = v;
    svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`);
  }
  function go(to, animate = true) {
    cancelAnimationFrame(anim);
    if (!animate || reduceMotion || !view) return setView({ ...to });
    const from = { ...view }, start = performance.now();
    const tick = now => {
      const k = 1 - Math.pow(1 - Math.min(1, (now - start) / 450), 4);
      setView({ x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, w: from.w + (to.w - from.w) * k, h: from.h + (to.h - from.h) * k });
      if (k < 1) anim = requestAnimationFrame(tick);
    };
    anim = requestAnimationFrame(tick);
  }
  function show(cat, animate = true) {
    active = cat;
    svg.style.aspectRatio = `${home.w} / ${home.h}`;
    go(cat === 'all' ? home : boxes[cat], animate);
    nodes.forEach(n => n.g.classList.toggle('dim', cat !== 'all' && n.cat !== cat));
    press($$('#graphFilterPills [data-cat]'), $(`#graphFilterPills [data-cat="${cat}"]`));
  }
  const zoom = f => go({ x: view.x + view.w * (1 - f) / 2, y: view.y + view.h * (1 - f) / 2, w: view.w * f, h: view.h * f });

  function wire(n) {
    const describe = () => info.textContent = n.level ? `${n.label}: ${n.level}` : n.label;
    n.g.addEventListener('pointerenter', describe);
    n.g.addEventListener('focus', describe);
    n.g.addEventListener('pointerleave', () => info.textContent = help);
    let grab = null, moved = false;
    const point = e => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    n.g.addEventListener('pointerdown', e => {
      moved = false;
      describe();
      if (e.pointerType === 'touch') return;
      const p = point(e);
      grab = { dx: n.x - p.x, dy: n.y - p.y, px: p.x, py: p.y };
      n.g.setPointerCapture(e.pointerId);
    });
    n.g.addEventListener('pointermove', e => {
      if (!grab) return;
      const p = point(e);
      if (Math.hypot(p.x - grab.px, p.y - grab.py) > 4) moved = true;
      n.x = p.x + grab.dx; n.y = p.y + grab.dy;
      place();
    });
    n.g.addEventListener('pointerup', () => grab = null);
    n.g.addEventListener('click', () => { if (!moved && n.cat) show(n.cat); });
  }

  $$('#graphFilterPills [data-cat]').forEach(b => b.addEventListener('click', () => show(b.dataset.cat)));
  $('#zoomIn').addEventListener('click', () => zoom(0.8));
  $('#zoomOut').addEventListener('click', () => zoom(1.25));
  $('#resetSkillZoom').addEventListener('click', () => {
    nodes.forEach(n => { n.x = n.ox; n.y = n.oy; });
    place();
    show('all');
  });
  build();
  new ResizeObserver(build).observe(svg);
}

redirectOldLinks();
initNav();
initProjects();
initViewer();
initCopy();
initCell();
document.fonts.load('700 14px Barlow').then(initSkillsGraph, initSkillsGraph);
