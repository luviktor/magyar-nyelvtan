/* Csíkos, a kis tigris – narancs bunda fekete csíkokkal, fehér pofa. */
(function () {
  var C = HT.C, D = HT.Draw;
  var c = {
    fur: '#f68c22', furD: '#c86014', furL: '#ffb45c', cream: '#fff8ee', creamD: '#f0dcc4', stripe: '#33202e',
    leg: '#f68c22', legB: '#c86014', foot: '#fff8ee', footB: '#e6d2bb', nose: '#d0546a', earIn: '#ffe2c4', iris: '#c8ef7a'
  };

  function head(pb, nx, ny, J) {
    var p = J.p, ox = nx - 6, oy = ny - 12;
    var ed = Math.round((p.earDrop || 0) * 0.6);
    // kerek fülek
    pb.disc(ox + 2.8, oy + 4.2 + ed, 2.1, c.furD);
    pb.ellipse(ox + 7, oy + 8.4, 6.4, 5.2, c.fur);
    pb.disc(ox + 8.6, oy + 3.6 + ed, 2.2, c.fur);
    pb.disc(ox + 8.6, oy + 3.9 + ed, 1.1, c.earIn);
    // csíkok a homlokon és az arcon
    D.over(pb, ox + 6, oy + 4, c.stripe); D.over(pb, ox + 6, oy + 5, c.stripe);
    D.over(pb, ox + 4, oy + 5, c.stripe); D.over(pb, ox + 4, oy + 6, c.stripe); D.over(pb, ox + 5, oy + 7, c.stripe);
    D.over(pb, ox + 8, oy + 4, c.stripe);
    D.over(pb, ox + 2, oy + 7, c.stripe); D.over(pb, ox + 3, oy + 8, c.stripe);
    D.over(pb, ox + 1, oy + 9, c.stripe); D.over(pb, ox + 2, oy + 9, c.stripe);
    // fehér pofaszőr, hegyes pamacsokkal
    pb.ellipse(ox + 5, oy + 10.9, 3.3, 1.9, c.cream);
    D.tri(pb, ox + 1.2, oy + 10, ox + 3.6, oy + 10.4, ox + 0.2, oy + 12.6, c.cream);
    pb.ellipse(ox + 11.4, oy + 10.2, 3.4, 2.2, c.cream);
    pb.ellipse(ox + 9.6, oy + 6.4, 1.8, 1.4, c.cream);            // fehér folt a szem fölött
    // orr
    pb.rect(ox + 13, oy + 8, 2, 1, c.nose); pb.px(ox + 13, oy + 9, c.nose);
    D.mouth(pb, ox + 11, oy + 10, p);
    D.eyes(pb, ox + 9, oy + 6, ox + 12, p, J.t, { brow: c.stripe, iris: c.iris });
    if (p.blush) { pb.px(ox + 7, oy + 10, C.pink); pb.px(ox + 8, oy + 10, C.pinkL); }
  }

  /* Hosszú, gyűrűs farok fekete véggel */
  function tail(pb, bx, by, J) {
    var p = J.p;
    var pts = D.chain(bx, by, 0.3 + p.tail * 0.8, 0.1 + p.curl * 0.3, [1.5, 1.4, 1.4, 1.4, 1.4, 1.4, 1.5], 2);
    for (var i = 0; i < pts.length; i++) pb.disc(pts[i][0], pts[i][1], pts[i][2], (i % 2 && i > 1) || i === pts.length - 1 ? c.stripe : c.fur);
  }

  HT.Chars.add({
    id: 'tiger', name: 'Csíkos', species: 'tigris', desc: 'a kis tigris', trait: 'Csíkos a bundája',
    col: c, drawHead: head, drawTail: tail,
    drawBody: function (pb, J) {
      D.body(pb, J);
      var x = J.hx + J.hdx * 0.5, y = J.hy + J.hdy * 0.5;
      for (var k = 0; k < 3; k++) {
        var sx = x - 2 + k * 2;
        D.over(pb, sx, y - 6 + k, c.stripe, c.fur); D.over(pb, sx + 1, y - 5 + k, c.stripe, c.fur);
        D.over(pb, sx, y - 4 + k, c.stripe, c.fur);
      }
    }
  });
})();
