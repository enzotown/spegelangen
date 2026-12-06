/* Spegelängen — gör den andra sidan likadan
 * Kotten står vid spegeldammen med en tavla. Ena halvan av bilden är färdig,
 * den andra är tom. Barnet drar färgbrickor till de tomma rutorna så att bilden
 * blir spegelvänd — då vaknar figuren och hamnar på hyllan.
 * Tränar spegelsymmetri (geometri), rumslig karta och finmotorik.
 * Ingen förlust, inga minuspoäng: fel färg studsar bara tillbaka.
 */
(function () {
  'use strict';

  var cv = document.getElementById('c');
  var ctx = cv.getContext('2d');
  var errs = [];
  window.__errs = errs;

  // Skolappar's snippet (kotten.js from skolappar.org) counts rounds for class mode; nothing else is sent.
  var report = function (name, value) { if (window.skolappar) window.skolappar.event(name, value); };

  var COL = {
    sky1: '#dcecf7', sky2: '#fbf3e2',
    grass: '#a9cf8f', grassD: '#8bb972', grassL: '#c9e3b0',
    wood: '#dcab6c', woodD: '#a86f2f', woodL: '#f0cf9f', woodDD: '#84521e',
    cream: '#fffaf3', ink: '#4a3f39', muted: '#8a7a6d',
    card: '#fffdf7', cardEdge: '#e6d4ba',
    star: '#f7c948', starD: '#dfa616',
    coral: '#e98061', coralD: '#c9654a',
    teal: '#4fae94', leaf: '#5aa04a', leafD: '#3f7c34',
    shade: 'rgba(30,46,40,0.16)'
  };

  var FARG = {
    teal:   { f: '#4fae94', d: '#3d8b76', l: '#93d8c0', namn: 'grön' },
    coral:  { f: '#e98061', d: '#c9654a', l: '#f6b49d', namn: 'röd' },
    gold:   { f: '#f2c14e', d: '#c99a2e', l: '#ffe19a', namn: 'gul' },
    orange: { f: '#e8944a', d: '#c07330', l: '#f8c68c', namn: 'orange' },
    blue:   { f: '#5b8fc9', d: '#3d6ea6', l: '#a9c9e9', namn: 'blå' },
    pink:   { f: '#e78ab0', d: '#c2688e', l: '#f7bcd3', namn: 'rosa' },
    green:  { f: '#6aa84f', d: '#4a7f36', l: '#a9d091', namn: 'grön' }
  };

  var COLS = 8, ROWS = 6, AXEL = 3.5;   /* spegellinjen mellan kolumn 3 och 4 */

  /* vänstra halvan av varje bild: [kolumn, rad, färg] */
  var BILDER = [
    {
      namn: 'Fjärilen!', ikon: 'fjäril', dekor: 'kropp',
      rutor: [[2, 1, 'coral'], [1, 2, 'coral'], [2, 2, 'teal'], [3, 2, 'coral'], [2, 3, 'teal']]
    },
    {
      namn: 'Stjärnan!', ikon: 'stjärna', dekor: null,
      rutor: [[3, 0, 'gold'], [2, 1, 'gold'], [2, 2, 'orange'], [1, 2, 'gold'],
              [3, 2, 'gold'], [2, 3, 'orange']]
    },
    {
      namn: 'Fisken!', ikon: 'fisk', dekor: 'ogon',
      rutor: [[2, 1, 'blue'], [1, 2, 'blue'], [2, 2, 'gold'], [3, 2, 'blue'],
              [1, 3, 'blue'], [2, 3, 'blue']]
    },
    {
      namn: 'Blomman!', ikon: 'blomma', dekor: 'stjalk',
      rutor: [[2, 0, 'pink'], [1, 1, 'pink'], [2, 1, 'gold'], [3, 1, 'pink'],
              [2, 2, 'gold'], [1, 3, 'green'], [2, 3, 'green'], [3, 3, 'green']]
    }
  ];

  var W = 0, H = 0, DPR = 1;
  var L = {};
  var nu = 0;

  var G = {
    fas: 'intro',       /* intro | spel | fest */
    bild: 0,
    klar: [false, false, false, false],
    mal: [],            /* målrutor på höger sida: {c,r,col,done} */
    chips: [],          /* [{col}] */
    sel: -1,
    drag: null,         /* {ci, x, y, moved} */
    pop: [],            /* {c,r,t} */
    flyg: null,         /* stjärna som flyger till hyllan */
    klarT: 0,           /* tid sedan bilden blev klar */
    klarNu: false,
    fel: 0,
    hintT: 0,
    skak: 0,
    pause: 0, glomd: null, auto: true,
    gnistor: [],
    friNamn: -1
  };

  /* ---------------- ljud ---------------- */
  var AC = null;
  function ac() {
    if (!AC) {
      var A = window.AudioContext || window.webkitAudioContext;
      if (A) { try { AC = new A(); } catch (e) { AC = null; } }
    }
    if (AC && AC.state === 'suspended') AC.resume();
    return AC;
  }
  function tone(f, dur, vol, type, slide) {
    var a = ac();
    if (!a) return;
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, a.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, slide), a.currentTime + dur);
    g.gain.setValueAtTime(0, a.currentTime);
    g.gain.linearRampToValueAtTime(vol == null ? 0.13 : vol, a.currentTime + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, a.currentTime + dur);
    o.connect(g).connect(a.destination);
    o.start();
    o.stop(a.currentTime + dur + 0.02);
  }
  function plopp() { tone(620, 0.10, 0.09, 'triangle', 880); }
  function glas() { tone(880, 0.13, 0.10, 'sine'); setTimeout(function () { tone(1180, 0.20, 0.085, 'sine'); }, 85); }
  function mjukNej() { tone(330, 0.16, 0.075, 'triangle', 250); }
  function fanfar() {
    [523, 659, 784, 1047].forEach(function (f, i) {
      setTimeout(function () { tone(f, 0.26, 0.11, 'triangle'); }, i * 130);
    });
  }

  function say(text, nu2) {
  /* rösten är en inspelad mp3-fil (Shipholm TTS) – saknas den är appen tyst */
  if (!text) return;
  if (window.__rost && window.__rost(text)) return;
}

  /* ---------------- layout ---------------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function layout() {
    W = Math.max(300, innerWidth);
    H = Math.max(320, innerHeight);
    DPR = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';

    var land = W / H > 1.12;
    var margin = clamp(Math.min(W, H) * 0.035, 10, 34);
    var topBar = clamp(H * 0.075, 44, 78);
    var hyllH = clamp(Math.min(W, H) * 0.105, 44, 66);
    var gap = clamp(Math.min(W, H) * 0.008, 4, 9);

    var aX0 = margin, aY0 = topBar + hyllH + 6, aX1, aY1;
    var palette = null;

    if (land) {
      var kW = clamp(W * 0.10, 78, 132);
      var pw = clamp(W * 0.135, 86, 148);
      aX0 = margin + kW;
      aX1 = W - margin - pw - 6;
      aY1 = H - margin * 0.7;
      palette = { x: W - margin - pw / 2, y: aY0, w: pw, h: aY1 - aY0, vert: true };
    } else {
      var ph = clamp(H * 0.155, 92, 156);
      aX1 = W - margin;
      aY1 = H - ph - 4;
      palette = { x: W / 2, y: aY1 + 6, w: W - margin * 2, h: ph - 6, vert: false };
    }

    var areaW = Math.max(120, aX1 - aX0), areaH = Math.max(120, aY1 - aY0);
    var cell = Math.min((areaW - gap * (COLS - 1)) / COLS - 0.001,
                        (areaH - gap * (ROWS - 1)) / ROWS - 0.001);
    cell = Math.max(24, cell);
    var bw = cell * COLS + gap * (COLS - 1);
    var bh = cell * ROWS + gap * (ROWS - 1);
    var bx = aX0 + (areaW - bw) / 2;
    var by = aY0 + (areaH - bh) / 2;

    var chipR = clamp(cell * 0.44, 30, 54);

    L = {
      land: land, margin: margin, topBar: topBar, hyllH: hyllH,
      bx: bx, by: by, cell: cell, gap: gap, bw: bw, bh: bh,
      axelX: bx + bw / 2,
      chipR: chipR, palette: palette,
      kotten: { x: land ? margin + kW / 2 : margin + 34, y: H - 4, w: clamp(H * 0.13, 92, 176) },
      knappR: clamp(Math.min(W, H) * 0.085, 34, 62)
    };
    /* högtalaren: uppläsningen kan höras igen (uppe till höger) */
    var spkR = clamp(topBar * 0.42, 18, 26);
    L.spk = { x: W - margin - spkR, y: topBar * 0.52, r: spkR };
    placeraChips();
  }

  function cellX(c) { return L.bx + c * (L.cell + L.gap) + L.cell / 2; }
  function cellY(r) { return L.by + r * (L.cell + L.gap) + L.cell / 2; }
  function hyllX(i) {
    var n = 4, s = L.hyllH * 0.86, g = s * 0.24;
    var tot = n * s + (n - 1) * g;
    return W / 2 - tot / 2 + s / 2 + i * (s + g);
  }
  function hyllY() { return L.topBar + L.hyllH * 0.5; }

  function placeraChips() {
    var p = L.palette, n = G.chips.length;
    if (!n) return;
    if (p.vert) {
      var step = Math.min(L.chipR * 2.35, (p.h - 10) / n);
      var y0 = p.y + p.h / 2 - (n - 1) * step / 2;
      for (var i = 0; i < n; i++) {
        G.chips[i].x = p.x; G.chips[i].y = y0 + i * step; G.chips[i].r = L.chipR;
      }
    } else {
      var step2 = Math.min(L.chipR * 2.5, (p.w - 10) / n);
      var x0 = p.x - (n - 1) * step2 / 2;
      for (var j = 0; j < n; j++) {
        G.chips[j].x = x0 + j * step2; G.chips[j].y = p.y + p.h / 2; G.chips[j].r = L.chipR;
      }
    }
  }

  /* ---------------- spelgång ---------------- */
  function nyBild(i) {
    var P = BILDER[i];
    G.bild = i;
    G.mal = [];
    var sedda = {}, chips = [];
    P.rutor.forEach(function (r) {
      if (!sedda[r[2]]) { sedda[r[2]] = 1; chips.push({ col: r[2] }); }
    });
    P.rutor.forEach(function (r) {
      G.mal.push({ c: COLS - 1 - r[0], r: r[1], col: r[2], done: false });
    });
    G.chips = chips;
    G.sel = -1; G.drag = null; G.pop = [];
    G.klarNu = false; G.klarT = 0; G.fel = 0; G.hintT = 0; G.skak = 0;
    G.pause = 0; G.glomd = null;
    placeraChips();
    report('round_start');
  }

  function startSpel() {
    G.fas = 'spel';
    G.klar = [false, false, false, false];
    G.flyg = null; G.gnistor = []; G.friNamn = -1;
    nyBild(0);
    say('Gör andra sidan likadan', true);
  }

  function rundaKlar() {
    if (G.klarNu) return;
    G.klarNu = true;
    G.klarT = 0;
    var P = BILDER[G.bild];
    G.klar[G.bild] = true;
    var forsta = G.mal.filter(function (m) { return !m.miss; }).length;
    report('round_done', Math.round(100 * forsta / G.mal.length));
    glas();
    setTimeout(fanfar, 260);
    say(P.namn, true);
    for (var i = 0; i < 16; i++) {
      G.gnistor.push({
        x: L.axelX + (Math.random() - 0.5) * L.bw * 0.6,
        y: L.by + Math.random() * L.bh * 0.5,
        vx: (Math.random() - 0.5) * 200, vy: -Math.random() * 260,
        liv: 1.2, col: ['#f7c948', '#ffffff', '#a9d091'][i % 3]
      });
    }
    G.flyg = {
      x0: L.axelX, y0: L.by + L.bh / 2, x1: hyllX(G.bild), y1: hyllY(),
      t: 0, dur: 0.85
    };
  }

  function nastaBild() {
    if (G.bild + 1 >= BILDER.length) { tillFest(); return; }
    nyBild(G.bild + 1);
    if (G.bild === 1) say('Gör den andra sidan likadan', true);
  }

  function tillFest() {
    G.fas = 'fest';
    G.drag = null; G.sel = -1; G.pop = []; G.pause = 0; G.glomd = null;
    say('Fyra bilder! Bra jobbat!', true);
    fanfar();
    for (var i = 0; i < 44; i++) {
      G.gnistor.push({
        x: W / 2 + (Math.random() - 0.5) * W * 0.7,
        y: H * 0.30 + Math.random() * H * 0.22,
        vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 320,
        liv: 1.5, col: ['#f7c948', '#e98061', '#4fae94', '#5b8fc9'][i % 4]
      });
    }
  }

  function vanta(sek, fn) { G.pause = sek; G.glomd = fn; }

  function lagg(c, r, col) {
    for (var i = 0; i < G.mal.length; i++) {
      var m = G.mal[i];
      if (m.c === c && m.r === r) {
        if (m.done) return false;
        if (m.col !== col) {
          G.fel++;
          m.miss = true;
          report('hint');
          G.skak = 1;
          G.hintT = 2.6;
          mjukNej();
          if (G.fel === 2) say('Titta på andra sidan', true);
          return false;
        }
        m.done = true;
        G.pop.push({ c: c, r: r, t: 0 });
        plopp();
        setTimeout(function () { tone(1046, 0.12, 0.06, 'sine'); }, 90);
        G.fel = 0;
        if (G.mal.every(function (q) { return q.done; })) rundaKlar();
        return true;
      }
    }
    return false;
  }

  /* ---------------- pek ---------------- */
  function pos(e) {
    var b = cv.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  }
  function cellAt(p) {
    var c = Math.round((p.x - L.bx - L.cell / 2) / (L.cell + L.gap));
    var r = Math.round((p.y - L.by - L.cell / 2) / (L.cell + L.gap));
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;
    if (Math.abs(p.x - cellX(c)) > L.cell * 0.62) return null;
    if (Math.abs(p.y - cellY(r)) > L.cell * 0.62) return null;
    return { c: c, r: r };
  }
  function chipAt(p) {
    for (var i = 0; i < G.chips.length; i++) {
      var ch = G.chips[i];
      var dx = p.x - ch.x, dy = p.y - ch.y;
      if (dx * dx + dy * dy < ch.r * ch.r * 1.55) return i;
    }
    return -1;
  }
  function iKnapp(p) {
    if (!L.igen) return false;
    var dx = p.x - L.igen.x, dy = p.y - L.igen.y;
    return dx * dx + dy * dy < L.igen.r * L.igen.r * 1.5;
  }
  function iSpk(p) {
    if (!L.spk) return false;
    var dx = p.x - L.spk.x, dy = p.y - L.spk.y, r = L.spk.r * 1.35;
    return dx * dx + dy * dy < r * r;
  }

  cv.addEventListener('pointerdown', function (e) {
    ac();
    var p = pos(e);
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}

    if (G.fas === 'intro') { startSpel(); return; }

    /* högtalaren: hör instruktionen igen */
    if (iSpk(p)) { say('Gör andra sidan likadan', true); return; }

    if (G.fas === 'fest') {
      if (iKnapp(p)) { startSpel(); return; }
      var k = festIkonAt(p);
      if (k >= 0) { say(BILDER[k].namn, true); G.friNamn = k; G.friT = 0; }
      return;
    }

    if (G.pause > 0 || G.klarNu) return;

    var ci = chipAt(p);
    if (ci >= 0) {
      G.drag = { ci: ci, x: p.x, y: p.y, moved: false, ox: p.x - G.chips[ci].x, oy: p.y - G.chips[ci].y };
      return;
    }
    if (G.sel >= 0) {
      var cell = cellAt(p);
      if (cell) {
        var col = G.chips[G.sel].col;
        if (lagg(cell.c, cell.r, col)) G.sel = -1;
        return;
      }
      G.sel = -1;
    }
  });

  cv.addEventListener('pointermove', function (e) {
    if (!G.drag) return;
    var p = pos(e);
    var d = G.drag;
    if (!d.moved && Math.abs(p.x - d.x) + Math.abs(p.y - d.y) > 10) d.moved = true;
    if (d.moved) {
      G.chips[d.ci].x = p.x + d.ox;
      G.chips[d.ci].y = p.y + d.oy;
    }
  });

  function slapp(e) {
    if (!G.drag) return;
    var p = pos(e);
    var d = G.drag;
    G.drag = null;
    var ch = G.chips[d.ci];
    if (d.moved) {
      var cell = cellAt(p);
      var sat = false;
      if (cell) sat = lagg(cell.c, cell.r, ch.col);
      if (!sat) placeraChips();
    } else {
      G.sel = (G.sel === d.ci) ? -1 : d.ci;
      placeraChips();
    }
  }
  cv.addEventListener('pointerup', slapp);
  cv.addEventListener('pointercancel', function () { if (G.drag) { G.drag = null; placeraChips(); } });

  window.addEventListener('resize', function () { layout(); });
  window.addEventListener('orientationchange', function () { setTimeout(layout, 120); });

  /* ---------------- ritning ---------------- */
  function rr(x, y, w, h, r, fill) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function circ(x, y, r, fill) {
    ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function textFit(str, x, y, maxW, size, col, weight) {
    var s = size;
    do {
      ctx.font = (weight || 800) + ' ' + s + 'px "Trebuchet MS", ui-rounded, system-ui, sans-serif';
      if (ctx.measureText(str).width <= maxW || s <= 10) break;
      s -= 1;
    } while (s > 10);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = col || COL.ink;
    ctx.fillText(str, x, y);
  }

  function drawBg(t) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, COL.sky1);
    g.addColorStop(1, COL.sky2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    /* sol */
    var sx = W * 0.88, sy = L.topBar * 0.62, sr = clamp(Math.min(W, H) * 0.035, 14, 30);
    ctx.save(); ctx.globalAlpha = 0.9;
    circ(sx, sy, sr * 1.7, 'rgba(255,236,170,0.45)');
    circ(sx, sy, sr, '#ffe6a3');
    ctx.restore();

    /* moln */
    ctx.save(); ctx.globalAlpha = 0.62;
    for (var i = 0; i < 3; i++) {
      var cx = ((t * 7 + i * 420 + 60) % (W + 260)) - 130;
      var cy = L.topBar + 26 + i * 22;
      circ(cx, cy, 16, '#ffffff');
      if ('ellipse' in ctx) {
        ctx.beginPath(); ctx.ellipse(cx + 22, cy - 5, 22, 15, 0, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
      }
      circ(cx + 46, cy + 2, 14, '#ffffff');
    }
    ctx.restore();

    /* äng */
    var gy = H * 0.80;
    ctx.fillStyle = COL.grassD;
    ctx.beginPath();
    ctx.moveTo(0, gy + 6);
    ctx.quadraticCurveTo(W * 0.28, gy - 14, W * 0.55, gy + 4);
    ctx.quadraticCurveTo(W * 0.8, gy + 18, W, gy - 2);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = COL.grass;
    ctx.beginPath();
    ctx.moveTo(0, gy + 40);
    ctx.quadraticCurveTo(W * 0.32, gy + 20, W * 0.62, gy + 42);
    ctx.quadraticCurveTo(W * 0.86, gy + 56, W, gy + 40);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

    /* små blommor i gräset */
    for (var b = 0; b < 7; b++) {
      var fx = W * (0.04 + b * 0.145), fy = H - 14 - (b % 3) * 16;
      ctx.globalAlpha = 0.75;
      circ(fx, fy, 4.5, b % 2 ? '#f6e7a8' : '#f3b6c8');
      circ(fx, fy - 4, 2.4, '#fdf6e6');
      ctx.globalAlpha = 1;
    }

    /* träd vid kanterna */
    trad(L.margin * 0.5, gy + 4, clamp(Math.min(W, H) * 0.045, 14, 30), t);
    trad(W - L.margin * 0.5, gy + 8, clamp(Math.min(W, H) * 0.05, 15, 32), t + 1.7);
  }

  function trad(x, y, s, t) {
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = COL.woodDD;
    ctx.fillRect(x - s * 0.09, y - s * 0.9, s * 0.18, s * 0.9);
    ctx.fillStyle = COL.leafD;
    circ(x, y - s * 1.0, s * 0.48, COL.leafD);
    ctx.fillStyle = COL.leaf;
    circ(x - s * 0.24, y - s * 1.12, s * 0.32, COL.leaf);
    circ(x + s * 0.26, y - s * 1.14, s * 0.29, COL.leaf);
    ctx.restore();
  }

  /* en ruta (bricka) i rutnätet */
  function drawRuta(c, r, colId, skala, glod) {
    var s = L.cell, x = cellX(c) - s / 2 + 2.5, y = cellY(r) - s / 2 + 2.5;
    var w = s - 5, h = s - 5;
    var f = FARG[colId];
    skala = skala == null ? 1 : skala;
    if (skala !== 1) {
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.scale(skala, skala);
      ctx.translate(-(x + w / 2), -(y + h / 2));
    }
    rr(x, y, w, h, Math.min(12, w * 0.22), f.d);
    rr(x, y + 2, w, h - 3, Math.min(12, w * 0.22), f.f);
    ctx.save();
    ctx.globalAlpha = 0.35;
    var hx = c >= COLS / 2 ? x + w * 0.45 : x + w * 0.13;
    rr(hx, y + h * 0.13, w * 0.42, h * 0.26, Math.min(8, w * 0.13), '#ffffff');
    ctx.restore();
    if (glod) {
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(nu * 6);
      rr(x - 2, y - 2, w + 4, h + 4, Math.min(14, w * 0.24), null);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }
    if (skala !== 1) ctx.restore();
  }

  function drawSpok(c, r, colId, t) {
    var s = L.cell, x = cellX(c) - s / 2 + 2.5, y = cellY(r) - s / 2 + 2.5;
    var w = s - 5, h = s - 5, f = FARG[colId];
    ctx.save();
    ctx.globalAlpha = 0.16;
    rr(x, y, w, h, Math.min(12, w * 0.22), f.f);
    ctx.globalAlpha = 0.55;
    ctx.setLineDash([Math.max(4, s * 0.11), Math.max(4, s * 0.1)]);
    ctx.lineDashOffset = -t * 12;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = f.d;
    rr(x, y, w, h, Math.min(12, w * 0.22), null);
    ctx.stroke();
    ctx.restore();
  }

  /* bilden på tavlan: vänster halva fylld, höger halva mål */
  function drawTavla(t) {
    var pad = Math.max(6, L.cell * 0.14);
    var fx = L.bx - pad, fy = L.by - pad, fw = L.bw + pad * 2, fh = L.bh + pad * 2;
    var rad = Math.min(18, pad + 8);

    /* skugga + ram */
    ctx.save();
    ctx.fillStyle = 'rgba(30,46,40,0.13)';
    rr(fx + 4, fy + 7, fw, fh, rad, 'rgba(30,46,40,0.13)');
    ctx.restore();
    rr(fx, fy, fw, fh, rad, COL.woodD);
    rr(fx + 2, fy + 2, fw - 4, fh - 4, rad - 2, COL.wood);
    rr(fx + pad * 0.45, fy + pad * 0.45, fw - pad * 0.9, fh - pad * 0.9, Math.max(6, rad - 8), COL.card);

    /* spegellinjen */
    ctx.save();
    ctx.setLineDash([Math.max(5, L.cell * 0.14), Math.max(5, L.cell * 0.13)]);
    ctx.lineDashOffset = t * 9;
    ctx.lineWidth = Math.max(2, L.cell * 0.035);
    ctx.strokeStyle = 'rgba(90,120,150,0.5)';
    ctx.beginPath();
    ctx.moveTo(L.axelX, L.by - 4);
    ctx.lineTo(L.axelX, L.by + L.bh + 4);
    ctx.stroke();
    ctx.restore();
    /* liten spegelglans uppe på linjen */
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.2 * Math.sin(t * 2.2);
    circ(L.axelX, L.by - 4, Math.max(3, L.cell * 0.055), '#9fc6e0');
    ctx.restore();

    var P = BILDER[G.bild];

    /* vänstra halvan: färdig */
    P.rutor.forEach(function (q) {
      drawRuta(q[0], q[1], q[2], 1, false);
    });

    /* högra halvan: mål */
    G.mal.forEach(function (m) {
      if (!m.done) drawSpok(m.c, m.r, m.col, t);
    });

    /* placerade brickor ritas igen med pop */
    G.mal.forEach(function (m) {
      if (!m.done) return;
      var k = 1;
      for (var i = 0; i < G.pop.length; i++) {
        if (G.pop[i].c === m.c && G.pop[i].r === m.r) {
          var tt = clamp(G.pop[i].t / 0.28, 0, 1);
          k = 0.55 + 0.45 * tt + 0.28 * Math.sin(tt * Math.PI);
        }
      }
      drawRuta(m.c, m.r, m.col, k, false);
    });

    /* dekor som ligger på spegellinjen — ritas ovanpå brickorna */
    if (P.dekor === 'kropp') {
      var cx = L.axelX, cy = cellY(2), hh = L.cell * 1.9, ww = L.cell * 0.26;
      ctx.save();
      ctx.fillStyle = '#8a6244';
      if ('ellipse' in ctx) {
        ctx.beginPath(); ctx.ellipse(cx, cy + L.cell * 0.15, ww, hh / 2, 0, 0, Math.PI * 2); ctx.fill();
      } else circ(cx, cy, ww, '#8a6244');
      ctx.strokeStyle = '#8a6244'; ctx.lineWidth = Math.max(2, L.cell * 0.05); ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh * 0.42);
      ctx.quadraticCurveTo(cx - L.cell * 0.45, cy - hh * 0.75, cx - L.cell * 0.6, cy - hh * 0.95);
      ctx.moveTo(cx, cy - hh * 0.42);
      ctx.quadraticCurveTo(cx + L.cell * 0.45, cy - hh * 0.75, cx + L.cell * 0.6, cy - hh * 0.95);
      ctx.stroke();
      ctx.restore();
    } else if (P.dekor === 'stjalk') {
      var sy0 = cellY(3) + L.cell * 0.4, sy1 = L.by + L.bh - L.cell * 0.18;
      ctx.save();
      ctx.strokeStyle = FARG.green.d; ctx.lineWidth = Math.max(4, L.cell * 0.10); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(L.axelX, sy0); ctx.lineTo(L.axelX, sy1); ctx.stroke();
      ctx.fillStyle = FARG.green.f;
      [-1, 1].forEach(function (sida) {
        ctx.beginPath();
        ctx.moveTo(L.axelX, sy1 - L.cell * 0.30);
        ctx.quadraticCurveTo(L.axelX + sida * L.cell * 0.42, sy1 - L.cell * 0.62,
                             L.axelX + sida * L.cell * 0.72, sy1 - L.cell * 0.20);
        ctx.quadraticCurveTo(L.axelX + sida * L.cell * 0.36, sy1 - L.cell * 0.10,
                             L.axelX, sy1 - L.cell * 0.30);
        ctx.closePath(); ctx.fill();
      });
      ctx.restore();
    } else if (P.dekor === 'ogon') {
      [1, COLS - 2].forEach(function (c) {
        var sida = c < COLS / 2 ? -1 : 1;
        var ex = cellX(c), ey = cellY(2), er = Math.max(3, L.cell * 0.115);
        circ(ex, ey, er, '#fffdf7');
        circ(ex + er * 0.28 * sida, ey, er * 0.5, '#3a302a');
      });
    }

    /* målrutan som lyser när barnet behöver hjälp */
    if (G.hintT > 0) {
      G.mal.forEach(function (m) {
        if (!m.done) {
          drawRuta(m.c, m.r, m.col, 0.9, true);
          return;
        }
      });
    }

    /* hela bilden skimrar när den är klar */
    if (G.klarNu && G.klarT < 1.1) {
      ctx.save();
      ctx.globalAlpha = 0.35 * (1 - G.klarT / 1.1);
      rr(fx - 3, fy - 3, fw + 6, fh + 6, rad + 3, '#ffffff');
      ctx.restore();
    }
  }

  /* små ikoner till hyllan och festen */
  function drawIkon(typ, cx, cy, s, t) {
    ctx.save();
    ctx.translate(cx, cy);
    var k = s / 100;
    ctx.scale(k, k);
    if (typ === 'fjäril') {
      var v = 1 + 0.10 * Math.sin(t * 5);
      ctx.save(); ctx.scale(v, 1);
      ctx.fillStyle = FARG.coral.f;
      ctx.beginPath(); ctx.ellipse(-22, -14, 24, 30, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(22, -14, 24, 30, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = FARG.teal.f;
      ctx.beginPath(); ctx.ellipse(-18, 22, 17, 21, -0.35, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(18, 22, 17, 21, 0.35, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#8a6244';
      ctx.beginPath(); ctx.ellipse(0, 4, 6, 34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8a6244'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -28); ctx.quadraticCurveTo(-14, -40, -20, -46);
      ctx.moveTo(0, -28); ctx.quadraticCurveTo(14, -40, 20, -46);
      ctx.stroke();
    } else if (typ === 'stjärna') {
      ctx.fillStyle = FARG.gold.f;
      ctx.strokeStyle = FARG.gold.d; ctx.lineWidth = 3;
      ctx.beginPath();
      for (var i = 0; i < 10; i++) {
        var a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? 22 : 48;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
        else ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = FARG.orange.f;
      ctx.beginPath(); ctx.arc(0, 4, 13, 0, Math.PI * 2); ctx.fill();
    } else if (typ === 'fisk') {
      ctx.fillStyle = FARG.blue.f;
      ctx.beginPath(); ctx.ellipse(0, 0, 42, 28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = FARG.blue.d;
      ctx.beginPath();
      ctx.moveTo(38, 0); ctx.lineTo(56, -22); ctx.lineTo(56, 22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = FARG.gold.f;
      ctx.beginPath(); ctx.ellipse(-6, 8, 20, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fffdf7'; ctx.beginPath(); ctx.arc(-22, -8, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3a302a'; ctx.beginPath(); ctx.arc(-20, -8, 4, 0, Math.PI * 2); ctx.fill();
    } else if (typ === 'blomma') {
      ctx.fillStyle = FARG.pink.f;
      for (var p = 0; p < 5; p++) {
        var an = p * Math.PI * 2 / 5 - Math.PI / 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(an) * 25, Math.sin(an) * 25, 18, 22, an, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = FARG.gold.f;
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = FARG.green.d;
      ctx.fillRect(-3.5, 34, 7, 30);
    }
    ctx.restore();
  }

  function drawHyllan(t) {
    var s = L.hyllH * 0.86;
    /* hyllplanka */
    ctx.save();
    ctx.globalAlpha = 0.55;
    rr(W / 2 - (4 * s + 3 * s * 0.24) / 2 - 6, hyllY() + s / 2 + 1, 4 * s + 3 * s * 0.24 + 12, 5, 3, COL.woodD);
    ctx.restore();
    for (var i = 0; i < 4; i++) {
      var x = hyllX(i), y = hyllY();
      ctx.save();
      if (G.klar[i]) {
        rr(x - s / 2, y - s / 2, s, s, 8, COL.card);
        ctx.strokeStyle = COL.cardEdge; ctx.lineWidth = 2;
        rr(x - s / 2, y - s / 2, s, s, 8, null); ctx.stroke();
        drawIkon(BILDER[i].ikon, x, y, s * 0.66, t + i);
        /* liten stjärna i hörnet */
        circ(x + s * 0.36, y - s * 0.36, s * 0.14, COL.star);
      } else {
        ctx.globalAlpha = 0.55;
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = COL.muted; ctx.lineWidth = 2;
        rr(x - s / 2, y - s / 2, s, s, 8, null); ctx.stroke();
        ctx.globalAlpha = 0.35;
        circ(x, y, s * 0.09, COL.muted);
      }
      ctx.restore();
    }
  }

  function drawChip(ch, i, t) {
    var r = ch.r, f = FARG[ch.col];
    var vald = (G.sel === i) || (G.drag && G.drag.ci === i);
    var k = vald ? 1.12 : 1 + 0.015 * Math.sin(t * 3 + i);
    var lift = vald ? -3 : 0;
    ctx.save();
    ctx.globalAlpha = 0.22;
    circ(ch.x, ch.y + r * 0.22, r * k, '#3f3a34');
    ctx.restore();
    circ(ch.x, ch.y + lift, r * k, f.d);
    circ(ch.x, ch.y + lift - r * 0.05, r * k * 0.94, f.f);
    ctx.save();
    ctx.globalAlpha = 0.45;
    circ(ch.x - r * 0.26, ch.y + lift - r * 0.30, r * 0.26, '#ffffff');
    ctx.restore();
    if (vald) {
      ctx.save();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      circ(ch.x, ch.y + lift, r * k * 1.10, null); ctx.stroke();
      ctx.restore();
    }
    if (G.hintT > 0) {
      var behov = false;
      for (var m = 0; m < G.mal.length; m++) if (!G.mal[m].done && G.mal[m].col === ch.col) behov = true;
      if (behov) {
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.30 * Math.sin(t * 7);
        ctx.strokeStyle = COL.star; ctx.lineWidth = 4;
        circ(ch.x, ch.y + lift, r * k * 1.16, null); ctx.stroke();
        ctx.restore();
      }
    }
  }

  /* högtalaren uppe till höger: uppläsningen kan höras igen */
  function drawSpk(t) {
    var s = L.spk;
    if (!s) return;
    circ(s.x, s.y, s.r, 'rgba(255,255,255,0.82)');
    ctx.save();
    ctx.strokeStyle = 'rgba(63,58,52,0.18)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.fillStyle = COL.ink;
    var r = s.r;
    ctx.beginPath();
    ctx.moveTo(s.x - r * 0.46, s.y - r * 0.16);
    ctx.lineTo(s.x - r * 0.14, s.y - r * 0.16);
    ctx.lineTo(s.x + r * 0.18, s.y - r * 0.46);
    ctx.lineTo(s.x + r * 0.18, s.y + r * 0.46);
    ctx.lineTo(s.x - r * 0.14, s.y + r * 0.16);
    ctx.lineTo(s.x - r * 0.46, s.y + r * 0.16);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = COL.ink; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    var pul = 1 + 0.10 * Math.sin(t * 4);
    ctx.beginPath(); ctx.arc(s.x + r * 0.30, s.y, r * 0.34 * pul, -0.9, 0.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(s.x + r * 0.30, s.y, r * 0.58 * pul, -0.9, 0.9); ctx.stroke();
    ctx.restore();
  }

  function drawKotten(t) {
    if (!window.KOTTEN) return;
    var k = L.kotten, w = k.w;
    ctx.save();
    ctx.globalAlpha = 0.16;
    if ('ellipse' in ctx) {
      ctx.beginPath(); ctx.ellipse(k.x, k.y - 2, w * 0.30, w * 0.055, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#3f3a34'; ctx.fill();
    }
    ctx.restore();
    var vinka = (G.fas === 'intro' || (G.klarNu && G.klarT < 1.0) || G.fas === 'fest')
      ? 0.5 + 0.5 * Math.sin(t * 5) : 0;
    try { KOTTEN.drawAtFeet(ctx, k.x, k.y, w, { wave: vinka }); } catch (e) { errs.push('kotten: ' + e); }
  }

  function attKna(cx, cy, r, pul) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    circ(cx, cy + r * 0.12, r * pul, COL.coralD);
    ctx.restore();
    circ(cx, cy, r * pul, COL.coral);
    circ(cx, cy - r * 0.05, r * pul * 0.92, '#f2916f');
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.20, cy - r * 0.32);
    ctx.lineTo(cx + r * 0.36, cy);
    ctx.lineTo(cx - r * 0.20, cy + r * 0.32);
    ctx.closePath(); ctx.fill();
  }

  function knappText(cx, cy, r, str) {
    var w = Math.min(r * 4.6, Math.max(r * 2.6, r * 2.9));
    rr(cx - w / 2, cy + r * 1.02, w, r * 0.56, r * 0.28, 'rgba(255,250,243,0.96)');
    textFit(str, cx, cy + r * 1.30, w - 12, Math.round(r * 0.34), COL.ink, 800);
  }

  function drawIntro(t) {
    var cy = H * 0.30;
    ctx.save();
    ctx.globalAlpha = 0.30;
    circ(W / 2, cy, Math.min(W, H) * 0.22, '#ffffff');
    ctx.restore();

    /* demo: halv hjärta-stjärna som speglar sig */
    var demoR = clamp(Math.min(W, H) * 0.055, 16, 34);
    var dx = W / 2 - demoR * 2.4, dy = cy;
    var fas = (t * 0.5) % 1;
    for (var i = 0; i < 4; i++) {
      var px = dx + i * demoR * 1.15, on = i < 2 || fas > (i - 2) * 0.25 + 0.15;
      rr(px, dy - demoR * 0.5, demoR * 0.9, demoR * 0.9, 6, on ? (i < 2 ? FARG.coral.f : FARG.teal.f) : 'rgba(255,255,255,0.55)');
    }
    ctx.save();
    ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(90,120,150,0.55)';
    ctx.beginPath(); ctx.moveTo(W / 2, cy - demoR * 1.6); ctx.lineTo(W / 2, cy + demoR * 1.6); ctx.stroke();
    ctx.restore();

    textFit('Spegelängen', W / 2, H * 0.115, W * 0.86, clamp(Math.min(W, H) * 0.072, 26, 54), COL.ink, 800);
    textFit('Gör andra sidan likadan', W / 2, H * 0.185, W * 0.8, clamp(Math.min(W, H) * 0.036, 14, 24), COL.muted, 700);

    var r = L.knappR, by = H - Math.max(96, H * 0.16);
    attKna(W / 2, by, r, 1 + 0.04 * Math.sin(t * 4.4));
    knappText(W / 2, by, r, 'BÖRJA');
    L.igen = null;
    drawKotten(t);
  }

  function festRuta(i) {
    var n = 4, big = H / W > 1.2;
    var s = Math.min(big ? W * 0.36 : W * 0.30, H * 0.26);
    var gap = s * 0.16;
    var cols = 2;
    var tot = cols * s + gap;
    var x0 = W / 2 - tot / 2 + s / 2;
    var y0 = L.topBar + H * 0.07 + s / 2;
    var cx = x0 + (i % cols) * (s + gap);
    var cy = y0 + Math.floor(i / cols) * (s + gap + H * 0.015);
    return { x: cx, y: cy, s: s };
  }
  function festIkonAt(p) {
    for (var i = 0; i < 4; i++) {
      var r = L.festRutor[i];
      if (Math.abs(p.x - r.x) < r.s / 2 && Math.abs(p.y - r.y) < r.s / 2) return i;
    }
    return -1;
  }

  function drawFest(t) {
    L.festRutor = [];
    for (var i = 0; i < 4; i++) {
      var r = festRuta(i);
      L.festRutor.push(r);
      ctx.save();
      ctx.globalAlpha = 0.16;
      rr(r.x - r.s / 2 + 4, r.y - r.s / 2 + 7, r.s, r.s, 18, '#1e2e28');
      ctx.restore();
      rr(r.x - r.s / 2, r.y - r.s / 2, r.s, r.s, 18, COL.wood);
      rr(r.x - r.s / 2 + 5, r.y - r.s / 2 + 5, r.s - 10, r.s - 10, 14, COL.card);
      drawIkon(BILDER[i].ikon, r.x, r.y, r.s * 0.62, t + i * 0.7);
    }

    var rr2 = L.knappR;
    /* knappen och dess text ska få plats ovanför skärmens nederkant */
    var by = Math.min(H - Math.max(70, H * 0.115), H - rr2 * 1.58 - 12);
    attKna(W / 2, by, rr2, 1 + 0.04 * Math.sin(t * 4.6));
    knappText(W / 2, by, rr2, 'en gång till');
    L.igen = { x: W / 2, y: by, r: rr2 };
    drawKotten(t);
  }

  function drawGnistor(dt) {
    for (var i = G.gnistor.length - 1; i >= 0; i--) {
      var p = G.gnistor[i];
      p.liv -= dt;
      if (p.liv <= 0) { G.gnistor.splice(i, 1); continue; }
      p.vy += 420 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.save();
      ctx.globalAlpha = clamp(p.liv / 1.0, 0, 1);
      circ(p.x, p.y, 4, p.col);
      ctx.restore();
    }
  }

  function drawFlyg(t) {
    var f = G.flyg;
    if (!f) return;
    var k = clamp(f.t / f.dur, 0, 1);
    var e = 1 - Math.pow(1 - k, 3);
    var x = f.x0 + (f.x1 - f.x0) * e;
    var y = f.y0 + (f.y1 - f.y0) * e - Math.sin(k * Math.PI) * L.cell * 1.2;
    var s = L.cell * (1 - 0.72 * e);
    ctx.save();
    ctx.globalAlpha = 0.95;
    drawStjarna(x, y, s * 0.42, t);
    ctx.restore();
  }

  function drawStjarna(cx, cy, r, t) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(t * 5) * 0.18);
    ctx.fillStyle = COL.star;
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr3 = i % 2 ? r * 0.46 : r;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr3, Math.sin(a) * rr3);
      else ctx.lineTo(Math.cos(a) * rr3, Math.sin(a) * rr3);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function draw(t) {
    if (Math.abs(innerWidth - W) > 1 || Math.abs(innerHeight - H) > 1) layout();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawBg(t);

    if (G.fas === 'intro') { drawIntro(t); return; }

    drawSpk(t);

    if (G.fas === 'spel') {
      drawHyllan(t);
      textFit('Spegelängen', W / 2, L.topBar * 0.55, W * 0.5,
              clamp(L.topBar * 0.34, 12, 22), COL.muted, 800);
      drawTavla(t);
      drawKotten(t);
      /* färgbrickorna */
      if (!L.land) {
        ctx.save();
        ctx.globalAlpha = 0.5;
        rr(W / 2 - L.palette.w * 0.44, L.palette.y + 2, L.palette.w * 0.88, L.palette.h - 4,
           Math.min(24, L.palette.h * 0.3), 'rgba(255,250,243,0.55)');
        ctx.restore();
      }
      for (var i = 0; i < G.chips.length; i++) drawChip(G.chips[i], i, t);
      drawFlyg(t);
    }

    if (G.fas === 'fest') { drawFest(t); }

    drawGnistor(1 / 60);
    if (G.skak > 0) {
      ctx.save();
      ctx.globalAlpha = G.skak * 0.20;
      ctx.fillStyle = '#e98061';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  function update(dt) {
    if (G.hintT > 0) G.hintT = Math.max(0, G.hintT - dt);
    if (G.skak > 0) G.skak = Math.max(0, G.skak - dt * 2.0);
    for (var i = G.pop.length - 1; i >= 0; i--) {
      G.pop[i].t += dt;
      if (G.pop[i].t > 0.6) G.pop.splice(i, 1);
    }
    if (G.klarNu) {
      G.klarT += dt;
      if (G.klarT > 1.5 && !G.vantat && G.auto) {
        G.vantat = true;
        vanta(0.35, function () { G.vantat = false; nastaBild(); });
      }
    }
    if (G.flyg) {
      G.flyg.t += dt;
      if (G.flyg.t > G.flyg.dur + 0.1) G.flyg = null;
    }
    if (G.pause > 0) {
      G.pause -= dt;
      if (G.pause <= 0) {
        var f = G.glomd; G.glomd = null;
        if (f) f();
      }
    }
  }

  var forra = performance.now();
  function frame(ts) {
    try {
      nu = ts / 1000;
      var dt = Math.min(0.05, (ts - forra) / 1000);
      forra = ts;
      update(dt);
      draw(nu);
    } catch (e) {
      errs.push(String((e && e.stack) || e));
      if (errs.length > 20) errs.shift();
    }
    requestAnimationFrame(frame);
  }

  /* ---------------- testkrok ---------------- */
  window.__sp = {
    state: function () {
      return {
        fas: G.fas, bild: G.bild, klar: G.klar.slice(), klarNu: G.klarNu,
        mal: G.mal.map(function (m) {
          return { c: m.c, r: m.r, col: m.col, done: m.done };
        }),
        chips: G.chips.map(function (ch) {
          return { col: ch.col, x: Math.round(ch.x), y: Math.round(ch.y), r: Math.round(ch.r) };
        }),
        cell: Math.round(L.cell), bx: Math.round(L.bx), by: Math.round(L.by),
        W: W, H: H, sel: G.sel, fel: G.fel,
        kvar: G.mal.filter(function (m) { return !m.done; }).length,
        igen: L.igen ? { x: Math.round(L.igen.x), y: Math.round(L.igen.y), r: Math.round(L.igen.r) } : null,
        spk: L.spk ? { x: Math.round(L.spk.x), y: Math.round(L.spk.y), r: Math.round(L.spk.r) } : null,
        errs: errs.length
      };
    },
    start: function () { startSpel(); return this.state(); },
    ratt: function (c, r) {
      for (var i = 0; i < G.mal.length; i++) {
        var m = G.mal[i];
        if (m.c === c && m.r === r) return lagg(c, r, m.col);
      }
      return false;
    },
    fel: function (c, r) {
      for (var i = 0; i < G.mal.length; i++) {
        var m = G.mal[i];
        if (m.c === c && m.r === r) {
          for (var k = 0; k < G.chips.length; k++) {
            if (G.chips[k].col !== m.col) { return lagg(c, r, G.chips[k].col); }
          }
          return false;
        }
      }
      return false;
    },
    alla: function () {
      G.mal.slice().forEach(function (m) { if (!m.done) lagg(m.c, m.r, m.col); });
      return this.state();
    },
    nasta: function () { G.pause = 0; G.glomd = null; G.klarNu = false; G.klarT = 0; G.vantat = false; nastaBild(); return this.state(); },
    fest: function () { tillFest(); return this.state(); },
    auto: function (v) { G.auto = v !== false; return G.auto; },
    valj: function (i) { G.sel = i; return this.state(); },
    ruta: function (c, r) { return { x: Math.round(cellX(c)), y: Math.round(cellY(r)) }; },
    vanta: function () { G.pause = 0; return this.state(); },
    errs: function () { return errs.slice(); }
  };

  layout();
  requestAnimationFrame(frame);

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }
})();