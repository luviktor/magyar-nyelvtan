/* Vadóc, a kis farkas – szürke bunda, sárga szem, bozontos farok. */
(function () {
  var C = HT.C, D = HT.Draw;
  var c = {
    fur: '#8f97b0', furD: '#666d88', furL: '#b7bed2', cream: '#eef1f8', creamD: '#c9cfdf',
    leg: '#4a4d66', legB: '#35374c', earIn: '#d9b3bd', ear: '#4a4d66', iris: '#ffd84a'
  };

  function head(pb, nx, ny, J) {
    var p = J.p, ox = nx - 6, oy = ny - 12;
    var ed = Math.round(p.earDrop || 0);
    // hátsó fül
    D.tri(pb, ox + 1, oy + 6, ox + 5.6, oy + 5.4, ox + 1.8, oy - 1.4 + ed * 0.8, c.furD);
    D.tri(pb, ox + 1.4, oy + 1.6 + ed * 0.8, ox + 3, oy + 1.4 + ed * 0.8, ox + 1.8, oy - 1.4 + ed * 0.8, c.ear);
    // koponya
    pb.ellipse(ox + 7, oy + 8.3, 6, 5, c.fur);
    // bozontos pofaszőr (gallér)
    D.tri(pb, ox + 0.6, oy + 8.4, ox + 4.6, oy + 10, ox - 0.8, oy + 12.6, c.cream);
    D.tri(pb, ox + 2.6, oy + 11, ox + 7, oy + 11.4, ox + 2.4, oy + 14.2, c.cream);
    pb.ellipse(ox + 5, oy + 10.9, 3, 1.8, c.cream);
    // első fül (magas, hegyes)
    D.tri(pb, ox + 5.4, oy + 5.6, ox + 10.6, oy + 5, ox + 8.2, oy - 2.6 + ed, c.fur);
    D.tri(pb, ox + 7, oy + 5, ox + 9.6, oy + 5, ox + 8.2, oy - 0.2 + ed, c.earIn);
    D.tri(pb, ox + 7.4, oy - 0.6 + ed, ox + 9, oy - 0.6 + ed, ox + 8.2, oy - 2.6 + ed, c.ear);
    // világos szemöldökfolt
    pb.rect(ox + 8, oy + 4, 3, 1, c.furL);
    // hosszú orr
    pb.ellipse(ox + 12.4, oy + 9.4, 4.2, 2.2, c.fur);
    pb.ellipse(ox + 12, oy + 10.7, 3.9, 1.5, c.cream);
    pb.rect(ox + 7, oy + 7, 2, 1, c.furL);
    // orr
    pb.rect(ox + 15, oy + 8, 2, 2, C.ink);
    D.mouth(pb, ox + 12, oy + 10, p);
    D.eyes(pb, ox + 9, oy + 5, ox + 12, p, J.t, { brow: c.furD, iris: c.iris });
    if (p.blush) { pb.px(ox + 7, oy + 10, C.pink); pb.px(ox + 8, oy + 10, C.pinkL); }
  }

  /* Bozontos, lejjebb tartott farok, világos véggel */
  function tail(pb, bx, by, J) {
    var p = J.p;
    var pts = D.chain(bx, by, p.tail - 0.3, p.curl * 0.6, [1.8, 2.6, 3.1, 3.1, 2.6], 2.4);
    D.discs(pb, pts, c.fur);
    for (var i = 1; i < pts.length - 1; i++) pb.ellipseOver(pts[i][0], pts[i][1] + pts[i][2] * 0.6, pts[i][2], pts[i][2] * 0.45, c.furD);
    for (i = 1; i < pts.length; i++) pb.ellipseOver(pts[i][0] - 0.5, pts[i][1] - pts[i][2] * 0.5, pts[i][2] * 0.7, pts[i][2] * 0.35, c.furL);
    var tip = pts[pts.length - 1];
    pb.disc(tip[0] - 0.6, tip[1] - 0.2, tip[2] - 0.7, c.cream);
  }

  HT.Chars.add({
    id: 'wolf', name: 'Vadóc', species: 'farkas', desc: 'a kis farkas', trait: 'Holdfénynél üvölt',
    col: c, drawHead: head, drawTail: tail,
    drawBody: function (pb, J) {
      D.body(pb, J);
      // sötétebb nyereg a hátán
      pb.ellipseOver(J.hx - 1.5 + J.hdx * 0.5, J.hy - 5.6 + J.hdy * 0.5, 2.6, 2, c.furD);
    }
  });
})();
