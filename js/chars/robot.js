/* Csavar, a kedves robot – rakétahajtással suhan a föld fölött, az arca egy kis képernyő. */
(function () {
  var C = HT.C, D = HT.Draw;
  var c = {
    fur: '#dde0f2', furD: '#a3a8c9', furL: '#ffffff', screen: '#1f1a40', glow: '#7ee0e8', glowD: '#3fa7d6',
    ant: '#e04848', antL: '#ff9a9a', top: '#ffe066', topD: '#c98a1f', joint: '#6e78c4', jointD: '#4e5694',
    nozzle: '#55557a', nozzleD: '#3b3a5a', fire1: '#fff1a6', fire2: '#ffb347', fire3: '#e04848',
    armU: '#6e78c4', armUB: '#4e5694', arm: '#a3a8c9', armB: '#7c82a8', cheek: '#ff8fb1'
  };

  /* Lekerekített sarkú téglalap */
  function box(pb, x, y, w, h, col) {
    x = Math.round(x); y = Math.round(y);
    pb.rect(x + 1, y, w - 2, h, col); pb.rect(x, y + 1, w, h - 2, col);
  }

  /* Képernyő-arc: a kifejezések világító pixelekből */
  function face(pb, x, y, p, t) {
    var g = c.glow;
    function eye(ex) {
      switch (p.eye) {
        case 'blink': pb.rect(ex, y + 2, 2, 1, g); break;
        case 'happy': pb.px(ex, y + 1, g); pb.px(ex + 1, y, g); pb.px(ex + 2, y + 1, g); break;
        case 'hurt': pb.px(ex, y, g); pb.px(ex + 1, y + 1, g); pb.px(ex, y + 2, g); break;
        case 'dizzy': var f = Math.floor(t * 10) % 2; pb.px(ex + f, y, g); pb.px(ex + 1 - f, y + 2, g); pb.px(ex + 1, y + 1, g); break;
        case 'wide': pb.rect(ex, y - 1, 2, 4, g); pb.px(ex, y - 1, C.white); break;
        case 'focus': pb.rect(ex, y + 1, 2, 1, g); pb.px(ex, y, c.glowD); break;
        default: pb.rect(ex, y, 2, 2, g); pb.px(ex, y, C.white);
      }
    }
    eye(x); eye(x + 4);
    var my = y + 4;
    if (p.mouth === 'open') { pb.rect(x + 1, my, 4, 2, g); pb.rect(x + 2, my + 1, 2, 1, c.screen); }
    else if (p.mouth === 'o') { pb.rect(x + 2, my, 2, 2, g); }
    else if (p.mouth === 'smile') { pb.px(x + 1, my, g); pb.rect(x + 2, my + 1, 2, 1, g); pb.px(x + 4, my, g); }
    else pb.rect(x + 2, my, 2, 1, c.glowD);
  }

  function render(pb, J) {
    var p = J.p, t = J.t, h = J.h, hx = J.hx, hy = J.hy, hdx = J.hdx, hdy = J.hdy;
    // rakétaláng
    var on = (h.mode !== 'sit' && h.hoverK > 0.8) || (!h.onGround && h.mode !== 'hurt');
    if (h.act === 'sputter') on = Math.floor(t * 14) % 3 === 0;        // akadozó rakéta
    if (on) {
      var f = Math.floor(t * 24) % 2, len = 2 + Math.round(h.hoverK * 0.55) + f + (!h.onGround && h.vy < 0 ? 3 : 0);
      var wide = h.act === 'boost' ? 1.5 : 0;
      if (h.act === 'boost') len += 7 + f;                              // rakétás dupla ugrás: nagy láng
      if (h.act === 'sputter') len = 1 + f;
      D.tri(pb, hx - 1.5 - wide, hy + 1, hx + 3.5 + wide, hy + 1, hx + 1, hy + 1 + len, c.fire3);
      D.tri(pb, hx - 0.5 - wide * 0.6, hy + 1, hx + 2.5 + wide * 0.6, hy + 1, hx + 1, hy + len, c.fire2);
      pb.rect(hx, hy + 1, 2, Math.max(1, len - 3), c.fire1);
    }
    // hátsó kar
    D.arm(pb, J, J.sx - 1, J.sy + 1 + hdy, p.a0s, p.a0e, true, p.armLen);
    if (p.armsBehind) D.arm(pb, J, J.sx + 1 + hdx, J.sy + 1 + hdy, p.a1s, p.a1e, false, p.armLen);
    // fúvóka
    pb.rect(hx - 1, hy - 1, 5, 2, c.nozzle); pb.rect(hx - 1, hy, 5, 1, c.nozzleD);
    // törzs
    var bx = hx - 4 + Math.round(hdx * 0.5), by = hy - 10 + Math.round(hdy * 0.5);
    box(pb, bx, by, 10, 9, c.fur);
    pb.rect(bx + 1, by + 7, 8, 1, c.furD); pb.rect(bx + 8, by + 1, 1, 7, c.furD);
    pb.rect(bx + 1, by + 1, 1, 5, c.furL);
    // mellkas-panel villogó lámpával
    pb.rect(bx + 3, by + 3, 4, 3, c.screen);
    pb.px(bx + 4, by + 4, Math.floor(t * 3) % 2 ? C.greenL : c.ant);
    pb.px(bx + 5, by + 4, c.glowD);
    // fej
    var nx = J.nx, ny = J.ny, hx0 = nx - 5, hy0 = ny - 9;
    var bob = (h.onGround && Math.abs(h.vx) > 1) ? Math.sin(t * 9) * 0.6 : 0;
    // antennák (a hátsó sötétebb)
    pb.line(hx0 + 7, hy0, hx0 + 8, hy0 - 3, c.jointD);
    pb.disc(hx0 + 8, hy0 - 3.6 + bob, 1.1, '#a8323c');
    pb.line(hx0 + 3, hy0, hx0 + 2, hy0 - 3, c.joint);
    pb.disc(hx0 + 2, hy0 - 3.8 - bob, 1.3, c.ant);
    pb.px(hx0 + 2, hy0 - 4 - Math.round(bob), c.antL);
    // sárga kupola
    pb.ellipse(hx0 + 5.5, hy0, 2.4, 1.6, c.top); pb.px(hx0 + 5, hy0 - 1, C.white);
    box(pb, hx0, hy0, 12, 9, c.fur);
    pb.rect(hx0 + 1, hy0 + 7, 10, 1, c.furD); pb.rect(hx0 + 1, hy0 + 1, 1, 6, c.furL);
    // füle (csavar)
    pb.disc(hx0 + 2, hy0 + 4.5, 1.4, c.joint); pb.px(hx0 + 2, hy0 + 4, c.furL);
    // képernyő
    box(pb, hx0 + 4, hy0 + 1, 8, 7, c.screen);
    face(pb, hx0 + 5, hy0 + 2, p, t);
    if (p.blush) { pb.px(hx0 + 4, hy0 + 6, c.cheek); pb.px(hx0 + 11, hy0 + 6, c.cheek); }
    // első kar, vállcsuklóval
    if (!p.armsBehind) D.arm(pb, J, J.sx + 1 + hdx, J.sy + 1 + hdy, p.a1s, p.a1e, false, p.armLen);
    pb.disc(J.sx + 1 + hdx, J.sy + 1 + hdy, 1.3, c.joint);
  }

  HT.Chars.add({
    id: 'robot', name: 'Csavar', species: 'robot', desc: 'a kedves robot', verb: 'suhan', trait: 'Rakétával suhan',
    col: c, fly: true, flapRate: 20, render: render,
    rig: { leg: [1, 1], airY: 3, sitY: 1, sh: [2, -8], neck: [1, -11], arm: [3, 2.5], hover: 7 },
    drawHand: function (pb, J, x, y, back) {
      var col = back ? c.armB : c.arm;
      pb.rect(x - 1, y - 1, 3, 2, col); pb.px(x - 1, y + 1, col); pb.px(x + 1, y + 1, col);
    }
  });
})();
