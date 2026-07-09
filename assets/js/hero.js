/* Hero interactions: typed headline, request-log ticker, scroll reveals,
   and the Three.js "exploded stack" background. */
(function(){
  "use strict";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ============ TYPED LINE ============ */
  const phrases = [
    "React frontends that users love.",
    "Pixel-perfect, accessible UIs.",
    "Interfaces with real craft behind them.",
    "Django backends when the feature needs one.",
    "Frontend-first. Full-stack ready."
  ];
  const typedEl = document.getElementById("typed");
  if (reduceMotion){
    typedEl.textContent = phrases[0];
  } else {
    let pi = 0, ci = 0, deleting = false;
    (function tick(){
      const p = phrases[pi];
      typedEl.textContent = p.slice(0, ci);
      let delay = deleting ? 28 : 58;
      if (!deleting && ci === p.length){ delay = 1700; deleting = true; }
      else if (deleting && ci === 0){ deleting = false; pi = (pi+1)%phrases.length; delay = 350; }
      else ci += deleting ? -1 : 1;
      setTimeout(tick, delay);
    })();
  }

  /* ============ TICKER: duplicate track for seamless loop ============ */
  const track = document.getElementById("ticker-track");
  track.innerHTML += track.innerHTML;

  /* ============ SCROLL REVEALS ============ */
  const io = new IntersectionObserver((entries)=>{
    entries.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); }});
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(el=>io.observe(el));

  /* ============ THREE.JS — THE EXPLODED STACK ============ */
  const stage = document.getElementById("stage");
  let renderer, scene, camera, stackGroup, particles, particleData;
  let mouseX = 0, mouseY = 0;

  function makeLabelSprite(text, colorHex){
    const c = document.createElement("canvas");
    c.width = 256; c.height = 96;
    const ctx = c.getContext("2d");
    ctx.font = "700 46px 'JetBrains Mono', monospace";
    ctx.fillStyle = colorHex;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 48);
    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.95 });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(1.7, 0.64, 1);
    return sprite;
  }

  function makeLayer(y, colorNum, labelText, labelColor){
    const group = new THREE.Group();
    const geo = new THREE.BoxGeometry(3.4, 0.16, 2.4);
    // faint fill
    const fill = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color: colorNum, transparent: true, opacity: 0.07
    }));
    // glowing edges
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: colorNum, transparent: true, opacity: 0.9 })
    );
    group.add(fill, edges);
    // inner grid lines on top face for texture
    const gridMat = new THREE.LineBasicMaterial({ color: colorNum, transparent: true, opacity: 0.25 });
    const gridPts = [];
    for (let i = 1; i < 4; i++){
      const x = -1.7 + (3.4 * i / 4);
      gridPts.push(new THREE.Vector3(x, 0.09, -1.2), new THREE.Vector3(x, 0.09, 1.2));
    }
    for (let j = 1; j < 3; j++){
      const z = -1.2 + (2.4 * j / 3);
      gridPts.push(new THREE.Vector3(-1.7, 0.09, z), new THREE.Vector3(1.7, 0.09, z));
    }
    const gridGeo = new THREE.BufferGeometry().setFromPoints(gridPts);
    group.add(new THREE.LineSegments(gridGeo, gridMat));
    // label
    const label = makeLabelSprite(labelText, labelColor);
    label.position.set(2.7, 0.05, 0);
    group.add(label);
    group.position.y = y;
    return group;
  }

  function initThree(){
    const w = stage.clientWidth, h = stage.clientHeight;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(42, w/h, 0.1, 100);
    camera.position.set(2.6, 1.5, 8.2);
    camera.lookAt(1.6, 0, 0);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    stage.appendChild(renderer.domElement);

    stackGroup = new THREE.Group();
    stackGroup.position.x = 2.2; // push stack to the right of hero text
    const uiLayer = makeLayer( 1.5, 0x56C8F0, "UI", "#56C8F0");
    uiLayer.scale.set(1.18, 1.18, 1.18); // frontend layer leads the stack
    stackGroup.add(uiLayer);
    stackGroup.add(makeLayer( 0.0, 0xF5B94B, "API",  "#F5B94B"));
    stackGroup.add(makeLayer(-1.5, 0x3FBF8F, "DATA", "#3FBF8F"));
    scene.add(stackGroup);

    // request/response particles flowing between layers
    const COUNT = 70;
    const positions = new Float32Array(COUNT * 3);
    particleData = [];
    for (let i = 0; i < COUNT; i++){
      const px = (Math.random()*2.8 - 1.4);
      const pz = (Math.random()*1.9 - 0.95);
      const py = Math.random()*3 - 1.5;
      const speed = 0.008 + Math.random()*0.016;
      const dir = Math.random() > 0.5 ? 1 : -1;
      particleData.push({ x: px, z: pz, y: py, speed, dir });
      positions[i*3] = px; positions[i*3+1] = py; positions[i*3+2] = pz;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
      color: 0xE9EEF7, size: 0.05, transparent: true, opacity: 0.85
    }));
    stackGroup.add(particles);

    // subtle ambient starfield
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(220 * 3);
    for (let i = 0; i < 220; i++){
      starPos[i*3]   = Math.random()*30 - 15;
      starPos[i*3+1] = Math.random()*18 - 9;
      starPos[i*3+2] = Math.random()*-14 - 3;
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({
      color: 0x3A4668, size: 0.035, transparent: true, opacity: 0.5
    })));

    window.addEventListener("resize", onResize);
    if (!reduceMotion){
      window.addEventListener("pointermove", (e)=>{
        mouseX = (e.clientX / window.innerWidth) * 2 - 1;
        mouseY = (e.clientY / window.innerHeight) * 2 - 1;
      });
      animate();
    } else {
      renderer.render(scene, camera);
    }
  }

  function onResize(){
    const w = stage.clientWidth, h = stage.clientHeight;
    camera.aspect = w/h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (reduceMotion) renderer.render(scene, camera);
  }

  function animate(){
    requestAnimationFrame(animate);
    stackGroup.rotation.y += 0.0035;
    // parallax toward mouse
    stackGroup.rotation.x += ((mouseY * 0.18) - stackGroup.rotation.x) * 0.04;
    stackGroup.rotation.z += ((mouseX * 0.06) - stackGroup.rotation.z) * 0.04;
    // particles: flow up/down between layers, wrap around
    const pos = particles.geometry.attributes.position.array;
    for (let i = 0; i < particleData.length; i++){
      const p = particleData[i];
      p.y += p.speed * p.dir;
      if (p.y > 1.6){ p.y = -1.6; }
      if (p.y < -1.6){ p.y = 1.6; }
      pos[i*3+1] = p.y;
    }
    particles.geometry.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  }

  if (typeof THREE !== "undefined"){
    try { initThree(); } catch(e){ console.warn("3D stage unavailable:", e); }
  } else {
    console.warn("3D stage unavailable: THREE not loaded");
  }
})();
