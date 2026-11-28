/* Indítás: vászon méretezése, fő ciklus, bemenetek, jelenetváltás. */
(function () {
  var W = HT.W, H = HT.H, UI = HT.UI, Store = HT.Store;
  var canvas = document.getElementById('screen');
  var ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  HT.Font.main = ctx;      // sima betűket csak erre a vászonra rajzolunk
  var typer = document.getElementById('typer');
  var crt = document.getElementById('crt');
  var rotateBox = document.getElementById('rotate');
  var scene = null, sceneName = '';
  var scale = 1;           // CSS-pixel / játékpixel
  var res = 1;             // a vászon fizikai pixelei / játékpixel (a rajzoló kód 320×180-as koordinátákkal dolgozik)
  var MAX_RES = 12;

  /* ---------------- érintőképernyő / billentyűzet ----------------
     HT.touchUI: érintéssel játszik-e (telefon, tablet). Ilyenkor a játék saját képernyő-billentyűzete
     jelenik meg, a rendszer-billentyűzet nem (az fekvő módban a kép nagy részét eltakarná, és a
     szójavaslataival "segítene" a helyesírásban). Ha valódi billentyűt nyomnak, visszavált. */
  function mq(q) { return !!(window.matchMedia && window.matchMedia(q).matches); }
  HT.touchUI = mq('(hover: none) and (pointer: coarse)');
  HT.setTouchUI = function (v) {
    v = !!v;
    if (HT.touchUI === v) return;
    HT.touchUI = v;
    typer.readOnly = v;            // biztosíték: érintéses módban a rendszer-billentyűzet ne jöjjön fel
    if (v && document.activeElement === typer) typer.blur();
    resize();
    if (sceneName === 'game' && scene.g) scene.g.onInputMode();
  };
  typer.readOnly = HT.touchUI;

  /* ---------------- teljes képernyő fekvő módban ----------------
     A böngésző csak felhasználói műveletre (koppintásra) enged teljes képernyőt, ezért: ha a telefon
     fekvő helyzetben van, az első koppintás teljes képernyőre vált, és fekvő módba rögzíti a kijelzőt.
     (A kezdőképernyőre telepített alkalmazás – manifest.webmanifest – eleve teljes képernyőn, fekve indul.) */
  function landscape() { return window.innerWidth > window.innerHeight; }
  function fullscreenNow() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement) || mq('(display-mode: fullscreen)');
  }
  function lockLandscape() {
    try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(function () { }); } catch (e) { }
  }
  HT.enterFullscreen = function () {
    if (fullscreenNow()) return;
    var el = document.documentElement;
    var req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return;
    try {
      var p = req.call(el, { navigationUI: 'hide' });
      if (p && p.then) p.then(lockLandscape, function () { }); else lockLandscape();
    } catch (e) { }
  };

  /* ---------------- méretezés ----------------
     A vászon a képernyő fizikai felbontásán rajzol (nem 320×180-on, amit utána felnagyít a böngésző),
     így a szöveg éles és sima lehet. A pixel-art mégis pixelpontos marad: a játékpixel egész
     számú fizikai pixel (nearest-neighbor nagyítás, kikapcsolt simítással). */
  function resize() {
    var dpr = window.devicePixelRatio || 1;
    var vw = window.innerWidth, vh = window.innerHeight;
    // álló telefonon túl kicsi lenne a kép: "fordítsd el" kérés (tableten álló helyzetben is elfér)
    var portrait = HT.touchUI && vh > vw && vw / W < 2;
    if (portrait !== document.body.classList.contains('portrait')) {
      document.body.classList.toggle('portrait', portrait);
      if (portrait && sceneName === 'game' && scene.g && !scene.g.paused) scene.g.pause();
    }
    var ds = Math.min(vw * dpr / W, vh * dpr / H);        // fizikai pixel / játékpixel
    ds = ds >= 2 ? Math.floor(ds) : ds;
    if (/[?&]shot=1/.test(location.search)) { ds = 2.5 * dpr; document.body.style.alignItems = 'flex-start'; document.body.style.justifyContent = 'flex-start'; }
    scale = ds / dpr;
    var r = Math.min(MAX_RES, Math.max(2, Math.ceil(ds)));
    if (r !== res) { res = r; canvas.width = W * res; canvas.height = H * res; }
    canvas.style.width = Math.floor(W * ds) / dpr + 'px';
    canvas.style.height = Math.floor(H * ds) / dpr + 'px';
    crt.style.setProperty('--sp', Math.max(2, scale) + 'px');
    crt.style.setProperty('--sl', Math.max(1, scale / 3) + 'px');
  }
  window.addEventListener('resize', resize);
  document.addEventListener('fullscreenchange', resize);
  resize();

  HT.applyCRT = function () { crt.classList.toggle('on', !!Store.data.settings.crt); };
  HT.applyFont = function () { HT.Font.smooth = Store.data.settings.smoothText !== false; };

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

  /* ---------------- bemenet ----------------
     Egér és érintés közösen (Pointer Events). Érintésnél a koppintás után a böngésző azonnal
     "pointerleave"-et küld – ezért a pozíciót csak egérnél töröljük kilépéskor, érintésnél pedig a
     kattintás feldolgozása után (UI.mouse.lift). Több ujj: minden lenyomás külön bekerül a UI.taps-be. */
  function toLocal(e) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }
  canvas.addEventListener('pointermove', function (e) {
    var p = toLocal(e);
    var pt = UI.pointers[e.pointerId];
    if (pt) { pt.x = p.x; pt.y = p.y; }
    if (e.pointerId === UI.mouse.id || (!UI.mouse.down && e.pointerType === 'mouse')) {
      UI.mouse.x = p.x; UI.mouse.y = p.y; UI.mouse.moved = true;
    }
  });
  canvas.addEventListener('pointerdown', function (e) {
    var p = toLocal(e);
    if (e.pointerType !== 'mouse') HT.setTouchUI(true);
    UI.pointers[e.pointerId] = { x: p.x, y: p.y };
    UI.taps.push({ x: p.x, y: p.y, id: e.pointerId });
    UI.mouse.x = p.x; UI.mouse.y = p.y; UI.mouse.down = true; UI.mouse.id = e.pointerId;
    UI.mouse.lift = e.pointerType !== 'mouse';
    e.preventDefault();
  });
  function pointerEnd(e, cancel) {
    delete UI.pointers[e.pointerId];
    if (e.pointerId !== UI.mouse.id) return false;
    if (UI.mouse.down && !cancel) UI.mouse.clicked = true;
    UI.mouse.down = false;
    return true;
  }
  window.addEventListener('pointerup', function (e) {
    pointerEnd(e, false);
    if (!HT.activated && sceneName === 'boot') HT.Scenes.boot.activate();
    // koppintás fekvő telefonon (vagy a "fordítsd el" képernyőn): teljes képernyő + fekvő rögzítés
    if (e.pointerType !== 'mouse' && HT.touchUI && (landscape() || document.body.classList.contains('portrait'))) HT.enterFullscreen();
  });
  window.addEventListener('pointercancel', function (e) { pointerEnd(e, true); });
  canvas.addEventListener('pointerleave', function (e) {
    if (e.pointerType === 'mouse' && !UI.mouse.down) { UI.mouse.x = -1; UI.mouse.y = -1; }
  });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  if (rotateBox) rotateBox.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // valódi (fizikai) billentyű? – a rendszer-billentyűzetek gyakran "Unidentified"/229 kódot küldenek
  function physicalKey(e) {
    if (e.isComposing || e.keyCode === 229 || !e.key || e.key === 'Unidentified') return false;
    return e.key.length === 1 || /^(Enter|Backspace|Escape|Tab|Arrow)/.test(e.key);
  }

  window.addEventListener('keydown', function (e) {
    if (HT.touchUI && physicalKey(e)) HT.setTouchUI(false);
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
    ctx.setTransform(res, 0, 0, res, 0, 0);     // innentől 320×180-as játékkoordinátákban rajzolunk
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
  HT.applyFont();
  document.body.classList.remove('loading');
  HT.go('boot');
  requestAnimationFrame(frame);

  // fejlesztéshez: ?skip=1 kihagyja az indítóképernyőt
  if (/[?&]skip=1/.test(location.search)) { HT.activate(); HT.go('title'); }
})();
