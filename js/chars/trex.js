/* Rexi, a kis T-Rex – nagy fej, erős lábak, vastag farok… és pici kezek. */
(function () {
  var C = HT.C, D = HT.Draw;
  var c = {
    fur: '#5cc35a', furD: '#33904a', furL: '#95e07a', cream: '#e9f5a8', creamD: '#c8dc80', belly: '#e9f5a8',
    leg: '#5cc35a', legB: '#33904a', legU: '#5cc35a', legUB: '#33904a', foot: '#3a9a4c', footB: '#2a7038',
    arm: '#5cc35a', armB: '#33904a', claw: '#fffbe8', tooth: '#ffffff', mouthIn: '#9c2b3a', spot: '#46aa50'
  };

  function head(pb, nx, ny, J) {
    var p = J.p, ox = nx - 6, oy = ny - 13;
    var jaw = p.mouth === 'open' ? 2 : p.mouth === 'o' ? 1 : 0;
    // tarkó és koponya
    pb.ellipse(ox + 6.4, oy + 8, 5.4, 4.8, c.fur);
    // felső állkapocs (hosszú orr)
    pb.ellipse(ox + 12, oy + 8.4, 5, 3.2, c.fur);
    // nyitott száj belseje
    if (jaw) pb.ellipse(ox + 11.4, oy + 11.2 + jaw * 0.4, 4.2, 1.2 + jaw * 0.4, c.mouthIn);
    // alsó állkapocs
    pb.ellipse(ox + 10.8, oy + 11.8 + jaw, 4.6, 1.6, c.cream);
    // pöttyök
    D.over(pb, ox + 3, oy + 6, c.spot, c.fur); D.over(pb, ox + 4, oy + 5, c.spot, c.fur);
    D.over(pb, ox + 2, oy + 9, c.spot, c.fur); D.over(pb, ox + 5, oy + 4, c.furL, c.fur);
    // szemöldökcsont, orrlyuk
    pb.rect(ox + 7, oy + 3, 4, 1, c.furD);
    pb.px(ox + 15, oy + 6, c.furD);
    // fogak
    if (jaw) {
      for (var i = 0; i < 4; i++) { pb.px(ox + 9 + i * 2, oy + 11, c.tooth); pb.px(ox + 10 + i * 2, oy + 11 + jaw, c.tooth); }
    } else {
      pb.line(ox + 8, oy + 11, ox + 16, oy + 11, C.ink);
      pb.px(ox + 7, oy + 10, C.ink);                           // mosolygó szájszél
      pb.px(ox + 11, oy + 12, c.tooth); pb.px(ox + 14, oy + 12, c.tooth);
    }
    D.eyes(pb, ox + 8, oy + 4, null, p, J.t, { brow: c.furD });
    if (p.blush) { pb.px(ox + 6, oy + 9, C.pink); pb.px(ox + 7, oy + 9, C.pinkL); }
  }

  /* Vastag, hosszú, elvékonyodó farok */
  function tail(pb, bx, by, J) {
    var p = J.p;
    var pts = D.chain(bx, by, 0.05 + (p.tail - 0.4) * 0.5, -0.04 + p.curl * 0.15, [3.0, 2.7, 2.3, 1.9, 1.5, 1.1, 0.8], 2.3);
    D.discs(pb, pts, c.fur);
    for (var i = 0; i < pts.length; i++) pb.ellipseOver(pts[i][0], pts[i][1] + pts[i][2] * 0.6, pts[i][2], pts[i][2] * 0.45, c.creamD);
    for (i = 1; i < pts.length; i += 2) D.over(pb, pts[i][0], pts[i][1] - pts[i][2] * 0.4, c.spot, c.fur);
  }

  HT.Chars.add({
    id: 'trex', name: 'Rexi', species: 'T-Rex', desc: 'a kis T-Rex', trait: 'Nagy fej, pici kéz',
    col: c, drawHead: head, drawTail: tail,
    rig: { legW: 3, arm: [1.6, 1.3], body: [0.8, -4, 4.4, 5], belly: [2.4, -3.4, 2.3, 3.8], neck: [2, -8], sh: [2, -6], tail: [-3, -3] },
    drawFoot: function (pb, J, fx, fy, back) {
      pb.rect(fx - 1, fy, 5, 2, back ? c.footB : c.foot);
      pb.px(fx + 4, fy + 1, c.claw);
    },
    drawBody: function (pb, J) {
      D.body(pb, J);
      var x = J.hx + J.hdx * 0.5, y = J.hy + J.hdy * 0.5;
      D.over(pb, x - 2, y - 6, c.spot, c.fur); D.over(pb, x - 3, y - 4, c.spot, c.fur); D.over(pb, x - 1, y - 8, c.spot, c.fur);
    },
    pose: function (p) { if (p.armLen) p.armLen = 1.25; }        // a kezét nem tudja magasra emelni :)
  });
})();
