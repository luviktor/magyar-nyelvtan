/* Pamacs, a kis róka – az eredeti figura, türkiz sállal. */
(function () {
  var C = HT.C, D = HT.Draw;
  var c = {
    fur: C.orange, furD: C.orangeD, furL: '#ffa851', cream: C.cream, creamD: '#f0d4b0',
    leg: '#3a2329', legB: '#2a181d', ear: '#5a2a26', earIn: '#ff9e8a',
    scarf: C.teal, scarfD: C.tealD, scarfL: '#7fd3f5'
  };

  function head(pb, nx, ny, J) {
    var p = J.p, ox = nx - 6, oy = ny - 12;
    var ed = Math.round(p.earDrop || 0);
    // hátsó fül
    D.tri(pb, ox + 1, oy + 6, ox + 6, oy + 6, ox + 2.2, oy + ed * 0.8 - 0.3, c.furD);
    D.tri(pb, ox + 1.6, oy + 2 + ed * 0.8, ox + 3.4, oy + 2 + ed * 0.8, ox + 2.2, oy + ed * 0.8 - 0.3, c.ear);
    // koponya
    pb.ellipse(ox + 7, oy + 8.4, 6, 5, c.fur);
    // első fül
    D.tri(pb, ox + 6, oy + 5.5, ox + 11.5, oy + 5.5, ox + 9.6, oy + ed - 0.6, c.fur);
    D.tri(pb, ox + 7.6, oy + 5, ox + 10.3, oy + 5, ox + 9.4, oy + ed + 1.6, c.earIn);
    D.tri(pb, ox + 8.4, oy + 1.6 + ed, ox + 10.6, oy + 1.6 + ed, ox + 9.6, oy + ed - 0.6, c.ear);
    // homlok-fény
    pb.rect(ox + 3, oy + 5, 3, 1, c.furL); pb.rect(ox + 2, oy + 6, 2, 1, c.furL);
    // pofa (orr)
    pb.ellipse(ox + 11.6, oy + 9.4, 3.6, 2.2, c.fur);
    pb.ellipse(ox + 11.2, oy + 10.6, 3.4, 1.5, c.cream);
    // pofaszőr
    pb.ellipse(ox + 5.2, oy + 10.8, 3.2, 1.9, c.cream);
    pb.px(ox + 2, oy + 11, c.cream); pb.px(ox + 3, oy + 12, c.creamD);
    // orr
    pb.rect(ox + 14, oy + 8, 1, 2, C.ink); pb.px(ox + 13, oy + 8, C.ink);
    D.mouth(pb, ox + 11, oy + 10, p);
    D.eyes(pb, ox + 9, oy + 6, ox + 12, p, J.t, { brow: c.furD });
    if (p.blush) { pb.px(ox + 7, oy + 10, C.pink); pb.px(ox + 8, oy + 10, C.pinkL); }
  }

  function tail(pb, bx, by, J) {
    var p = J.p;
    var pts = D.chain(bx, by, p.tail, p.curl, [1.7, 2.5, 3.0, 2.9, 2.4], 2.3);
    for (var i = 0; i < pts.length; i++) pb.disc(pts[i][0], pts[i][1], pts[i][2], i === pts.length - 1 ? c.cream : c.fur);
    for (i = 1; i < pts.length - 1; i++) pb.ellipseOver(pts[i][0], pts[i][1] + pts[i][2] * 0.6, pts[i][2], pts[i][2] * 0.45, c.furD);
    var tip = pts[pts.length - 1];
    pb.disc(tip[0] - 0.5, tip[1] - 0.3, tip[2] - 0.6, c.cream);
  }

  HT.Chars.add({
    id: 'fox', name: 'Pamacs', species: 'róka', desc: 'a kis róka', trait: 'Imádja a sálját',
    col: c, drawHead: head, drawTail: tail,
    drawNeck: function (pb, J) { D.scarf(pb, J.nx - 3, J.ny + 1, J.speed, J.t, J.h.onGround ? 0 : -0.2, c.scarf, c.scarfD); },
    drawCollar: function (pb, J) {
      var nx = J.nx, ny = J.ny;
      pb.rect(nx - 3, ny, 6, 2, c.scarf); pb.rect(nx - 3, ny + 1, 6, 1, c.scarfD);
      pb.px(nx + 1, ny, c.scarfL); pb.px(nx + 2, ny, c.scarfL);
    }
  });
})();
