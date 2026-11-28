/* Betűkészlet. Két rajzoló van mögötte, a hívó kódnak nem kell tudnia, melyik dolgozik:

   1) SIMA (alapértelmezett): igazi vektoros betűtípus, a vászon fizikai felbontásán rajzolva
      (lásd main.js: a vászon "magas felbontású", a játék mégis 320×180-as koordinátákkal dolgozik).
      A méretét úgy illesztjük, hogy a szövegek ugyanolyan szélesek legyenek, mint a pixeles
      betűkkel, így az elrendezés (panelek, gombok, sortörés) változatlan marad.
   2) PIXELES: saját bitmap betűkészlet magyar ékezetekkel (á é í ó ö ő ú ü ű – kis- és nagybetűvel).
      Ezt használjuk a kis (pl. betűkocka) sprite-okba rajzoláshoz, a retró indítóképernyőn és a
      logón, illetve ha a Beállításokban kikapcsolják a sima betűket.

   A bitmap betűk sora 12 pixel magas: 3 sor ékezethely + 7 sor betű + 2 sor alsó szár.
   A sima betűket is ehhez a sorhoz igazítjuk: a sor teteje (y) fölött az ékezethely van,
   az alapvonal y + 10 egységnél. */
(function () {
  var G = {
    // --- nagybetűk (7 sor) ---
    'A': '.###.|#...#|#...#|#####|#...#|#...#|#...#',
    'B': '####.|#...#|#...#|####.|#...#|#...#|####.',
    'C': '.###.|#...#|#....|#....|#....|#...#|.###.',
    'D': '####.|#...#|#...#|#...#|#...#|#...#|####.',
    'E': '#####|#....|#....|####.|#....|#....|#####',
    'F': '#####|#....|#....|####.|#....|#....|#....',
    'G': '.###.|#...#|#....|#.###|#...#|#...#|.####',
    'H': '#...#|#...#|#...#|#####|#...#|#...#|#...#',
    'I': '###|.#.|.#.|.#.|.#.|.#.|###',
    'J': '..###|...#.|...#.|...#.|...#.|#..#.|.##..',
    'K': '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#',
    'L': '#....|#....|#....|#....|#....|#....|#####',
    'M': '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#',
    'N': '#...#|#...#|##..#|#.#.#|#..##|#...#|#...#',
    'O': '.###.|#...#|#...#|#...#|#...#|#...#|.###.',
    'P': '####.|#...#|#...#|####.|#....|#....|#....',
    'Q': '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#',
    'R': '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
    'S': '.####|#....|#....|.###.|....#|....#|####.',
    'T': '#####|..#..|..#..|..#..|..#..|..#..|..#..',
    'U': '#...#|#...#|#...#|#...#|#...#|#...#|.###.',
    'V': '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..',
    'W': '#...#|#...#|#...#|#.#.#|#.#.#|##.##|#...#',
    'X': '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
    'Y': '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..',
    'Z': '#####|....#|...#.|..#..|.#...|#....|#####',
    // --- kisbetűk (x-magasság 5 sor, felső szár 7, alsó szár +2) ---
    'a': '.....|.....|.###.|....#|.####|#...#|.####',
    'b': '#....|#....|####.|#...#|#...#|#...#|####.',
    'c': '....|....|.###|#...|#...|#...|.###',
    'd': '....#|....#|.####|#...#|#...#|#...#|.####',
    'e': '.....|.....|.###.|#...#|#####|#....|.###.',
    'f': '..##|.#..|####|.#..|.#..|.#..|.#..',
    'g': '.....|.....|.####|#...#|#...#|#...#|.####|....#|.###.',
    'h': '#....|#....|####.|#...#|#...#|#...#|#...#',
    'i': '#|.|#|#|#|#|#',
    'ı': '.|.|#|#|#|#|#',
    'j': '..#|...|..#|..#|..#|..#|..#|#.#|.#.',
    'k': '#...|#...|#..#|#.#.|##..|#.#.|#..#',
    'l': '#.|#.|#.|#.|#.|#.|.#',
    'm': '.....|.....|##.#.|#.#.#|#.#.#|#.#.#|#.#.#',
    'n': '.....|.....|####.|#...#|#...#|#...#|#...#',
    'o': '.....|.....|.###.|#...#|#...#|#...#|.###.',
    'p': '.....|.....|####.|#...#|#...#|#...#|####.|#....|#....',
    'q': '.....|.....|.####|#...#|#...#|#...#|.####|....#|....#',
    'r': '....|....|#.##|##..|#...|#...|#...',
    's': '.....|.....|.####|#....|.###.|....#|####.',
    't': '.#..|.#..|####|.#..|.#..|.#..|..##',
    'u': '.....|.....|#...#|#...#|#...#|#...#|.####',
    'v': '.....|.....|#...#|#...#|#...#|.#.#.|..#..',
    'w': '.....|.....|#...#|#.#.#|#.#.#|#.#.#|.#.#.',
    'x': '.....|.....|#...#|.#.#.|..#..|.#.#.|#...#',
    'y': '.....|.....|#...#|#...#|#...#|#...#|.####|....#|.###.',
    'z': '.....|.....|#####|...#.|..#..|.#...|#####',
    // --- számok ---
    '0': '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.',
    '1': '.#.|##.|.#.|.#.|.#.|.#.|###',
    '2': '.###.|#...#|....#|...#.|..#..|.#...|#####',
    '3': '####.|....#|....#|.###.|....#|....#|####.',
    '4': '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.',
    '5': '#####|#....|####.|....#|....#|#...#|.###.',
    '6': '.###.|#....|#....|####.|#...#|#...#|.###.',
    '7': '#####|....#|...#.|..#..|.#...|.#...|.#...',
    '8': '.###.|#...#|#...#|.###.|#...#|#...#|.###.',
    '9': '.###.|#...#|#...#|.####|....#|....#|.###.',
    // --- írásjelek, jelek ---
    ' ': '...',
    '.': '.|.|.|.|.|.|#',
    ',': '..|..|..|..|..|..|.#|#.',
    '!': '#|#|#|#|#|.|#',
    '?': '.###.|#...#|...#.|..#..|..#..|.....|..#..',
    ':': '.|.|#|.|.|#|.',
    ';': '..|..|.#|..|..|.#|#.',
    '-': '....|....|....|####|....|....|....',
    '–': '.....|.....|.....|#####|.....|.....|.....',
    '+': '.....|.....|..#..|..#..|#####|..#..|..#..',
    '=': '....|....|####|....|####|....|....',
    '/': '....#|...#.|...#.|..#..|.#...|.#...|#....',
    '(': '.#|#.|#.|#.|#.|#.|.#',
    ')': '#.|.#|.#|.#|.#|.#|#.',
    '\'': '#|#|.|.|.|.|.',
    '"': '#.#|#.#|...|...|...|...|...',
    '„': '...|...|...|...|...|...|#.#|#.#',
    '”': '#.#|#.#|...|...|...|...|...',
    '“': '#.#|#.#|...|...|...|...|...',
    '%': '##..#|##.#.|...#.|..#..|.#...|.#.##|#..##',
    '*': '.....|..#..|#.#.#|.###.|#.#.#|..#..|.....',
    '<': '...#|..#.|.#..|#...|.#..|..#.|...#',
    '>': '#...|.#..|..#.|...#|..#.|.#..|#...',
    '_': '.....|.....|.....|.....|.....|.....|.....|#####',
    '#': '.#.#.|.#.#.|#####|.#.#.|#####|.#.#.|.#.#.',
    '&': '.##..|#..#.|#.#..|.#...|#.#.#|#..#.|.##.#',
    '♥': '.....|.#.#.|#####|#####|.###.|..#..|.....',
    '★': '..#..|..#..|#####|.###.|.###.|##.##|#...#',
    '♪': '..##|..#.|..#.|..#.|###.|###.|....',
    '·': '.|.|.|#|.|.|.',
    '×': '.....|.....|#...#|.#.#.|..#..|.#.#.|#...#',
    '→': '.....|..#..|...#.|#####|...#.|..#..|.....',
    '←': '.....|..#..|.#...|#####|.#...|..#..|.....',
    '↑': '..#..|.###.|#.#.#|..#..|..#..|..#..|..#..',
    '↓': '..#..|..#..|..#..|..#..|#.#.#|.###.|..#..',
    '␣': '.....|.....|.....|.....|.....|#...#|#####',
    '↵': '.....|....#|....#|.#..#|#####|.#...|.....',
    '✓': '.....|....#|...##|#.##.|###..|.#...|.....'
  };

  // ékezetes betűk: alapbetű + ékezet
  var ACC = {
    'á': ['a', 'acute'], 'é': ['e', 'acute'], 'í': ['ı', 'acute'], 'ó': ['o', 'acute'], 'ö': ['o', 'uml'],
    'ő': ['o', 'dac'], 'ú': ['u', 'acute'], 'ü': ['u', 'uml'], 'ű': ['u', 'dac'],
    'Á': ['A', 'acute'], 'É': ['E', 'acute'], 'Í': ['I', 'acute'], 'Ó': ['O', 'acute'], 'Ö': ['O', 'uml'],
    'Ő': ['O', 'dac'], 'Ú': ['U', 'acute'], 'Ü': ['U', 'uml'], 'Ű': ['U', 'dac'],
    'ä': ['a', 'uml'], 'Ä': ['A', 'uml'], 'ô': ['o', 'dac'], 'õ': ['o', 'dac'], 'û': ['u', 'dac']
  };

  var ROWS = 12, TOP = 3; // 3 sor ékezethely a sapkamagasság fölött

  function parse(str) {
    var rows = str.split('|');
    var w = rows[0].length;
    var px = [];
    for (var r = 0; r < rows.length; r++) for (var c = 0; c < rows[r].length; c++) if (rows[r][c] === '#') px.push([c, r + TOP]);
    return { w: w, px: px };
  }

  var glyphs = {};
  for (var k in G) glyphs[k] = parse(G[k]);
  for (var a in ACC) {
    var base = glyphs[ACC[a][0]];
    var kind = ACC[a][1];
    var upper = ACC[a][0] === ACC[a][0].toUpperCase() && ACC[a][0] !== 'ı';
    var w = base.w, c = Math.floor(w / 2);
    // kisbetűnél az ékezet a sapkamagasság tetején (sor 0..1 => TOP-1..TOP), nagybetűnél a fölött
    var y1 = upper ? TOP - 2 : TOP;       // alsó ékezetsor
    var y0 = y1 - 1;                       // felső ékezetsor
    var px = base.px.slice();
    if (kind === 'acute') { px.push([c + 1, y0]); px.push([c, y1]); }
    else if (kind === 'uml') {
      if (w >= 5) { px.push([c - 1, y1]); px.push([c + 1, y1]); }
      else { px.push([0, y1]); px.push([w - 1, y1]); }
    } else if (kind === 'dac') { px.push([c, y0]); px.push([c + 2, y0]); px.push([c - 1, y1]); px.push([c + 1, y1]); }
    if (ACC[a][0] === 'ı') { px = base.px.slice(); px.push([1, y0]); px.push([0, y1]); }
    glyphs[a] = { w: w, px: px };
  }
  var cache = {}; // char|color -> canvas

  function glyphCanvas(ch, color) {
    var key = ch + '|' + color;
    if (cache[key]) return cache[key];
    var g = glyphs[ch] || glyphs['?'];
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, g.w + 2); cv.height = ROWS;
    var x = cv.getContext('2d');
    x.fillStyle = color;
    for (var i = 0; i < g.px.length; i++) x.fillRect(g.px[i][0], g.px[i][1], 1, 1);
    cache[key] = cv;
    return cv;
  }

  function charW(ch) {
    var g = glyphs[ch] || glyphs['?'];
    return g.w;
  }

  function bitmapWidth(text, scale) {
    if (!text.length) return 0;
    var w = 0;
    for (var i = 0; i < text.length; i++) w += charW(text[i]) + 1;
    return (w - 1) * scale;
  }

  /* ---------------- sima (vektoros) betűtípus ---------------- */
  // Tartalék: jól olvasható, minden magyar ékezetet (ő, ű is) tartalmazó rendszerbetűtípusok; az első elérhető nyer.
  // Ezt használjuk, amíg a játékhoz csomagolt Nunito be nem töltődik (lásd lent) – vagy ha nem sikerül betölteni.
  var FALLBACK = '"Verdana", "Segoe UI", "DejaVu Sans", system-ui, sans-serif';
  var FAMILY = FALLBACK;
  var WEIGHT = '400';
  var FIT = 1.0;          // 1 = pontosan olyan széles szöveg, mint a pixeles betűkkel
  var LINE_FIT = 9.4;     // felső + alsó szár együtt legfeljebb ennyi egység (a sortávolság 10)
  var BASELINE = 10;      // az alapvonal a sor tetejétől (3 ékezetsor + 7 sor nagybetű-magasság)
  var OUTLINE = 0.9;      // a körvonal vastagsága (a pixeles körvonal 1 egység)
  var REF = 'Hoppá! Ez most nem sikerült. Írd le helyesen a szót, és nyomj Entert!';

  var measCtx = document.createElement('canvas').getContext('2d');
  var emCache = {}, emCount = 0;
  var size = 10;          // betűméret egy "szorzónyi" pixelre vetítve

  /* A betűméret: akkora, hogy a szöveg ugyanolyan széles legyen, mint a pixeles (FIT) – de ne nagyobb,
     mint amekkorával a legmagasabb felső és a legmélyebb alsó szár még elfér a 10 egységes sortávolságban
     (különben a sorok egymásba érnének). */
  function setupVector() {
    emCache = {}; emCount = 0;
    var byWidth = bitmapWidth(REF, 1) / emWidth(REF) * FIT;
    measCtx.font = WEIGHT + ' 100px ' + FAMILY;
    var lineEm = (measCtx.measureText('ldbkhtf').actualBoundingBoxAscent + measCtx.measureText('gypqj').actualBoundingBoxDescent) / 100;
    var byLine = lineEm > 0 ? LINE_FIT / lineEm : 99;
    size = HT.clamp(Math.min(byWidth, byLine), 8, 13);
  }
  function emWidth(text) {
    var v = emCache[text];
    if (v === undefined) {
      if (++emCount > 4000) { emCache = {}; emCount = 1; }
      measCtx.font = WEIGHT + ' 100px ' + FAMILY;
      v = emCache[text] = measCtx.measureText(text).width / 100;
    }
    return v;
  }
  function vectorWidth(text, scale) { return text.length ? emWidth(text) * size * scale : 0; }

  var Font = {
    LINE: ROWS,
    smooth: true,       // sima betűk bekapcsolva? (Beállítások)
    main: null,         // a fő vászon rajzkörnyezete – csak erre rajzolunk sima betűket (main.js állítja be)
    family: function (f, weight) { if (f) FAMILY = f; if (weight) WEIGHT = weight; setupVector(); },
    has: function (ch) { return !!glyphs[ch]; },
    /* Szélesség a játék pixeleiben. pixel = true: mindenképp a bitmap betűk szélessége. */
    measure: function (text, scale, pixel) {
      scale = scale || 1;
      text = String(text);
      return (this.smooth && !pixel) ? vectorWidth(text, scale) : bitmapWidth(text, scale);
    },
    /* Szöveg kirajzolása. y = a sor teteje (ékezethely).
       opts: align ('center' | 'right'), outline, shadow, thick, colorFn, pixel (mindenképp pixeles betűk) */
    draw: function (ctx, text, x, y, color, scale, opts) {
      text = String(text);
      scale = scale || 1;
      opts = opts || {};
      if (this.smooth && ctx === this.main && !opts.pixel) return this._drawVector(ctx, text, x, y, color, scale, opts);
      var w = bitmapWidth(text, scale);
      if (opts.align === 'center') x = Math.round(x - w / 2);
      else if (opts.align === 'right') x = Math.round(x - w);
      x = Math.round(x); y = Math.round(y);
      if (opts.outline) {
        var o = scale;
        var offs = [[-o, 0], [o, 0], [0, -o], [0, o], [-o, -o], [o, -o], [-o, o], [o, o]];
        if (opts.thick) offs.push([0, 2 * o], [o, 2 * o], [-o, 2 * o]);
        for (var k = 0; k < offs.length; k++) this._raw(ctx, text, x + offs[k][0], y + offs[k][1], opts.outline, scale);
      }
      if (opts.shadow) this._raw(ctx, text, x + scale, y + scale, opts.shadow, scale);
      this._raw(ctx, text, x, y, color, scale, opts.colorFn);
      return w;
    },
    _drawVector: function (ctx, text, x, y, color, scale, opts) {
      var w = vectorWidth(text, scale);
      if (opts.align === 'center') x -= w / 2;
      else if (opts.align === 'right') x -= w;
      var by = y + BASELINE * scale;
      ctx.save();
      ctx.font = WEIGHT + ' ' + (size * scale) + 'px ' + FAMILY;
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      if (opts.outline) {
        ctx.strokeStyle = opts.outline;
        ctx.lineWidth = 2 * OUTLINE * scale;
        ctx.lineJoin = 'round';
        ctx.strokeText(text, x, by);
        if (opts.thick) { ctx.strokeText(text, x, by + 1.5 * scale); }
      }
      if (opts.shadow) { ctx.fillStyle = opts.shadow; ctx.fillText(text, x + scale, by + scale); }
      if (opts.colorFn) {
        for (var i = 0; i < text.length; i++) {
          ctx.fillStyle = opts.colorFn(i, text[i]);
          ctx.fillText(text[i], x + (i ? vectorWidth(text.substr(0, i), scale) : 0), by);
        }
      } else {
        ctx.fillStyle = color;
        ctx.fillText(text, x, by);
      }
      ctx.restore();
      return w;
    },
    _raw: function (ctx, text, x, y, color, scale, colorFn) {
      var cx = x;
      for (var i = 0; i < text.length; i++) {
        var ch = text[i];
        var col = colorFn ? colorFn(i, ch) : color;
        if (ch !== ' ') {
          var cv = glyphCanvas(ch, col);
          ctx.drawImage(cv, 0, 0, cv.width, ROWS, cx, y, cv.width * scale, ROWS * scale);
        }
        cx += (charW(ch) + 1) * scale;
      }
    },
    /* Egyszerű sortördelés adott szélességre */
    wrap: function (text, maxW, scale) {
      var words = String(text).split(' ');
      var lines = [], cur = '';
      for (var i = 0; i < words.length; i++) {
        var t = cur ? cur + ' ' + words[i] : words[i];
        if (this.measure(t, scale) > maxW && cur) { lines.push(cur); cur = words[i]; }
        else cur = t;
      }
      if (cur) lines.push(cur);
      return lines;
    }
  };

  setupVector();

  /* A játékhoz csomagolt Nunito (fonts/Nunito-Variable.ttf, SIL Open Font License – lásd fonts/OFL.txt).
     A css/style.css @font-face-e tölti be; ha megvan, átállunk rá és újraillesztjük a méretét. */
  if (document.fonts && document.fonts.load) {
    document.fonts.load('600 20px "Nunito"').then(function (faces) {
      if (faces && faces.length) Font.family('"Nunito", ' + FALLBACK, '600');
    }).catch(function () { /* marad a tartalék betűtípus */ });
  }

  HT.Font = Font;
})();
