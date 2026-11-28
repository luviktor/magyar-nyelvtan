/* Lúdmilla, a büszke liba – repül: hosszú nyak, narancs csőr, rózsaszín masni. */
(function () {
  var C = HT.C, D = HT.Draw;
  var c = {
    fur: '#fbfbff', furD: '#d6dbec', furL: '#ffffff', cream: '#fbfbff', belly: '#eceff8',
    beak: '#f7a133', beakD: '#d0731d', legU: '#f7a133', legUB: '#d0731d', leg: '#f7a133', legB: '#d0731d',
    wing: '#dde1f0', wingB: '#c3c9df', wingD: '#959ec0', wingT: '#7a83a6', bow: '#ff6f91', bowD: '#c94f6f'
  };
  var WING = {
    down: [[2, -1], [0, 3], [-3, 8], [-6, 11], [-8, 7], [-5, 1]],
    up: [[2, -1], [0, -4], [-3, -10], [-7, -13], [-9, -8], [-5, -2]],
    fold: [[3, -1], [1, 1], [-3, 2], [-7, 1], [-5, -1], [-1, -2]]
  };

  function wing(pb, J, front) {
    var p = J.p, x = J.sx + (front ? 0 : 2), y = J.sy + J.hdy * 0.5 + (front ? 0 : -1);
    var pts = D.wing(pb, x, y, p.flap, p.fold, WING, front ? c.wing : c.wingB);
    if (front) {
      D.path(pb, pts, 0, 2, c.furL);                       // világos elülső él
      D.path(pb, pts, 3, 5, c.wingD);                      // szürke hátsó él
      pb.line(pts[2][0], pts[2][1], pts[3][0], pts[3][1], c.wingT, 2);   // sötétebb evezőtollak
      pb.line(pts[3][0], pts[3][1], pts[4][0], pts[4][1], c.wingT, 1);
    }
  }

  function smallEye(pb, x, y, p, t) {
    switch (p.eye) {
      case 'blink': pb.px(x, y + 1, C.ink); break;
      case 'happy': pb.px(x - 1, y + 1, C.ink); pb.px(x, y, C.ink); pb.px(x + 1, y + 1, C.ink); break;
      case 'hurt': pb.px(x - 1, y - 1, C.ink); pb.px(x, y, C.ink); pb.px(x - 1, y + 1, C.ink); break;
      case 'dizzy': var f = Math.floor(t * 10) % 2; pb.px(x - f, y, C.ink); pb.px(x + 1 - f, y + 1, C.ink); break;
      case 'wide': pb.rect(x, y - 1, 2, 3, C.ink); pb.px(x + 1, y - 1, C.white); break;
      case 'focus': pb.rect(x, y + 1, 2, 1, C.ink); break;
      default: pb.rect(x, y, 1, 2, C.ink); pb.px(x + 1, y, C.ink);
    }
  }

  /* Hosszú nyak a nyakponttól a kis fejig, rajta csőr és masni */
  function head(pb, nx, ny, J) {
    var p = J.p, t = J.t, lean = (p.headDX || 0) * 0.35, low = (p.headDY || 0);
    var pts = D.chain(nx, ny + 1, 1.75 + lean, -0.07 - lean * 0.2, [1.9, 1.7, 1.6, 1.6, 1.6, 1.6], 1.9 - low * 0.25);
    D.discs(pb, pts, c.fur);
    var top = pts[pts.length - 1], hx = top[0] + 1, hy = top[1] - 1.5;
    pb.ellipse(hx, hy, 2.9, 2.4, c.fur);
    pb.ellipseOver(hx - 1, hy + 1.6, 2.4, 1, c.furD);
    // csőr
    var bx = Math.round(hx + 2), by = Math.round(hy);
    if (p.mouth === 'open' || p.mouth === 'o') {
      D.poly(pb, [[bx, by - 1], [bx + 4, by - 0.4], [bx + 4, by + 0.4], [bx, by + 0.6]], c.beak);
      pb.px(bx + 1, by + 1, C.pink);
      D.poly(pb, [[bx, by + 1.4], [bx + 3, by + 2.2], [bx + 3, by + 3], [bx, by + 2.8]], c.beakD);
    } else {
      D.poly(pb, [[bx, by - 1], [bx + 4.4, by], [bx + 4.4, by + 1.4], [bx, by + 2]], c.beak);
      pb.rect(bx, by + 1, 3, 1, c.beakD);
      pb.px(bx + 4, by, c.beakD);
    }
    smallEye(pb, Math.round(hx), Math.round(hy - 1), p, t);
    if (p.blush) pb.px(Math.round(hx - 1), Math.round(hy + 1), C.pink);
    // masni a nyakon
    var m = pts[2], mx = Math.round(m[0]), my = Math.round(m[1]);
    D.tri(pb, mx - 3, my - 2, mx - 3, my + 2, mx, my, c.bow);
    D.tri(pb, mx + 3, my - 2, mx + 3, my + 2, mx, my, c.bow);
    pb.rect(mx - 1, my - 1, 2, 2, c.bowD);
  }

  HT.Chars.add({
    id: 'goose', name: 'Lúdmilla', species: 'liba', desc: 'a büszke liba', trait: 'Repülni tud!',
    col: c, fly: true, arms: false, flapRate: 15, drawHead: head, feathers: [c.fur, c.wing, c.wingB],
    rig: { leg: [2.5, 2], body: [-0.2, -4.4, 5.6, 4], belly: [0, -2.6, 4.8, 2.2], neck: [3, -6], sh: [0, -6], tail: [-5, -5], hover: 8 },
    drawBack: function (pb, J) { wing(pb, J, false); },
    drawFront: function (pb, J) { wing(pb, J, true); },
    drawTail: function (pb, bx, by) {
      D.tri(pb, bx + 2, by - 1, bx + 2, by + 3, bx - 3, by - 2.5, c.fur);
      pb.px(bx - 1, by, c.furD); pb.px(bx, by + 1, c.furD);
    },
    drawFoot: function (pb, J, fx, fy, back) {
      var col = back ? c.legB : c.leg;
      D.poly(pb, [[fx, fy], [fx + 4, fy + 1.4], [fx - 1, fy + 2]], col);
      pb.rect(fx - 1, fy + 1, 4, 1, col);
    }
  });
})();
