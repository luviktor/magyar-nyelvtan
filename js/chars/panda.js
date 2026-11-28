/* Bambusz, a jókedvű panda – fekete-fehér, kerek fülek, szemfoltok. */
(function () {
  var C = HT.C, D = HT.Draw;
  var c = {
    fur: '#f6f6fb', furD: '#d2d3e4', cream: '#ffffff', belly: '#ffffff',
    blk: '#2f2b40', blkD: '#221f30', blkL: '#4a4562', patch: '#3c3654', nose: '#221f30',
    legU: '#2f2b40', legUB: '#221f30', leg: '#2f2b40', legB: '#221f30'
  };

  function head(pb, nx, ny, J) {
    var p = J.p, ox = nx - 6, oy = ny - 12;
    var ed = Math.round((p.earDrop || 0) * 0.6);
    // kerek fekete fülek
    pb.disc(ox + 2.8, oy + 3.8 + ed, 2.3, c.blkD);
    pb.disc(ox + 9.4, oy + 3.2 + ed, 2.4, c.blk);
    pb.px(ox + 9, oy + 2 + ed, c.blkL);
    // nagy kerek fej
    pb.ellipse(ox + 7.2, oy + 8.4, 6.4, 5.3, c.fur);
    pb.ellipseOver(ox + 4.4, oy + 11.2, 4, 2, c.furD);
    // pofa
    pb.ellipse(ox + 12, oy + 9.9, 2.9, 2.1, c.cream);
    pb.rect(ox + 13, oy + 8, 2, 1, c.nose); pb.px(ox + 14, oy + 9, c.nose);
    // szemfoltok
    pb.ellipse(ox + 9.8, oy + 7.4, 2.1, 2.5, c.patch);
    pb.ellipse(ox + 12.8, oy + 7.6, 1.1, 1.8, c.patch);
    D.mouth(pb, ox + 11, oy + 10, p);
    D.eyes(pb, ox + 9, oy + 6, ox + 12, p, J.t, { sclera: C.white, line: C.white, brow: c.blk });
    if (p.blush) { pb.px(ox + 7, oy + 10, C.pink); pb.px(ox + 8, oy + 10, C.pinkL); }
  }

  HT.Chars.add({
    id: 'panda', name: 'Bambusz', species: 'panda', desc: 'a jókedvű panda', trait: 'Bambuszt ropogtat',
    col: c, drawHead: head,
    rig: { body: [0.5, -3.4, 4.1, 4.5], belly: [1.8, -2.6, 2.4, 3.2] },
    drawTail: function (pb, bx, by) { pb.disc(bx - 0.5, by - 1, 1.6, c.fur); },
    drawBody: function (pb, J) {
      D.body(pb, J);
      // fekete "vállpánt"
      pb.ellipseOver(J.hx + 0.5 + J.hdx * 0.5, J.hy - 6.6 + J.hdy * 0.5, 4.4, 1.5, c.blk);
    }
  });
})();
