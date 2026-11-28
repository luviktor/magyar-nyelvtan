/* Szókészletek, kategóriák, pakli összeállítása és a válasz ellenőrzése. */
(function () {
  /* Kategória -> akadály. Új kategória felvételéhez elég ide egy sor (és egy meglévő akadálytípus). */
  var CATS = {
    jly:         { name: 'j vagy ly?',             long: 'j vagy ly',                       obstacle: 'pacni',
                   tip: 'A j és az ly ugyanúgy hangzik – a szó helyesírását meg kell jegyezni. Segít, ha rokon szót keresel (pl. folyik – folyó).' },
    hasonulas:   { name: 'Hasonulás',              long: 'hasonulás (teljes vagy részleges)', obstacle: 'wall',
                   tip: 'Kiejtéskor a hangok hasonulnak egymáshoz, de írásban megtartjuk a szótő és a toldalék eredeti alakját.' },
    dupla:       { name: 'Dupla mássalhangzó',     long: 'hosszú (dupla) mássalhangzó',     obstacle: 'hedge',
                   tip: 'Figyeld meg, hol hosszú a mássalhangzó! Kétjegyű betűnél csak az első jegyet kettőzzük: ty + ty = tty.' },
    egybekulon:  { name: 'Egybe vagy külön?',      long: 'egybeírás vagy különírás',        obstacle: 'gap',
                   tip: 'Ha a két szó együtt egy új dolgot nevez meg, egybeírjuk. Ha csak azt mondjuk meg, milyen valami, külön írjuk.' },
    maganhangzo: { name: 'Hosszú vagy rövid?',     long: 'hosszú vagy rövid magánhangzó',   obstacle: 'bird',
                   tip: 'Hallgasd meg jól a magánhangzót: rövid (o, ö, u, ü, i) vagy hosszú (ó, ő, ú, ű, í)?' }
  };

  var Words = { CATS: CATS };

  Words.sets = function () {
    var s = (window.HT_SZOKESZLETEK || []).filter(function (x) { return x && x.szavak && x.szavak.length; });
    s.forEach(function (set) {
      set.szavak.forEach(function (w) { if (!CATS[w.tipus]) console.warn('Ismeretlen tipus:', w.tipus, w.szo); });
    });
    return s;
  };

  function parseDay(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }

  /* Az aktuális heti készlet: amelyiknek a dátumtartományába esik a mai nap; különben a legutóbbi elkezdett. */
  Words.currentSet = function (date) {
    var sets = Words.sets();
    if (!sets.length) return null;
    date = date || new Date();
    var today = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    var best = null;
    for (var i = 0; i < sets.length; i++) {
      var st = sets[i];
      if (st.kezdet && st.veg && parseDay(st.kezdet) <= today && today <= parseDay(st.veg)) return st;
      if (st.kezdet && parseDay(st.kezdet) <= today && (!best || parseDay(st.kezdet) > parseDay(best.kezdet))) best = st;
    }
    return best || sets[sets.length - 1];
  };

  Words.isCurrent = function (set) { return Words.currentSet() === set; };

  Words.byId = function (id) {
    var s = Words.sets();
    for (var i = 0; i < s.length; i++) if (s[i].id === id) return s[i];
    return null;
  };

  Words.activeSet = function () {
    var id = HT.Store.data.settings.setId;
    return (id && Words.byId(id)) || Words.currentSet();
  };

  /* Pakli: n szó, túlnyomórészt az aktív készletből, kisebb részben ismétlés a korábbiakból.
     A még nem begyakorolt és a gyakran elrontott szavak nagyobb eséllyel kerülnek elő. */
  Words.buildDeck = function (set, n, mustInclude) {
    var St = HT.Store;
    function weight(setId, w) {
      var st = St.wordStat(setId, w.szo);
      var m = st.s >= St.MASTER;
      return (m ? 0.45 : 1.2) + Math.min(st.w, 4) * 0.6 + (st.c === 0 ? 0.5 : 0);
    }
    function wpick(pool, k) {
      var out = [];
      pool = pool.slice();
      while (out.length < k && pool.length) {
        var tot = 0, i;
        for (i = 0; i < pool.length; i++) tot += pool[i].wt;
        var r = Math.random() * tot;
        for (i = 0; i < pool.length; i++) { r -= pool[i].wt; if (r <= 0) break; }
        i = Math.min(i, pool.length - 1);
        out.push(pool[i]);
        pool.splice(i, 1);
      }
      return out;
    }
    var main = set.szavak.map(function (w) { return { w: w, setId: set.id, wt: weight(set.id, w) }; });
    // ismétlés: korábbi készletekből, elsősorban az elrontott szavak
    var others = [];
    var today = new Date();
    Words.sets().forEach(function (s) {
      if (s === set) return;
      if (s.kezdet && parseDay(s.kezdet) > today) return; // jövőbeli készletből nem ismétlünk
      s.szavak.forEach(function (w) {
        var st = St.wordStat(s.id, w.szo);
        others.push({ w: w, setId: s.id, wt: 0.4 + Math.min(st.w, 4) * 0.9 - (st.s >= St.MASTER ? 0.3 : 0) });
      });
    });
    var nReview = others.length ? Math.min(Math.round(n * 0.2), others.length) : 0;
    var nMain = Math.min(n - nReview, main.length);
    var deck = wpick(main, nMain).concat(wpick(others, n - nMain));
    if (mustInclude && !deck.some(function (d) { return d.w.szo === mustInclude.w.szo && d.setId === mustInclude.setId; })) {
      deck[Math.floor(Math.random() * deck.length)] = mustInclude;
    }
    HT.shuffle(deck);
    // az előbb elrontott szó ne legyen rögtön az első
    if (mustInclude && deck.length > 2 && deck[0].w.szo === mustInclude.w.szo) {
      var j = 1 + Math.floor(Math.random() * Math.min(3, deck.length - 1));
      var t = deck[0]; deck[0] = deck[j]; deck[j] = t;
    }
    return deck.map(function (d) { return { w: d.w, setId: d.setId, cat: CATS[d.w.tipus] || CATS.jly }; });
  };

  /* Normalizálás az összehasonlításhoz */
  Words.normalize = function (s, keepCase) {
    s = String(s || '').normalize('NFC')
      .replace(/[õôŏ]/g, 'ő').replace(/[ÕÔŎ]/g, 'Ő')
      .replace(/[ûũŭ]/g, 'ű').replace(/[ÛŨŬ]/g, 'Ű')
      .replace(/[‐-―]/g, '-')
      .replace(/\s+/g, ' ').trim();
    return keepCase ? s : s.toLocaleLowerCase('hu-HU');
  };

  Words.check = function (answer, entry) {
    return Words.normalize(answer, entry.kisnagy) === Words.normalize(entry.szo, entry.kisnagy);
  };

  /* Betűszintű eltérés (LCS) a hibás és a helyes alak között – a visszajelzéshez.
     Visszaad: { typed: [{ch, ok}], correct: [{ch, ok}] } */
  Words.diff = function (typed, correct) {
    var a = Words.normalize(typed, true), b = correct;
    var al = a.toLocaleLowerCase('hu-HU'), bl = b.toLocaleLowerCase('hu-HU');
    var n = a.length, m = b.length;
    var L = [];
    for (var i = 0; i <= n; i++) { L.push(new Array(m + 1).fill(0)); }
    for (i = n - 1; i >= 0; i--) for (var j = m - 1; j >= 0; j--) {
      L[i][j] = al[i] === bl[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    }
    var ta = [], tb = [];
    i = 0; j = 0;
    while (i < n && j < m) {
      if (al[i] === bl[j]) { ta.push({ ch: a[i], ok: true }); tb.push({ ch: b[j], ok: true }); i++; j++; }
      else if (L[i + 1][j] >= L[i][j + 1]) { ta.push({ ch: a[i], ok: false }); i++; }
      else { tb.push({ ch: b[j], ok: false }); j++; }
    }
    while (i < n) ta.push({ ch: a[i++], ok: false });
    while (j < m) tb.push({ ch: b[j++], ok: false });
    return { typed: ta, correct: tb };
  };

  /* Elsajátítás állapota egy készletben (kategóriánként is) */
  Words.mastery = function (set) {
    var St = HT.Store, res = { total: 0, done: 0, cats: {} };
    if (!set) return res;
    set.szavak.forEach(function (w) {
      var m = St.isMastered(set.id, w.szo);
      res.total++; if (m) res.done++;
      var c = res.cats[w.tipus] || (res.cats[w.tipus] = { total: 0, done: 0 });
      c.total++; if (m) c.done++;
    });
    return res;
  };

  HT.Words = Words;
})();
