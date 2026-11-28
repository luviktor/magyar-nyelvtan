/* Csobi, a vidám vidra – sima barna bunda, világos pofa, vastag farok. */
(function () {
  var C = HT.C, D = HT.Draw;
  var c = {
    fur: '#7d5136', furD: '#553522', furL: '#a06d49', cream: '#ecd4b2', creamD: '#cfae86',
    leg: '#4a2e1e', legB: '#36200f', nose: '#2a1a1a', shell: '#ffb3c6', shellD: '#e07a9a'
  };

  function head(pb, nx, ny, J) {
    var p = J.p, ox = nx - 6, oy = ny - 12;
    var ed = Math.round((p.earDrop || 0) * 0.5);
    // apró fülek
    pb.disc(ox + 3.4, oy + 6 + ed, 1.4, c.furD);
    // lapos, kerek fej
    pb.ellipse(ox + 7.4, oy + 8.8, 5.8, 4.6, c.fur);
    pb.disc(ox + 5.6, oy + 5.2 + ed, 1.4, c.fur);
    pb.rect(ox + 4, oy + 6, 3, 1, c.furL);
    // világos pofa és torok
    pb.ellipse(ox + 10.8, oy + 10, 4.2, 2.7, c.cream);
    pb.ellipse(ox + 5.4, oy + 11.4, 2.8, 1.4, c.cream);
    // nagy orr
    pb.rect(ox + 13, oy + 8, 2, 2, c.nose); pb.px(ox + 15, oy + 8, c.nose);
    // bajuszpöttyök
    pb.px(ox + 12, oy + 10, c.creamD); pb.px(ox + 13, oy + 11, c.creamD);
    D.mouth(pb, ox + 11, oy + 10, p);
    D.eyes(pb, ox + 9, oy + 6, ox + 12, p, J.t, { brow: c.furD });
    if (p.blush) { pb.px(ox + 7, oy + 10, C.pink); pb.px(ox + 8, oy + 10, C.pinkL); }
  }

  /* Vastag, elvékonyodó farok, alacsonyan tartva */
  function tail(pb, bx, by, J) {
    var p = J.p;
    var pts = D.chain(bx, by + 1, -0.05 + p.tail * 0.5, -0.12 + p.curl * 0.3, [2.3, 2.1, 1.8, 1.5, 1.1], 2.1);
    D.discs(pb, pts, c.fur);
    for (var i = 0; i < pts.length - 1; i++) pb.ellipseOver(pts[i][0], pts[i][1] + pts[i][2] * 0.6, pts[i][2], pts[i][2] * 0.45, c.furD);
  }

  HT.Chars.add({
    id: 'otter', name: 'Csobi', species: 'vidra', desc: 'a vidám vidra', trait: 'Imád úszkálni',
    col: c, drawHead: head, drawTail: tail,
    rig: { body: [0.5, -3.6, 3.8, 4.8], belly: [1.9, -3.2, 2.2, 3.8] }
  });
})();
