/* Cirmi, a kíváncsi cica – vörös cirmos, csilingelő csengővel. */
(function () {
  var C = HT.C, D = HT.Draw;
  var c = {
    fur: '#f7b545', furD: '#d4862a', furL: '#ffd27a', stripe: '#cf6f22', cream: '#fff3dc', creamD: '#f2d6b0',
    leg: '#f7b545', legB: '#d4862a', foot: '#fff3dc', footB: '#e3c9a6', earIn: '#ff9fb4', nose: '#ff7fa0', iris: '#7fd35a',
    collar: '#e04848', collarD: '#9c2b3a', bell: '#ffe066', bellD: '#c98a1f'
  };

  function head(pb, nx, ny, J) {
    var p = J.p, ox = nx - 6, oy = ny - 12;
    var ed = Math.round(p.earDrop || 0);
    // hátsó fül
    D.tri(pb, ox + 1.4, oy + 6.5, ox + 5.6, oy + 5, ox + 2, oy - 0.2 + ed * 0.8, c.furD);
    D.tri(pb, ox + 2.2, oy + 5.5, ox + 4.2, oy + 4.8, ox + 2.2, oy + 1.8 + ed * 0.8, c.stripe);
    // koponya (kerek)
    pb.ellipse(ox + 7, oy + 8.6, 6.2, 5, c.fur);
    // első fül
    D.tri(pb, ox + 6.6, oy + 5, ox + 11.6, oy + 5.6, ox + 10.2, oy - 0.6 + ed, c.fur);
    D.tri(pb, ox + 8.2, oy + 5, ox + 10.8, oy + 5.2, ox + 10, oy + 1.6 + ed, c.earIn);
    // cirmos csíkok a homlokon
    D.over(pb, ox + 6, oy + 4, c.stripe); D.over(pb, ox + 6, oy + 5, c.stripe);
    D.over(pb, ox + 4, oy + 5, c.stripe); D.over(pb, ox + 4, oy + 6, c.stripe);
    D.over(pb, ox + 8, oy + 4, c.stripe);
    D.over(pb, ox + 2, oy + 8, c.stripe); D.over(pb, ox + 3, oy + 8, c.stripe);
    // pofaszőr hátul
    pb.ellipse(ox + 4.6, oy + 11, 3, 1.8, c.cream);
    pb.px(ox + 1, oy + 11, c.cream);
    // rövid pofa
    pb.ellipse(ox + 11.4, oy + 10, 3.1, 2.1, c.fur);
    pb.ellipse(ox + 11.6, oy + 10.9, 2.7, 1.5, c.cream);
    // rózsaszín orr
    pb.rect(ox + 13, oy + 8, 2, 1, c.nose); pb.px(ox + 13, oy + 9, c.nose);
    D.mouth(pb, ox + 11, oy + 10, p);
    D.eyes(pb, ox + 9, oy + 6, ox + 12, p, J.t, { brow: c.furD, iris: c.iris });
    if (p.blush) { pb.px(ox + 7, oy + 10, C.pink); pb.px(ox + 8, oy + 10, C.pinkL); }
  }

  /* Hosszú, vékony, kérdőjel alakú farok */
  function tail(pb, bx, by, J) {
    var p = J.p;
    var pts = D.chain(bx, by, 0.35 + p.tail * 0.9, 0.16 + p.curl * 0.35, [1.3, 1.25, 1.25, 1.25, 1.25, 1.25, 1.3, 1.4], 1.9);
    for (var i = 0; i < pts.length; i++) pb.disc(pts[i][0], pts[i][1], pts[i][2], i % 3 === 2 ? c.stripe : c.fur);
    var tip = pts[pts.length - 1];
    pb.disc(tip[0], tip[1], 1.4, c.cream);
  }

  HT.Chars.add({
    id: 'cat', name: 'Cirmi', species: 'macska', desc: 'a kíváncsi cica', trait: 'Csilingel a csengője',
    col: c, drawHead: head, drawTail: tail,
    drawBody: function (pb, J) {
      D.body(pb, J);
      var x = J.hx + J.hdx * 0.5, y = J.hy + J.hdy * 0.5;
      D.over(pb, x - 2, y - 5, c.stripe, c.fur); D.over(pb, x - 2, y - 4, c.stripe, c.fur);
      D.over(pb, x - 1, y - 2, c.stripe, c.fur); D.over(pb, x - 2, y - 1, c.stripe, c.fur);
    },
    drawCollar: function (pb, J) {
      var nx = J.nx, ny = J.ny;
      pb.rect(nx - 3, ny, 6, 2, c.collar); pb.rect(nx - 3, ny + 1, 6, 1, c.collarD);
      // csengő (mozgás közben kileng)
      var sw = Math.round(Math.sin(J.t * 12) * (J.speed > 30 ? 1 : 0));
      pb.disc(nx + 1.5 + sw, ny + 2.6, 1.3, c.bell);
      pb.px(nx + 1 + sw, ny + 2, C.white); pb.px(nx + 1 + sw, ny + 3, c.bellD);
    },
    post: function (pb, J) {
      // bajusz (a körvonal után, hogy vékony maradjon)
      var ox = J.nx - 6, oy = J.ny - 12;
      pb.px(ox + 16, oy + 10, C.ink); pb.px(ox + 17, oy + 9, C.ink);
      pb.px(ox + 16, oy + 11, C.ink); pb.px(ox + 17, oy + 12, C.ink);
    }
  });
})();
