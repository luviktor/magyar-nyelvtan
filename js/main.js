/* Indítás: vászon méretezése, fő ciklus, bemenetek, jelenetváltás. */
(function () {
  var W = HT.W, H = HT.H, UI = HT.UI, Store = HT.Store;
  var canvas = document.getElementById('screen');
  var ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  var typer = document.getElementById('typer');
  var crt = document.getElementById('crt');
  var scene = null, sceneName = '';
  var scale = 1;

  /* ---------------- méretezés (egész szorzó, ha lehet) ---------------- */
  function resize() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var s = Math.min(vw / W, vh / H);
    scale = s >= 2 ? Math.floor(s) : s;
    if (/[?&]shot=1/.test(location.search)) { scale = 2.5; document.body.style.alignItems = 'flex-start'; document.body.style.justifyContent = 'flex-start'; }
    var cw = Math.floor(W * scale), ch = Math.floor(H * scale);
    canvas.style.width = cw + 'px';
    canvas.style.height = ch + 'px';
    var px = Math.max(2, Math.round(scale));
    crt.style.setProperty('--sp', px + 'px');
    crt.style.setProperty('--sl', Math.max(1, Math.round(px / 3)) + 'px');
  }
  window.addEventListener('resize', resize);
  resize();

  HT.applyCRT = function () { crt.classList.toggle('on', !!Store.data.settings.crt); };

  /* ---------------- jelenetek ---------------- */
  HT.go = function (name) {
    if (scene && scene.leave) scene.leave();
    sceneName = name;
    scene = HT.Scenes[name];
    if (scene.enter) scene.enter();
  };

  /* Első felhasználói művelet után: hang + felolvasás engedélyezése */
  HT.activate = function () {
    if (HT.activated) return;
    HT.activated = true;
    var s = Store.data.settings;
    HT.Audio.init();
    HT.Audio.setSfx(s.sfx);
    HT.Audio.setMusic(s.music);
    if (s.music) HT.Audio.startMusic();
    HT.Speech.rate = s.rate;
    HT.Speech.loadVoices();
    // néhány böngésző csak felhasználói művelet után "ébreszti" a felolvasót
    try { var u = new SpeechSynthesisUtterance(' '); u.volume = 0; window.speechSynthesis.speak(u); } catch (e) { }
  };

  /* ---------------- bemenet ---------------- */
  function toLocal(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }
  canvas.addEventListener('pointermove', function (e) {
    var p = toLocal(e);
    UI.mouse.x = p.x; UI.mouse.y = p.y; UI.mouse.moved = true;
  });
  canvas.addEventListener('pointerdown', function (e) {
    var p = toLocal(e);
    UI.mouse.x = p.x; UI.mouse.y = p.y; UI.mouse.down = true;
    e.preventDefault();
  });
  window.addEventListener('pointerup', function (e) {
    if (UI.mouse.down) { UI.mouse.clicked = true; }
    UI.mouse.down = false;
    if (!HT.activated && sceneName === 'boot') HT.Scenes.boot.activate();
  });
  canvas.addEventListener('pointerleave', function () { UI.mouse.x = -1; UI.mouse.y = -1; });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  window.addEventListener('keydown', function (e) {
    if (!HT.activated && sceneName !== 'boot') HT.activate();
    if (e.key === 'm' && document.activeElement !== typer && sceneName !== 'boot') {
      var s = Store.data.settings; s.music = !s.music; HT.Audio.setMusic(s.music); Store.save();
      return;
    }
    if (scene && scene.onKey && scene.onKey(e)) e.preventDefault();
    else if (e.key === 'Tab') e.preventDefault();
  });

  var prevVal = '';
  typer.addEventListener('input', function () {
    if (scene && scene.onInput) scene.onInput(prevVal, typer.value);
    prevVal = typer.value;
  });
  typer.addEventListener('focus', function () { prevVal = typer.value; });

  // ha az ablak elveszti a fókuszt játék közben: szünet
  window.addEventListener('blur', function () {
    if (sceneName === 'game' && scene.g && !scene.g.paused && ['challenge', 'run', 'approach', 'feedback'].indexOf(scene.g.state) >= 0) scene.g.pause();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { HT.Speech.cancel(); if (HT.Audio.ctx) HT.Audio.ctx.suspend(); }
    else if (HT.Audio.ctx && HT.activated) HT.Audio.ctx.resume();
  });

  /* ---------------- fő ciklus ---------------- */
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(1 / 30, (now - last) / 1000);
    last = now;
    UI.beginFrame(dt);
    if (scene.update) scene.update(dt);
    ctx.imageSmoothingEnabled = false;
    scene.draw(ctx, dt);
    UI.drawToasts(ctx, dt);
    UI.endFrame();
    UI.mouse.moved = false;
    requestAnimationFrame(frame);
  }

  /* ---------------- indítás ---------------- */
  Store.load();
  HT.Speech.rate = Store.data.settings.rate;
  HT.Speech.init();
  HT.World.init('alap');
  HT.applyCRT();
  document.body.classList.remove('loading');
  HT.go('boot');
  requestAnimationFrame(frame);

  // fejlesztéshez: ?skip=1 kihagyja az indítóképernyőt
  if (/[?&]skip=1/.test(location.search)) { HT.activate(); HT.go('title'); }
})();
