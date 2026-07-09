/* "Ship It!" — a 30-second canvas mini-game: catch commits, dodge bugs. */
(function(){
  "use strict";

  const cvs = document.getElementById("game-canvas");
  const ctx = cvs.getContext("2d");
  const W = cvs.width, H = cvs.height;
  const overlay = document.getElementById("g-overlay");
  const startBtn = document.getElementById("g-start");
  const scoreEl = document.getElementById("g-score");
  const hiEl = document.getElementById("g-hi");
  const livesEl = document.getElementById("g-lives");
  const titleEl = document.getElementById("g-title");
  const msgEl = document.getElementById("g-msg");

  let running = false, rafId = null;
  let score = 0, hiScore = 0, lives = 3;
  let player = { x: W/2, w: 88, h: 20, targetX: W/2 };
  let items = [];
  let spawnTimer = 0, spawnEvery = 62; // frames
  let speedBase = 2.2;
  let keys = { left:false, right:false };
  let shake = 0;

  function resetGame(){
    score = 0; lives = 3; items = [];
    spawnTimer = 0; spawnEvery = 62; speedBase = 2.2;
    player.x = W/2; player.targetX = W/2;
    updateHUD();
  }
  function updateHUD(){
    scoreEl.textContent = score;
    hiEl.textContent = hiScore;
    livesEl.textContent = "♥ ".repeat(lives).trim() || "—";
  }
  function spawn(){
    const isBug = Math.random() < 0.28;
    items.push({
      x: 30 + Math.random() * (W - 60),
      y: -20,
      v: speedBase + Math.random() * 1.6,
      bug: isBug,
      rot: Math.random() * Math.PI,
      rotV: (Math.random() - .5) * 0.1
    });
  }
  function drawPlayer(){
    const px = player.x, py = H - 42;
    ctx.save();
    ctx.translate(px, py);
    // pod body
    const grad = ctx.createLinearGradient(-player.w/2, 0, player.w/2, 0);
    grad.addColorStop(0, "#56C8F0");
    grad.addColorStop(1, "#3FBF8F");
    ctx.fillStyle = grad;
    roundRect(-player.w/2, 0, player.w, player.h, 9);
    ctx.fill();
    // label
    ctx.fillStyle = "#07101A";
    ctx.font = "700 11px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("DEPLOY", 0, player.h/2 + 1);
    // thrusters
    ctx.fillStyle = "rgba(245,185,75,.85)";
    ctx.fillRect(-player.w/2 + 10, player.h, 8, 5 + Math.random()*4);
    ctx.fillRect(player.w/2 - 18, player.h, 8, 5 + Math.random()*4);
    ctx.restore();
  }
  function roundRect(x, y, w, h, r){
    ctx.beginPath();
    ctx.moveTo(x+r, y);
    ctx.arcTo(x+w, y, x+w, y+h, r);
    ctx.arcTo(x+w, y+h, x, y+h, r);
    ctx.arcTo(x, y+h, x, y, r);
    ctx.arcTo(x, y, x+w, y, r);
    ctx.closePath();
  }
  function drawItem(it){
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.rotate(it.rot);
    if (it.bug){
      ctx.strokeStyle = "#F06A6A";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-8,-8); ctx.lineTo(8,8);
      ctx.moveTo(8,-8); ctx.lineTo(-8,8);
      ctx.stroke();
      ctx.strokeStyle = "rgba(240,106,106,.35)";
      ctx.beginPath(); ctx.arc(0,0,13,0,Math.PI*2); ctx.stroke();
    } else {
      ctx.fillStyle = "#3FBF8F";
      ctx.beginPath();
      ctx.moveTo(0,-11); ctx.lineTo(11,0); ctx.lineTo(0,11); ctx.lineTo(-11,0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#07101A";
      ctx.font = "700 12px 'JetBrains Mono', monospace";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("✓", 0, 1);
    }
    ctx.restore();
  }
  function drawBackground(){
    ctx.fillStyle = "#070B15";
    ctx.fillRect(0, 0, W, H);
    // faint grid
    ctx.strokeStyle = "rgba(30,39,64,.5)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 40){
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y <= H; y += 40){
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    // "pipeline" landing zone
    ctx.fillStyle = "rgba(63,191,143,.06)";
    ctx.fillRect(0, H-56, W, 56);
    ctx.strokeStyle = "rgba(63,191,143,.3)";
    ctx.setLineDash([6,6]);
    ctx.beginPath(); ctx.moveTo(0, H-56); ctx.lineTo(W, H-56); ctx.stroke();
    ctx.setLineDash([]);
  }
  function loop(){
    if (!running) return;
    // input
    const moveSpeed = 7.5;
    if (keys.left) player.targetX -= moveSpeed;
    if (keys.right) player.targetX += moveSpeed;
    player.targetX = Math.max(player.w/2, Math.min(W - player.w/2, player.targetX));
    player.x += (player.targetX - player.x) * 0.28;

    // spawn
    spawnTimer++;
    if (spawnTimer >= spawnEvery){
      spawnTimer = 0;
      spawn();
      // ramp difficulty
      if (spawnEvery > 30) spawnEvery -= 0.6;
      speedBase += 0.03;
    }

    // update items
    const py = H - 42;
    for (let i = items.length - 1; i >= 0; i--){
      const it = items[i];
      it.y += it.v;
      it.rot += it.rotV;
      // catch?
      if (it.y > py - 8 && it.y < py + player.h + 8 &&
          Math.abs(it.x - player.x) < player.w/2 + 10){
        if (it.bug){
          lives--; shake = 10;
          if (lives <= 0){ items.splice(i,1); updateHUD(); return gameOver(); }
        } else {
          score += 10;
        }
        updateHUD();
        items.splice(i,1);
        continue;
      }
      if (it.y > H + 24) items.splice(i,1);
    }

    // draw
    ctx.save();
    if (shake > 0){ ctx.translate((Math.random()-.5)*shake, (Math.random()-.5)*shake); shake--; }
    drawBackground();
    items.forEach(drawItem);
    drawPlayer();
    ctx.restore();

    rafId = requestAnimationFrame(loop);
  }
  function gameOver(){
    running = false;
    cancelAnimationFrame(rafId);
    if (score > hiScore) hiScore = score;
    updateHUD();
    titleEl.textContent = "Build failed 💥";
    msgEl.innerHTML = "Final score: <b style='color:#3FBF8F'>" + score + "</b>" +
      (score >= hiScore && score > 0 ? " — new high score!" : "") +
      "<br>Every bug is a lesson. Redeploy?";
    startBtn.textContent = "↻ npm run start";
    overlay.classList.remove("hidden");
  }
  let paused = false;
  startBtn.addEventListener("click", ()=>{
    if (!paused) resetGame();
    paused = false;
    overlay.classList.add("hidden");
    running = true;
    loop();
  });
  // keyboard
  window.addEventListener("keydown", (e)=>{
    if (!running) return;
    if (e.key === "ArrowLeft"){ keys.left = true; e.preventDefault(); }
    if (e.key === "ArrowRight"){ keys.right = true; e.preventDefault(); }
  });
  window.addEventListener("keyup", (e)=>{
    if (e.key === "ArrowLeft") keys.left = false;
    if (e.key === "ArrowRight") keys.right = false;
  });
  // pointer / touch
  function pointerX(e){
    const rect = cvs.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    return (clientX - rect.left) * (W / rect.width);
  }
  cvs.addEventListener("pointermove", (e)=>{ if (running) player.targetX = pointerX(e); });
  cvs.addEventListener("touchmove", (e)=>{ if (running){ player.targetX = pointerX(e); e.preventDefault(); } }, { passive:false });

  // pause the game loop when scrolled out of view
  const gameIO = new IntersectionObserver((entries)=>{
    entries.forEach(en=>{
      if (!en.isIntersecting && running){
        running = false;
        paused = true;
        cancelAnimationFrame(rafId);
        titleEl.textContent = "Paused ⏸";
        msgEl.textContent = "Deployment paused while you were away.";
        startBtn.textContent = "▶ resume";
        overlay.classList.remove("hidden");
      }
    });
  }, { threshold: 0.15 });
  gameIO.observe(cvs);

  // initial idle screen render
  drawBackground();
  updateHUD();
})();
