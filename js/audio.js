/* Chiptune hangok (SID-hangulat) Web Audio API-val – minden hang szintetizált, nincs hangfájl. */
(function () {
  var A = {
    ctx: null, master: null, sfxBus: null, musicBus: null,
    musicOn: true, sfxOn: true,
    _waves: {}, _noise: null,
    _musicTimer: null, _step: 0, _nextTime: 0, _duck: 1, _musicLevel: 0.32
  };

  A.init = function () {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    A.ctx = new AC();
    A.master = A.ctx.createGain(); A.master.gain.value = 0.8;
    var comp = A.ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    A.master.connect(comp); comp.connect(A.ctx.destination);
    A.sfxBus = A.ctx.createGain(); A.sfxBus.gain.value = 0.55; A.sfxBus.connect(A.master);
    A.musicBus = A.ctx.createGain(); A.musicBus.gain.value = 0; A.musicBus.connect(A.master);
    // fehér zaj puffer
    var len = A.ctx.sampleRate * 1;
    var buf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    A._noise = buf;
  };

  function pulseWave(duty) {
    var key = 'p' + duty;
    if (A._waves[key]) return A._waves[key];
    var n = 48, re = new Float32Array(n), im = new Float32Array(n);
    for (var k = 1; k < n; k++) { im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty); }
    var w = A.ctx.createPeriodicWave(re, im);
    A._waves[key] = w;
    return w;
  }

  /* Egy hang: type = 'square'|'triangle'|'sawtooth'|'sine'|'p12'|'p25' */
  function tone(type, f0, f1, dur, vol, when, bus, opts) {
    if (!A.ctx) return;
    opts = opts || {};
    var t = (when || A.ctx.currentTime);
    var o = A.ctx.createOscillator();
    if (type === 'p12') o.setPeriodicWave(pulseWave(0.125));
    else if (type === 'p25') o.setPeriodicWave(pulseWave(0.25));
    else o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    if (opts.vib) {
      var lfo = A.ctx.createOscillator(), lg = A.ctx.createGain();
      lfo.frequency.value = opts.vib; lg.gain.value = f0 * 0.03;
      lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + dur + 0.05);
    }
    var g = A.ctx.createGain();
    var att = opts.att || 0.004, rel = opts.rel || dur;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + att);
    if (opts.sustain) {
      g.gain.setValueAtTime(vol, t + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    } else g.gain.exponentialRampToValueAtTime(0.0001, t + rel);
    o.connect(g); g.connect(bus || A.sfxBus);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noise(dur, vol, f0, f1, when, type, bus, q) {
    if (!A.ctx) return;
    var t = when || A.ctx.currentTime;
    var s = A.ctx.createBufferSource();
    s.buffer = A._noise;
    var f = A.ctx.createBiquadFilter();
    f.type = type || 'bandpass';
    f.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    f.Q.value = q || 1;
    var g = A.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus || A.sfxBus);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }

  function note(n) { // MIDI -> Hz
    return 440 * Math.pow(2, (n - 69) / 12);
  }
  var NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  function n2m(s) { // 'C5' -> midi
    var m = s.match(/^([A-G]#?)(\d)$/);
    return 12 * (parseInt(m[2], 10) + 1) + NOTE[m[1]];
  }

  /* ---------------- hangeffektek ---------------- */
  var S = {
    jump: function () { tone('p25', 280, 640, 0.16, 0.22); },
    djump: function () { tone('p25', 520, 1250, 0.14, 0.2); tone('triangle', 1600, 2400, 0.12, 0.12, A.ctx.currentTime + 0.05); },
    land: function () { noise(0.07, 0.25, 500, 200, 0, 'lowpass'); },
    step: function () { noise(0.03, 0.05, 900, 600, 0, 'lowpass'); },
    coin: function () { var t = A.ctx.currentTime; tone('p25', 988, 988, 0.07, 0.16, t); tone('p25', 1319, 1319, 0.22, 0.16, t + 0.07); },
    type: function () { tone('triangle', 1400 + Math.random() * 300, 900, 0.025, 0.08); },
    erase: function () { tone('triangle', 500, 380, 0.03, 0.08); },
    accent: function () { tone('triangle', 1800, 1500, 0.04, 0.1); },
    move: function () { tone('p12', 660, 660, 0.04, 0.12); },
    select: function () { var t = A.ctx.currentTime; tone('p25', 784, 784, 0.05, 0.15, t); tone('p25', 1175, 1175, 0.09, 0.15, t + 0.05); },
    back: function () { var t = A.ctx.currentTime; tone('p25', 784, 784, 0.05, 0.13, t); tone('p25', 523, 523, 0.09, 0.13, t + 0.05); },
    correct: function () {
      var t = A.ctx.currentTime, ns = [72, 76, 79, 84];
      for (var i = 0; i < ns.length; i++) tone('p12', note(ns[i]), note(ns[i]), 0.12, 0.17, t + i * 0.06);
      tone('triangle', note(96), note(96), 0.25, 0.08, t + 0.24);
    },
    wrong: function () {
      var t = A.ctx.currentTime;
      tone('square', 330, 320, 0.18, 0.12, t, null, { vib: 9 });
      tone('square', 262, 240, 0.32, 0.12, t + 0.2, null, { vib: 9 });
    },
    bonk: function () { tone('square', 180, 55, 0.18, 0.25); noise(0.1, 0.3, 300, 100, 0, 'lowpass'); },
    splash: function () {
      var t = A.ctx.currentTime;
      noise(0.5, 0.35, 2200, 400, t, 'bandpass', null, 0.7);
      for (var i = 0; i < 5; i++) tone('sine', 500 + Math.random() * 600, 1200 + Math.random() * 600, 0.06, 0.08, t + 0.15 + i * 0.07);
    },
    fall: function () { tone('sine', 1300, 180, 0.55, 0.16, 0, null, { sustain: true }); },
    plank: function (i) { var f = 330 * Math.pow(1.12, i || 0); tone('triangle', f, f * 0.6, 0.07, 0.25); noise(0.04, 0.15, 1800, 1200); },
    crack: function () { noise(0.25, 0.4, 1200, 300, 0, 'bandpass', null, 0.5); tone('square', 200, 60, 0.25, 0.15); },
    stomp: function () { tone('square', 420, 90, 0.12, 0.22); noise(0.08, 0.2, 1500, 400); },
    poof: function () { noise(0.25, 0.25, 3000, 800, 0, 'highpass'); },
    magic: function () {
      var t = A.ctx.currentTime, ns = [79, 83, 86, 91, 95, 98];
      for (var i = 0; i < ns.length; i++) tone('triangle', note(ns[i]), note(ns[i]), 0.16, 0.11, t + i * 0.05);
    },
    whoosh: function () { noise(0.45, 0.3, 300, 2400, 0, 'bandpass', null, 1.5); },
    chirp: function () { var t = A.ctx.currentTime; tone('sine', 2200, 3300, 0.06, 0.1, t); tone('sine', 2400, 3600, 0.06, 0.1, t + 0.09); },
    crouch: function () { tone('p25', 400, 200, 0.08, 0.15); },
    block: function (i) { var f = note(67 + (i || 0) * 2); tone('p12', f, f, 0.06, 0.15); tone('triangle', f * 2, f * 2, 0.05, 0.06); },
    boing: function () { tone('sine', 180, 520, 0.12, 0.25); tone('sine', 520, 160, 0.2, 0.2, A.ctx.currentTime + 0.12); },
    ink: function () { noise(0.2, 0.35, 700, 200, 0, 'lowpass'); tone('square', 300, 80, 0.2, 0.12); },
    feather: function () { noise(0.3, 0.2, 2500, 1200, 0, 'bandpass', null, 2); },
    // figuránkénti akadályjelenetek
    gnaw: function () { var t = A.ctx.currentTime; noise(0.05, 0.3, 2600, 1600, t, 'bandpass', null, 2.5); noise(0.05, 0.25, 2000, 1200, t + 0.07, 'bandpass', null, 2.5); },
    curl: function () { tone('sine', 260, 900, 0.14, 0.2); noise(0.08, 0.12, 3000, 1500, 0, 'highpass'); },
    roll: function () { noise(0.07, 0.12, 500, 300, 0, 'lowpass'); },
    pop: function () { noise(0.14, 0.7, 5000, 700, 0, 'highpass'); tone('square', 1100, 140, 0.06, 0.28); },
    fire: function () { noise(0.7, 0.4, 1000, 280, 0, 'lowpass', null, 0.7); noise(0.6, 0.14, 3200, 1400, 0, 'bandpass', null, 0.8); },
    sizzle: function () { noise(0.5, 0.14, 6500, 3500, 0, 'highpass'); },
    cough: function () { var t = A.ctx.currentTime; noise(0.1, 0.32, 800, 450, t, 'bandpass', null, 1.4); noise(0.12, 0.28, 700, 380, t + 0.18, 'bandpass', null, 1.4); },
    rocket: function () { noise(0.55, 0.38, 500, 2600, 0, 'bandpass', null, 0.8); tone('sawtooth', 110, 620, 0.45, 0.08); },
    fizzle: function () { noise(0.35, 0.22, 1600, 300, 0, 'bandpass', null, 3); tone('square', 320, 90, 0.3, 0.06); },
    howl: function () { var t = A.ctx.currentTime; tone('sine', 430, 780, 0.5, 0.17, t, null, { vib: 6, sustain: true }); tone('sine', 780, 520, 0.7, 0.15, t + 0.5, null, { vib: 6, sustain: true }); tone('triangle', 860, 1560, 0.5, 0.04, t, null, { sustain: true }); },
    roar: function () { tone('sawtooth', 170, 85, 0.45, 0.16, 0, null, { vib: 28 }); noise(0.45, 0.25, 600, 200, 0, 'lowpass'); },
    bell: function () { var t = A.ctx.currentTime; tone('triangle', 2637, 2637, 0.3, 0.1, t); tone('triangle', 3520, 3520, 0.35, 0.08, t + 0.07); tone('triangle', 2637, 2637, 0.3, 0.06, t + 0.16); },
    flap: function () { noise(0.2, 0.38, 450, 1500, 0, 'bandpass', null, 1.1); },
    squirt: function () { noise(0.28, 0.32, 300, 1000, 0, 'lowpass'); tone('sine', 520, 140, 0.22, 0.14); },
    swim: function () { noise(0.09, 0.1, 1400, 700, 0, 'bandpass', null, 1.5); },
    drip: function () { var t = A.ctx.currentTime; tone('sine', 1500, 2400, 0.05, 0.08, t); tone('sine', 1300, 2200, 0.05, 0.06, t + 0.09); },
    stompBig: function () { tone('square', 120, 40, 0.3, 0.3); noise(0.25, 0.4, 400, 100, 0, 'lowpass'); },
    speak: function () { tone('triangle', 880, 880, 0.04, 0.05); },
    tick: function () { tone('p12', 1046, 1046, 0.03, 0.06); },
    fanfare: function () {
      var t = A.ctx.currentTime;
      var mel = [['G4', 0, .12], ['C5', .12, .12], ['E5', .24, .12], ['G5', .36, .3], ['E5', .66, .12], ['G5', .78, .6]];
      for (var i = 0; i < mel.length; i++) {
        var m = n2m(mel[i][0]);
        tone('p25', note(m), note(m), mel[i][2], 0.17, t + mel[i][1], null, { sustain: true });
        tone('triangle', note(m - 12), note(m - 12), mel[i][2], 0.12, t + mel[i][1], null, { sustain: true });
      }
      tone('triangle', note(60 - 12), note(60 - 12), 1.2, 0.18, t + 0.78, null, { sustain: true });
    },
    badge: function () {
      var t = A.ctx.currentTime, ns = [84, 88, 91, 96, 91, 96];
      for (var i = 0; i < ns.length; i++) tone(i % 2 ? 'triangle' : 'p12', note(ns[i]), note(ns[i]), 0.14, 0.12, t + i * 0.07);
    },
    firework: function () { noise(0.6, 0.18, 1500, 200, 0, 'lowpass'); },
    levelup: function () {
      var t = A.ctx.currentTime, ns = [60, 64, 67, 72, 76, 79, 84];
      for (var i = 0; i < ns.length; i++) tone('p25', note(ns[i]), note(ns[i]), 0.1, 0.14, t + i * 0.06);
    }
  };

  A.play = function (name, arg) {
    if (!A.ctx || !A.sfxOn || !S[name]) return;
    try { S[name](arg); } catch (e) { /* hang nélkül is menjen tovább */ }
  };

  /* ---------------- háttérzene (saját szerzemény, C-dúr, 3 szólam + dob) ---------------- */
  var BPM = 126, STEP = 60 / BPM / 4; // tizenhatod
  var CHORDS = [
    ['C4', 'E4', 'G4'], ['A3', 'C4', 'E4'], ['F3', 'A3', 'C4'], ['G3', 'B3', 'D4'],
    ['C4', 'E4', 'G4'], ['A3', 'C4', 'E4'], ['D4', 'F4', 'A4'], ['G3', 'B3', 'D4'],
    ['F3', 'A3', 'C4'], ['G3', 'B3', 'D4'], ['E4', 'G4', 'B4'], ['A3', 'C4', 'E4'],
    ['F3', 'A3', 'C4'], ['G3', 'B3', 'D4'], ['C4', 'E4', 'G4'], ['G3', 'B3', 'D4']
  ];
  var BASS = ['C3', 'A2', 'F2', 'G2', 'C3', 'A2', 'D3', 'G2', 'F2', 'G2', 'E2', 'A2', 'F2', 'G2', 'C3', 'G2'];
  // dallam nyolcadokban, '-' = kitartás, '.' = szünet
  var MEL = [
    'G4 C5 E5 G5 E5 - C5 -', 'A4 C5 E5 A5 G5 - E5 -', 'F5 - A5 - G5 F5 E5 D5', 'D5 - G5 - B4 - D5 -',
    'E5 G5 C6 - B5 G5 E5 -', 'C6 - A5 - E5 - A5 B5', 'C6 - A5 F5 D5 - F5 A5', 'G5 - - - D5 - B4 -',
    'A5 - G5 F5 E5 - C5 -', 'D5 - E5 F5 G5 - - .', 'E5 - G5 B5 G5 - E5 -', 'A5 - - - E5 - C5 -',
    'F5 - E5 F5 A5 - G5 F5', 'E5 - D5 E5 G5 - - .', 'C6 - G5 - E5 - G5 C6', 'B5 - - - D5 - G4 -'
  ];
  var melParsed = MEL.map(function (s) { return s.split(' '); });

  function scheduleStep(step, t) {
    var bar = Math.floor(step / 16) % CHORDS.length, s16 = step % 16;
    var bus = A.musicBus;
    // arpeggio (C64-es gyors akkordbontás)
    var ch = CHORDS[bar];
    var an = n2m(ch[s16 % 3]) + 12;
    tone('p12', note(an), note(an), STEP * 0.9, 0.05, t, bus);
    // basszus nyolcadokban, oktávugrással
    if (s16 % 2 === 0) {
      var bm = n2m(BASS[bar]) + ((s16 / 2) % 2 ? 12 : 0);
      tone('triangle', note(bm), note(bm), STEP * 1.8, 0.2, t, bus, { sustain: true });
    }
    // dallam
    if (s16 % 2 === 0) {
      var e = melParsed[bar][s16 / 2];
      if (e && e !== '-' && e !== '.') {
        var len = 1, k = s16 / 2 + 1;
        while (k < 8 && melParsed[bar][k] === '-') { len++; k++; }
        var mm = n2m(e);
        tone('p25', note(mm), note(mm), STEP * 2 * len * 0.95, 0.11, t, bus, { sustain: true, vib: len > 2 ? 6 : 0 });
      }
    }
    // dob: lábdob 1-re és 3-ra, pergő 2-re és 4-re, lábcin nyolcadokban
    if (s16 === 0 || s16 === 8) tone('sine', 150, 45, 0.12, 0.35, t, bus);
    if (s16 === 4 || s16 === 12) noise(0.1, 0.18, 1800, 900, t, 'bandpass', bus, 0.8);
    if (s16 % 2 === 1) noise(0.03, 0.05, 7000, 7000, t, 'highpass', bus);
  }

  A.startMusic = function () {
    if (!A.ctx || A._musicTimer) return;
    A._nextTime = A.ctx.currentTime + 0.1;
    A._musicTimer = setInterval(function () {
      while (A._nextTime < A.ctx.currentTime + 0.15) {
        scheduleStep(A._step, A._nextTime);
        A._step = (A._step + 1) % (CHORDS.length * 16);
        A._nextTime += STEP;
      }
    }, 30);
    A._applyMusic();
  };
  A.stopMusic = function () {
    if (A._musicTimer) { clearInterval(A._musicTimer); A._musicTimer = null; }
  };
  /* Zene lehalkítása (pl. felolvasás közben). level: 0..1 */
  A.duck = function (level) {
    A._duck = level;
    A._applyMusic();
  };
  A._applyMusic = function () {
    if (!A.ctx) return;
    var target = A.musicOn ? A._musicLevel * A._duck : 0;
    A.musicBus.gain.cancelScheduledValues(A.ctx.currentTime);
    A.musicBus.gain.setTargetAtTime(target, A.ctx.currentTime, 0.15);
  };
  A.setMusic = function (on) {
    A.musicOn = on;
    if (on) A.startMusic();
    A._applyMusic();
  };
  A.setSfx = function (on) { A.sfxOn = on; };

  HT.Audio = A;
})();
