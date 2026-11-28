/* Paletta – C64 ihletésű, de élénkebb, "cuki" színkészlet. */
var HT = window.HT || (window.HT = {});

HT.W = 320;          // belső felbontás (szélesség)
HT.H = 180;          // belső felbontás (magasság)
HT.GROUND_Y = 150;   // a talaj teteje
HT.WATER_Y = 167;    // víz felszíne az árokban

HT.C = {
  clear:   'rgba(0,0,0,0)',
  black:   '#0d0b1a',
  ink:     '#1c1633',   // körvonal
  night:   '#2b2452',
  indigo:  '#3b3a8f',
  blue:    '#4f6bd8',
  sky:     '#6fa8ff',
  skyL:    '#a6d4ff',
  haze:    '#d4ecff',
  cyan:    '#7ee0e8',
  teal:    '#3fa7d6',
  tealD:   '#2a6fa8',
  white:   '#ffffff',
  cream:   '#fff1d6',
  cloud:   '#f2f8ff',
  cloudS:  '#c9dcf5',
  greyL:   '#b9b9cf',
  grey:    '#8a8aa0',
  greyD:   '#55557a',
  greenD:  '#256338',
  green:   '#3f9c4a',
  greenM:  '#5cbf55',
  greenL:  '#8fd463',
  lime:    '#c8ef7a',
  yellow:  '#ffe066',
  gold:    '#f6b93b',
  goldD:   '#c98a1f',
  orange:  '#f0882a',
  orangeD: '#c2571c',
  rust:    '#8f3a1c',
  red:     '#e04848',
  redD:    '#9c2b3a',
  pink:    '#ff8fb1',
  pinkL:   '#ffc2d4',
  purple:  '#8a5cd6',
  purpleD: '#5a3a9c',
  lilac:   '#b9a3f0',
  brown:   '#8b5a2b',
  brownD:  '#5c3a1e',
  brownL:  '#b77b3e',
  tan:     '#d9a066',
  sand:    '#f2d49b',
  paw:     '#43282b',
  mtn:     '#8e9be0',
  mtnL:    '#b3bff2',
  mtnD:    '#6e78c4',
  hill:    '#6cc46a',
  hillD:   '#4ea457',
  water:   '#3a7bd5',
  waterL:  '#7fc4ff',
  waterD:  '#27509c'
};

/* Szín -> 32 bites ABGR (ImageData little-endian) */
HT.u32 = (function () {
  var cache = {};
  return function (hex) {
    if (cache[hex] !== undefined) return cache[hex];
    var v = 0;
    if (hex && hex[0] === '#') {
      var r = parseInt(hex.substr(1, 2), 16), g = parseInt(hex.substr(3, 2), 16), b = parseInt(hex.substr(5, 2), 16);
      v = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
    }
    cache[hex] = v;
    return v;
  };
})();

/* Két szín keverése (0..1) – hex kimenet */
HT.mix = function (a, b, t) {
  var pa = [parseInt(a.substr(1, 2), 16), parseInt(a.substr(3, 2), 16), parseInt(a.substr(5, 2), 16)];
  var pb = [parseInt(b.substr(1, 2), 16), parseInt(b.substr(3, 2), 16), parseInt(b.substr(5, 2), 16)];
  var o = '#';
  for (var i = 0; i < 3; i++) {
    var v = Math.round(pa[i] + (pb[i] - pa[i]) * t);
    o += (v < 16 ? '0' : '') + v.toString(16);
  }
  return o;
};

/* Determinisztikus álvéletlen (hash) – a pálya díszítéséhez */
HT.hash = function (n) {
  n = (n | 0) ^ 0x5bd1e995;
  n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d);
  n = Math.imul(n ^ (n >>> 12), 0x297a2d39);
  n ^= n >>> 15;
  return (n >>> 0) / 4294967296;
};

HT.rand = function (a, b) { return a + Math.random() * (b - a); };
HT.randi = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };
HT.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
HT.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
HT.lerp = function (a, b, t) { return a + (b - a) * t; };
HT.easeOutBack = function (t) { var c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
HT.easeInOut = function (t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
HT.shuffle = function (a) {
  for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
};
