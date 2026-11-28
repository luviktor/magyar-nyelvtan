/* Forgács, a szorgos hód – nagy metszőfogak, lapát alakú farok. */
(function () {
  var C = HT.C, D = HT.Draw;
  var c = {
    fur: '#93603a', furD: '#644027', furL: '#b88152', cream: '#e6c095', creamD: '#c99c6c', belly: '#b88152',
    leg: '#3d2618', legB: '#2c1a10', nose: '#2a1818', tooth: '#fff6dc',
    tail: '#5a4458', tailD: '#3f2e3e', tailL: '#7a627a'
  };

  function head(pb, nx, ny, J) {
    var p = J.p, ox = nx - 6, oy = ny - 12;
    var ed = Math.round((p.earDrop || 0) * 0.6);
    // kicsi kerek fülek
    pb.disc(ox + 3.4, oy + 4.8 + ed, 1.6, c.furD);
    // kerek fej
    pb.ellipse(ox + 7, oy + 8.6, 6, 5, c.fur);
    pb.disc(ox + 7.6, oy + 4.3 + ed, 1.7, c.fur);
    pb.px(ox + 7, oy + 4 + ed, c.furD);
    pb.rect(ox + 3, oy + 5, 3, 1, c.furL);
    // pufók pofa
    pb.ellipse(ox + 4.8, oy + 11, 2.8, 1.6, c.cream);
    pb.ellipse(ox + 11.6, oy + 10.1, 3.7, 2.6, c.cream);
    // nagy orr
    pb.rect(ox + 13, oy + 8, 3, 2, c.nose); pb.px(ox + 13, oy + 8, '#5a3a3a');
    // metszőfogak
    pb.rect(ox + 12, oy + 12, 2, 2, c.tooth);
    D.mouth(pb, ox + 11, oy + 10, p);
    D.eyes(pb, ox + 9, oy + 6, ox + 12, p, J.t, { brow: c.furD });
    if (p.blush) { pb.px(ox + 7, oy + 10, C.pink); pb.px(ox + 8, oy + 10, C.pinkL); }
  }

  /* Lapos, pikkelyes lapátfarok */
  function tail(pb, bx, by, J) {
    var p = J.p;
    var a = -0.12 + (p.tail - 0.45) * 1.1;
    var dx = -Math.cos(a), dy = -Math.sin(a);
    var cx = bx + dx * 5.4, cy = by + 1.5 + dy * 5.4;
    pb.line(bx, by + 1, cx, cy, c.tail, 2);
    var pts = [];
    for (var k = 0; k < 16; k++) {
      var th = k / 16 * Math.PI * 2, u = Math.cos(th) * 5, v = Math.sin(th) * 2.4;
      pts.push([cx + u * dx - v * dy, cy + u * dy + v * dx]);
    }
    D.poly(pb, pts, c.tail);
    var x0 = Math.floor(cx - 6), y0 = Math.floor(cy - 6);
    for (var y = y0; y < y0 + 13; y++) for (var x = x0; x < x0 + 13; x++) {
      if ((((x + y) % 3) + 3) % 3 === 0 || (((x - y) % 3) + 3) % 3 === 0) D.over(pb, x, y, c.tailD, c.tail);
    }
    pb.px(Math.round(cx + dx * 2), Math.round(cy - 1), c.tailL);
  }

  HT.Chars.add({
    id: 'beaver', name: 'Forgács', species: 'hód', desc: 'a szorgos hód', trait: 'Gátat épít a patakon',
    col: c, drawHead: head, drawTail: tail,
    rig: { body: [0.5, -3.3, 4.1, 4.5], belly: [1.9, -2.8, 2.3, 3.3], tail: [-3, -1] }
  });
})();
