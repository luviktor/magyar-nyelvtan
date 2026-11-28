/* Mentés (localStorage): beállítások, haladás, kitüntetések, szavankénti statisztika. */
(function () {
  var KEY = 'betufutam.v1';

  function defaults() {
    return {
      settings: {
        music: true, sfx: true, voiceURI: null, rate: 0.85,
        wordsPerRound: 8, crt: true, requireCorrection: true, showCategory: true,
        sentence: true, setId: null, showWord: false, character: 'fox', smoothText: true
      },
      player: {
        xp: 0, stars: 0, rounds: 0, bestStreak: 0, streak: 0,
        totalCorrect: 0, totalWrong: 0,
        lastDay: null, dayStreak: 0, bestDayStreak: 0,
        counters: { jump: 0, bridge: 0, pacni: 0, wall: 0, hedge: 0, bird: 0 },
        badges: {},
        chars: {},       // felfedett figurák (a róka mindig elérhető): id -> időpont
        words: {},     // "setId|szó" -> { c, w, s (sorozat), t (utolsó) }
        best: {}         // setId -> legjobb pontszám
      }
    };
  }

  function merge(base, over) {
    if (!over || typeof over !== 'object') return base;
    for (var k in over) {
      if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) && typeof over[k] === 'object') merge(base[k], over[k]);
      else base[k] = over[k];
    }
    return base;
  }

  var Store = {
    data: defaults(),
    ok: true,
    load: function () {
      try {
        var raw = localStorage.getItem(KEY);
        if (raw) this.data = merge(defaults(), JSON.parse(raw));
      } catch (e) { this.ok = false; }
    },
    save: function () {
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { this.ok = false; }
    },
    reset: function () {
      var s = this.data.settings;
      this.data = defaults();
      this.data.settings = s;
      this.save();
    }
  };

  /* ---------------- szintek ---------------- */
  var TITLES = ['Betűpalánta', 'Szócsiszoló', 'Betűvadász', 'Tollforgató', 'Helyesíró lovag',
    'Szómágus', 'Nyelvmester', 'Betűbűvész', 'Helyesírás-hős', 'Betűfutam-legenda'];

  Store.levelInfo = function (xp) {
    if (xp === undefined) xp = this.data.player.xp;
    var lvl = 1;
    function need(n) { return 150 * n * (n - 1) / 2; } // szint n eléréséhez szükséges XP
    while (xp >= need(lvl + 1)) lvl++;
    var a = need(lvl), b = need(lvl + 1);
    return { level: lvl, title: TITLES[Math.min(lvl - 1, TITLES.length - 1)], cur: xp - a, span: b - a, frac: (xp - a) / (b - a) };
  };

  /* ---------------- napi sorozat ---------------- */
  function dayStr(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  Store.today = dayStr;
  Store.touchDay = function () {
    var p = this.data.player, today = dayStr();
    if (p.lastDay === today) return;
    var y = new Date(); y.setDate(y.getDate() - 1);
    p.dayStreak = (p.lastDay === dayStr(y)) ? p.dayStreak + 1 : 1;
    p.bestDayStreak = Math.max(p.bestDayStreak || 0, p.dayStreak);
    p.lastDay = today;
    this.save();
  };

  /* ---------------- szóstatisztika ---------------- */
  Store.wordKey = function (setId, szo) { return setId + '|' + szo; };
  Store.wordStat = function (setId, szo) {
    return this.data.player.words[this.wordKey(setId, szo)] || { c: 0, w: 0, s: 0, t: 0 };
  };
  Store.recordWord = function (setId, szo, correct) {
    var k = this.wordKey(setId, szo);
    var st = this.data.player.words[k] || { c: 0, w: 0, s: 0, t: 0 };
    if (correct) { st.c++; st.s++; } else { st.w++; st.s = 0; }
    st.t = Date.now();
    this.data.player.words[k] = st;
  };
  Store.MASTER = 3; // ennyi egymást követő helyes válasz után "elsajátított" a szó
  Store.isMastered = function (setId, szo) { return this.wordStat(setId, szo).s >= this.MASTER; };

  /* ---------------- kitüntetések ---------------- */
  Store.BADGES = [
    { id: 'elso', name: 'Első lépés', desc: 'Írd be helyesen az első szót!', icon: 'star', col: 'gold' },
    { id: 'kor1', name: 'Célba értél!', desc: 'Teljesíts hibátlanul egy kört!', icon: 'flag', col: 'greenM' },
    { id: 'kor10', name: 'Kitartó futó', desc: 'Teljesíts 10 kört!', icon: 'ten', col: 'teal' },
    { id: 'sor10', name: 'Lángoló toll', desc: '10 helyes válasz egymás után', icon: 'flame', col: 'orange' },
    { id: 'sor25', name: 'Tűzmadár', desc: '25 helyes válasz egymás után', icon: 'flame2', col: 'red' },
    { id: 'hid10', name: 'Hídépítő', desc: 'Építs 10 hidat az árkok fölé!', icon: 'bridge', col: 'brownL' },
    { id: 'ugro10', name: 'Árokugró', desc: 'Ugorj át 10 árkot!', icon: 'jump', col: 'sky' },
    { id: 'pacni10', name: 'Pacni-szelídítő', desc: 'Változtass 10 Pacnit pillangóvá!', icon: 'fly', col: 'purple' },
    { id: 'fal10', name: 'Kockamester', desc: 'Rendezd lépcsővé 10-szer a betűkockákat!', icon: 'block', col: 'pink' },
    { id: 'bokor10', name: 'Duplaugró', desc: 'Ugorj át 10 dupla bokrot!', icon: 'bush', col: 'green' },
    { id: 'madar10', name: 'Villámguggolás', desc: 'Bújj el 10-szer a cinege vagy a lufi elől!', icon: 'bird', col: 'yellow' },
    { id: 'gyors', name: 'Villámujj', desc: 'Írj be helyesen egy szót 4 másodperc alatt!', icon: 'bolt', col: 'cyan' },
    { id: 'het', name: 'A hét mestere', desc: 'Sajátítsd el a heti szókészlet összes szavát!', icon: 'crown', col: 'gold' },
    { id: 'nap3', name: 'Három nap', desc: 'Játssz 3 egymást követő napon!', icon: 'sun', col: 'yellow' },
    { id: 'nap7', name: 'Egész héten át', desc: 'Játssz 7 egymást követő napon!', icon: 'sun2', col: 'orange' }
  ];
  Store.hasBadge = function (id) { return !!this.data.player.badges[id]; };
  /* új kitüntetések kiosztása; visszaadja az újonnan szerzetteket */
  Store.checkBadges = function (ctx) {
    var p = this.data.player, got = [];
    var self = this;
    function give(id, cond) { if (cond && !p.badges[id]) { p.badges[id] = Date.now(); got.push(self.BADGES.filter(function (b) { return b.id === id; })[0]); } }
    give('elso', p.totalCorrect >= 1);
    give('kor1', p.rounds >= 1);
    give('kor10', p.rounds >= 10);
    give('sor10', p.bestStreak >= 10);
    give('sor25', p.bestStreak >= 25);
    give('hid10', p.counters.bridge >= 10);
    give('ugro10', p.counters.jump >= 10);
    give('pacni10', p.counters.pacni >= 10);
    give('fal10', p.counters.wall >= 10);
    give('bokor10', p.counters.hedge >= 10);
    give('madar10', p.counters.bird >= 10);
    give('gyors', ctx && ctx.fast);
    give('het', ctx && ctx.setMastered);
    give('nap3', p.dayStreak >= 3);
    give('nap7', p.dayStreak >= 7);
    if (got.length) this.save();
    return got;
  };

  HT.Store = Store;
})();
