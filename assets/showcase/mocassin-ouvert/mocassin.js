/* Mocassin ouvert — IV Web showcase (/web/mocassin-ouvert/).
   The foot carousel of the design export (design/mocassin-ouvert/), without
   React: the three foot shapes side by side, the chosen one in colour in the
   middle, its neighbours as translucent sketches at the edges.
   three.js r149 (three.r149.min.js) is loaded from here; the geometry is built
   in a worker made from footGeoFactory below, so it starts while three.js is
   still downloading. Changes from the export's viewer: the shadow map is drawn
   only when something moved, the pixel ratio drops when frames are slow,
   reduced motion is honoured, the neighbours peek in on phones too and fade in
   once built, the keyboard works, and a still image (the poster) stands in
   until the first frame or when WebGL is missing. */
(function () {
  'use strict';

  var me = document.currentScript;
  var src = me ? me.src : '';
  var cut = src.indexOf('?');
  var QUERY = cut < 0 ? '' : src.slice(cut); // cache-busting query, passed on to three.js
  var BASE = (cut < 0 ? src : src.slice(0, cut)).replace(/[^\/]*$/, '');
  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  function loadScript(url) {
    return new Promise(function (ok, ko) {
      var s = document.createElement('script');
      s.src = url;
      s.async = true;
      s.onload = ok;
      s.onerror = ko;
      document.head.appendChild(s);
    });
  }

  /* ---------- Procedural foot + open moccasin (pure JS, no DOM) ----------
     Taken unchanged from the design export (design/mocassin-ouvert/foot-viewer.js). */
  // Procedural foot + open moccasin, built from signed distance fields and meshed with surface nets.
  // Pure JS: no dependency. Right foot, x = heel→toes (length 1), y = up, z = lateral (+) / medial (−).
  function footGeoFactory() {
    var TIPS = {
      egyptien: [1.0, 0.948, 0.902, 0.852, 0.802],
      grec: [0.955, 1.0, 0.952, 0.892, 0.832],
      carre: [0.99, 0.99, 0.982, 0.935, 0.868]
    };
    var TOES = [
      { bx: 0.73, by: 0.056, bz: -0.112, r0: 0.051, r1: 0.042, spread: 1.04 },
      { bx: 0.76, by: 0.05, bz: -0.041, r0: 0.032, r1: 0.026, spread: 1.0 },
      { bx: 0.743, by: 0.046, bz: 0.018, r0: 0.03, r1: 0.024, spread: 1.06 },
      { bx: 0.716, by: 0.042, bz: 0.071, r0: 0.028, r1: 0.023, spread: 1.1 },
      { bx: 0.68, by: 0.038, bz: 0.118, r0: 0.027, r1: 0.022, spread: 1.14 }
    ];

    function smin(a, b, k) {
      var h = Math.max(k - Math.abs(a - b), 0) / k;
      return Math.min(a, b) - h * h * k * 0.25;
    }
    function ell(x, y, z, cx, cy, cz, rx, ry, rz) {
      var px = (x - cx) / rx, py = (y - cy) / ry, pz = (z - cz) / rz;
      var k0 = Math.sqrt(px * px + py * py + pz * pz);
      var qx = px / rx, qy = py / ry, qz = pz / rz;
      var k1 = Math.sqrt(qx * qx + qy * qy + qz * qz);
      if (k1 < 1e-9) return -Math.min(rx, ry, rz);
      return k0 * (k0 - 1) / k1;
    }
    function cap(x, y, z, ax, ay, az, bx, by, bz, ra, rb) {
      var bax = bx - ax, bay = by - ay, baz = bz - az;
      var pax = x - ax, pay = y - ay, paz = z - az;
      var h = (pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz);
      h = h < 0 ? 0 : h > 1 ? 1 : h;
      var dx = pax - bax * h, dy = pay - bay * h, dz = paz - baz * h;
      return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * h);
    }
    function sph(x, y, z, cx, cy, cz, r) {
      var dx = x - cx, dy = y - cy, dz = z - cz;
      return Math.sqrt(dx * dx + dy * dy + dz * dz) - r;
    }
    function smax(a, b, k) { return -smin(-a, -b, k); }
    function sstep(a, b, t) {
      t = (t - a) / (b - a);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      return t * t * (3 - 2 * t);
    }

    function makeFoot(type, gender) {
      var tips = TIPS[type] || TIPS.egyptien;
      var ws = gender === 'femme' ? 0.9 : 1.0;
      var hs = gender === 'femme' ? 0.94 : 1.0;
      var lg = gender === 'femme' ? 0.9 : 1.0;
      var sc = Math.min(ws, hs);
      // toe segments: base → knuckle → tip
      var segs = TOES.map(function (t, i) {
        var tipX = tips[i] - t.r1;
        var len = tipX - t.bx;
        var kx = t.bx + len * 0.5, ky = t.by + 0.006, kz = t.bz * (0.5 + 0.5 * t.spread);
        var ex = tipX, ey = t.r1 + 0.003, ez = t.bz * t.spread;
        var rm = (t.r0 + t.r1) * 0.5;
        return [t.bx, t.by, t.bz, kx, ky, kz, ex, ey, ez, t.r0, rm, t.r1];
      });
      function f(x, y0, z0) { return body(x, y0, z0, 0); }
      function last(x, y0, z0) { return body(x, y0, z0, 1); }
      function body(x, y0, z0, smooth) {
        var y = y0 / hs, z = z0 / ws;
        var d = ell(x, y, z, 0.118, 0.078, 0.004, 0.118, 0.088, 0.083);
        d = smin(d, ell(x, y, z, 0.37, 0.08, -0.006, 0.262, 0.104, 0.126), 0.08);
        d = smin(d, ell(x, y, z, 0.672, 0.058, -0.012, 0.15, 0.068, 0.178), 0.08);
        d = smin(d, cap(x, y, z, 0.12, 0.042, 0.06, 0.64, 0.036, 0.124, 0.042, 0.038), 0.06);
        d = smin(d, cap(x, y, z, 0.2, 0.2, 0.0, 0.56, 0.11, -0.03, 0.062, 0.05), 0.08);
        // leg
        var lz = z * ws / (ws * lg);
        var dl = cap(x, y, lz, 0.165, 0.13, 0.0, 0.186, 0.42, 0.0, 0.088, 0.07);
        dl = smin(dl, cap(x, y, lz, 0.186, 0.42, 0.0, 0.206, 0.86, 0.0, 0.07, 0.086), 0.05);
        dl = smin(dl, sph(x, y, lz, 0.186, 0.214, -0.064, 0.034), 0.04);
        dl = smin(dl, sph(x, y, lz, 0.163, 0.18, 0.066, 0.034), 0.04);
        d = smin(d, dl, 0.09);
        // toes
        var dt = 1;
        for (var i = 0; i < 5; i++) {
          var s = segs[i];
          var a = cap(x, y, z, s[0], s[1], s[2], s[3], s[4], s[5], s[9], s[10]);
          var b = cap(x, y, z, s[3], s[4], s[5], s[6], s[7], s[8], s[10], s[11]);
          var t = smin(a, b, 0.012);
          dt = smooth ? smin(dt, t - 0.004, 0.05) : (t < dt ? t : dt);
        }
        d = smin(d, dt, smooth ? 0.06 : 0.03);
        d = Math.max(d, -y);
        d = smax(d, y - 0.57, 0.012);
        return d * sc;
      }
      var bz = TOES.map(function (t) { return t.bz * ws; });
      // least-squares quadratic through the toe tips: a smooth "toe line" for this foot type
      var S = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
      for (var ti = 0; ti < 5; ti++) {
        var zz = bz[ti], row = [1, zz, zz * zz];
        for (var r_ = 0; r_ < 3; r_++) { for (var c_ = 0; c_ < 3; c_++) S[r_][c_] += row[r_] * row[c_]; S[r_][3] += row[r_] * tips[ti]; }
      }
      for (var p_ = 0; p_ < 3; p_++) {
        for (var q_ = p_ + 1; q_ < 3; q_++) {
          var fct = S[q_][p_] / S[p_][p_];
          for (var c2 = p_; c2 < 4; c2++) S[q_][c2] -= fct * S[p_][c2];
        }
      }
      var co2 = [0, 0, 0];
      for (p_ = 2; p_ >= 0; p_--) {
        var acc = S[p_][3];
        for (q_ = p_ + 1; q_ < 3; q_++) acc -= S[p_][q_] * co2[q_];
        co2[p_] = acc / S[p_][p_];
      }
      function tipLine(z) {
        var zc = Math.max(bz[0] - 0.02, Math.min(bz[4] + 0.02, z));
        return co2[0] + co2[1] * zc + co2[2] * zc * zc;
      }
      function front(z) { return tipLine(z) - 0.185; }
      function collar(x) {
        var c = 0.15 + (0.108 - 0.15) * sstep(0.02, 0.28, x);
        return c + 0.6 * sstep(0.3, 0.45, x);
      }
      function upper(x, y, z) {
        var c = Math.max(y - collar(x), x - front(z), -y);
        if (c > 0.03) return c;
        var dF = last(x, y, z);
        var d = Math.max(dF - 0.022, 0.004 - dF);
        d = smax(d, y - collar(x), 0.01);
        d = smax(d, x - front(z), 0.01);
        d = Math.max(d, -y);
        return d;
      }
      var SG = null, sg0x = -0.08, sg0z = -0.32, sgr = 0.006, sgnx = 0, sgnz = 0;
      function prepSole() {
        sgnx = Math.ceil((1.09 - sg0x) / sgr) + 2; sgnz = Math.ceil((0.32 - sg0z) / sgr) + 2;
        SG = new Float32Array(sgnx * sgnz);
        for (var k = 0; k < sgnz; k++) for (var i = 0; i < sgnx; i++) SG[i + sgnx * k] = last(sg0x + i * sgr, 0.022, sg0z + k * sgr);
        var T = new Float32Array(SG.length);
        for (var pass = 0; pass < 1; pass++) {
          for (k = 0; k < sgnz; k++) for (i = 0; i < sgnx; i++) {
            var acc = 0, n = 0;
            for (var o = -2; o <= 2; o++) { var ii = i + o; if (ii >= 0 && ii < sgnx) { acc += SG[ii + sgnx * k]; n++; } }
            T[i + sgnx * k] = acc / n;
          }
          for (k = 0; k < sgnz; k++) for (i = 0; i < sgnx; i++) {
            var acc2 = 0, n2 = 0;
            for (var o2 = -2; o2 <= 2; o2++) { var kk = k + o2; if (kk >= 0 && kk < sgnz) { acc2 += T[i + sgnx * kk]; n2++; } }
            SG[i + sgnx * k] = acc2 / n2;
          }
        }
      }
      function f2(x, z) {
        if (!SG) prepSole();
        var u = (x - sg0x) / sgr, w = (z - sg0z) / sgr;
        var i = Math.floor(u), k = Math.floor(w);
        if (i < 0) i = 0; if (k < 0) k = 0; if (i > sgnx - 2) i = sgnx - 2; if (k > sgnz - 2) k = sgnz - 2;
        var fu = u - i, fw = w - k, b = i + sgnx * k;
        var a0 = SG[b] + (SG[b + 1] - SG[b]) * fu, a1 = SG[b + sgnx] + (SG[b + sgnx + 1] - SG[b + sgnx]) * fu;
        return a0 + (a1 - a0) * fw;
      }
      function sole(x, y, z) {
        var r = 0.007;
        var m = 0.026 + 0.014 * sstep(0.7, 0.9, x);
        var d2 = smax(f2(x, z) - m, x - tipLine(z) - 0.014, 0.045) + r;
        var dy = Math.abs(y + 0.013) - 0.019 + r;
        var mx = Math.max(d2, 0), my = Math.max(dy, 0);
        return Math.min(Math.max(d2, dy), 0) + Math.sqrt(mx * mx + my * my) - r;
      }
      return { foot: f, last: last, upper: upper, sole: sole, front: front, tipLine: tipLine, ws: ws };
    }

    function surfaceNets(sdf, bmin, bmax, res) {
      var nx = Math.ceil((bmax[0] - bmin[0]) / res) + 1;
      var ny = Math.ceil((bmax[1] - bmin[1]) / res) + 1;
      var nz = Math.ceil((bmax[2] - bmin[2]) / res) + 1;
      var F = new Float32Array(nx * ny * nz);
      var i, j, k, n = 0;
      for (k = 0; k < nz; k++) {
        var z = bmin[2] + k * res;
        for (j = 0; j < ny; j++) {
          var y = bmin[1] + j * res;
          for (i = 0; i < nx; i++) F[n++] = sdf(bmin[0] + i * res, y, z);
        }
      }
      var cx = nx - 1, cy = ny - 1, cz = nz - 1;
      var cell = new Int32Array(cx * cy * cz).fill(-1);
      var pos = [];
      var co = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
      var ed = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
      var v = new Float32Array(8);
      var sxy = nx * ny;
      for (k = 0; k < cz; k++) for (j = 0; j < cy; j++) for (i = 0; i < cx; i++) {
        var base = i + nx * j + sxy * k;
        var neg = 0;
        for (var c = 0; c < 8; c++) {
          var o = co[c];
          v[c] = F[base + o[0] + nx * o[1] + sxy * o[2]];
          if (v[c] < 0) neg++;
        }
        if (neg === 0 || neg === 8) continue;
        var ax = 0, ay = 0, az = 0, cnt = 0;
        for (var e = 0; e < 12; e++) {
          var a = ed[e][0], b = ed[e][1];
          if ((v[a] < 0) !== (v[b] < 0)) {
            var t = v[a] / (v[a] - v[b]);
            var oa = co[a], ob = co[b];
            ax += oa[0] + (ob[0] - oa[0]) * t;
            ay += oa[1] + (ob[1] - oa[1]) * t;
            az += oa[2] + (ob[2] - oa[2]) * t;
            cnt++;
          }
        }
        cell[i + cx * j + cx * cy * k] = pos.length / 3;
        pos.push(bmin[0] + (i + ax / cnt) * res, bmin[1] + (j + ay / cnt) * res, bmin[2] + (k + az / cnt) * res);
      }
      var idx = [];
      function C(ii, jj, kk) { return cell[ii + cx * jj + cx * cy * kk]; }
      function quad(a, b, c, d, flip) {
        if (a < 0 || b < 0 || c < 0 || d < 0) return;
        if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
      }
      for (k = 0; k < nz; k++) for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) {
        var p = i + nx * j + sxy * k;
        var v0 = F[p];
        var in0 = v0 < 0;
        // x edge: u=y, v=z
        if (i < cx && j > 0 && k > 0 && j < cy && k < cz) {
          if (in0 !== (F[p + 1] < 0)) quad(C(i, j - 1, k - 1), C(i, j, k - 1), C(i, j, k), C(i, j - 1, k), !in0);
        }
        // y edge: u=z, v=x
        if (j < cy && k > 0 && i > 0 && k < cz && i < cx) {
          if (in0 !== (F[p + nx] < 0)) quad(C(i - 1, j, k - 1), C(i - 1, j, k), C(i, j, k), C(i, j, k - 1), !in0);
        }
        // z edge: u=x, v=y
        if (k < cz && i > 0 && j > 0 && i < cx && j < cy) {
          if (in0 !== (F[p + sxy] < 0)) quad(C(i - 1, j - 1, k), C(i, j - 1, k), C(i, j, k), C(i - 1, j, k), !in0);
        }
      }
      var P = new Float32Array(pos);
      var N = new Float32Array(P.length);
      var h = res * 0.5;
      for (var q = 0; q < P.length; q += 3) {
        var X = P[q], Y = P[q + 1], Z = P[q + 2];
        var gx = sdf(X + h, Y, Z) - sdf(X - h, Y, Z);
        var gy = sdf(X, Y + h, Z) - sdf(X, Y - h, Z);
        var gz = sdf(X, Y, Z + h) - sdf(X, Y, Z - h);
        var L = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
        N[q] = gx / L; N[q + 1] = gy / L; N[q + 2] = gz / L;
      }
      var I = P.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx);
      return { pos: P, nrm: N, idx: I };
    }

    function piping(m) {
      var f = m.last, ws = m.ws;
      var zL = -0.098 * ws, zR = 0.088 * ws;
      var minF = 9;
      for (var s = 0; s <= 20; s++) minF = Math.min(minF, m.front(zL + (zR - zL) * s / 20));
      var xF = minF - 0.03, x1 = xF - 0.1, x0 = 0.5;
      var zc = (zL + zR) / 2, hw = (zR - zL) / 2;
      var pts2 = [];
      var n = 10, k;
      for (k = 0; k <= n; k++) pts2.push([x0 + (x1 - x0) * k / n, zL]);
      for (k = 1; k < 24; k++) {
        var ph = -Math.PI / 2 + Math.PI * k / 24;
        var c = Math.cos(ph);
        pts2.push([x1 + (xF - x1) * Math.pow(c, 0.8), zc + hw * Math.sin(ph)]);
      }
      for (k = 0; k <= n; k++) pts2.push([x1 + (x0 - x1) * k / n, zR]);
      var out = [];
      pts2.forEach(function (p) {
        var x = p[0], z = p[1];
        var g = function (y) { return f(x, y, z) - 0.022; };
        var y = 0.45, prev = g(y);
        while (y > 0 && prev > 0) { y -= 0.004; prev = g(y); }
        var lo = y, hi = y + 0.004;
        for (var it = 0; it < 14; it++) { var mid = (lo + hi) / 2; if (g(mid) > 0) hi = mid; else lo = mid; }
        out.push(x, (lo + hi) / 2 + 0.001, z);
      });
      return out;
    }

    function build(type, gender, q) {
      q = q || 1;
      var m = makeFoot(type, gender);
      var W = 0.26 * m.ws;
      return {
        foot: surfaceNets(m.foot, [-0.03, -0.012, -W], [1.035, 0.59, W], 0.0095 * q),
        upper: surfaceNets(m.upper, [-0.04, -0.008, -W - 0.02], [0.9, 0.3, W + 0.02], 0.0058 * q),
        sole: surfaceNets(m.sole, [-0.07, -0.042, -W - 0.04], [1.07, 0.014, W + 0.04], 0.006 * q),
        piping: piping(m)
      };
    }
    return { build: build, TIPS: TIPS };
  }


  /* ---------- Geometry: built in a worker, one model at a time ----------
     want(sel, gender) sets the order: the chosen foot, its neighbours (on
     screen as sketches), the third shape, then the other gender. The worker is
     made from this file's own functions (no extra request); without one, only
     the models on screen are built, on the main thread. */
  var TYPES = ['egyptien', 'grec', 'carre'];
  function keyOf(t, g) { return t + '|' + g; }
  function wantedKeys(sel, gender) {
    var other = gender === 'femme' ? 'homme' : 'femme';
    var keys = [keyOf(TYPES[sel], gender)];
    if (sel > 0) keys.push(keyOf(TYPES[sel - 1], gender));
    if (sel < 2) keys.push(keyOf(TYPES[sel + 1], gender));
    var now = keys.length;
    TYPES.forEach(function (t) { if (keys.indexOf(keyOf(t, gender)) < 0) keys.push(keyOf(t, gender)); });
    TYPES.forEach(function (t) { keys.push(keyOf(t, other)); });
    return { keys: keys, now: now };
  }

  function workerMain(factory) {
    var G = factory();
    self.onmessage = function (e) {
      var d = e.data;
      var r = G.build(d.type, d.gender, d.q);
      var pip = new Float32Array(r.piping);
      self.postMessage({ key: d.key, data: { foot: r.foot, upper: r.upper, sole: r.sole, piping: pip } }, [
        r.foot.pos.buffer, r.foot.nrm.buffer, r.foot.idx.buffer,
        r.upper.pos.buffer, r.upper.nrm.buffer, r.upper.idx.buffer,
        r.sole.pos.buffer, r.sole.nrm.buffer, r.sole.idx.buffer,
        pip.buffer
      ]);
    };
  }

  function createGeoSource(quality, onFail) {
    var cache = {}, pending = null, order = { keys: [], now: 0 }, listeners = [];
    var worker = null, local = null;

    function done(k, data) {
      pending = null;
      cache[k] = data;
      listeners.forEach(function (cb) { cb(k); });
      pump();
    }
    function pump() {
      if (pending) return;
      for (var i = 0; i < order.keys.length; i++) {
        var k = order.keys[i];
        if (cache[k]) continue;
        if (!worker && i >= order.now) return; // main thread: only what is on screen
        var p = k.split('|');
        pending = k;
        if (worker) {
          worker.postMessage({ key: k, type: p[0], gender: p[1], q: quality });
          return;
        }
        if (!local) local = footGeoFactory();
        setTimeout(function () {
          try { done(k, local.build(p[0], p[1], quality)); } catch (e) { pending = null; if (onFail) onFail(); }
        }, 30);
        return;
      }
    }

    try {
      var code = '(' + workerMain.toString() + ')(' + footGeoFactory.toString() + ');';
      worker = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
      worker.onmessage = function (e) { done(e.data.key, e.data.data); };
      worker.onerror = function (e) {
        // the worker could not start: build on the main thread instead
        if (e && e.preventDefault) e.preventDefault();
        worker = null;
        pending = null;
        pump();
      };
    } catch (err) {
      worker = null;
    }

    return {
      get: function (k) { return cache[k]; },
      want: function (sel, gender) { order = wantedKeys(sel, gender); pump(); },
      onBuilt: function (cb) { listeners.push(cb); }
    };
  }

  /* ---------- three.js carousel ----------
     The feet sit side by side along x; dragging turns each one around its own
     vertical axis, the camera only tilts and never goes below the ground. */
  function createFootViewer(canvas, THREE, geo, opts) {
    opts = opts || {};
    function animated() { return opts.animate !== false && !reduce.matches; }

    if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!opts.preserve });
    var ratio = opts.pixelRatio || Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(ratio);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false; // redrawn only when a foot moved (see tick)
    renderer.setClearColor(0x000000, 0);

    var scene = new THREE.Scene();

    // studio environment for soft reflections
    var env = new THREE.Scene();
    env.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: 0x9a9a98, side: THREE.BackSide })));
    function panel(w, h, x, y, z, k) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      env.add(m);
    }
    panel(5, 5, 0, 4.9, 0, 2.2);
    panel(3, 4, 4.9, 1.5, 2, 1.4);
    panel(3, 4, -4.9, 1, -2, 0.8);
    panel(10, 10, 0, -4.9, 0, 0.35);
    function makeEnvironment() {
      var pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(env, 0.04).texture;
      pmrem.dispose();
    }
    makeEnvironment();

    scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d6d2, 0.35));
    var key = new THREE.DirectionalLight(0xfff6ec, 1.35);
    key.position.set(0.9, 3.2, 1.9);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    var sc = key.shadow.camera;
    sc.left = -1; sc.right = 1; sc.top = 1; sc.bottom = -1; sc.near = 0.5; sc.far = 8;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.01;
    scene.add(key);
    scene.add(key.target);
    var rim = new THREE.DirectionalLight(0xe9eef6, 0.5);
    rim.position.set(-2, 1.4, -1.8);
    scene.add(rim);

    // ground: soft cast shadow + one contact blob per foot
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), new THREE.ShadowMaterial({ opacity: 0.14 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    var bc = document.createElement('canvas');
    bc.width = bc.height = 256;
    var g2 = bc.getContext('2d');
    var grd = g2.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, 'rgba(40,34,28,0.55)');
    grd.addColorStop(0.55, 'rgba(40,34,28,0.18)');
    grd.addColorStop(1, 'rgba(40,34,28,0)');
    g2.fillStyle = grd;
    g2.fillRect(0, 0, 256, 256);
    var blobTex = new THREE.CanvasTexture(bc);
    blobTex.encoding = THREE.sRGBEncoding;

    // The chosen foot in colour; the others fade to a light grey "sketch".
    var COLS = { skin: new THREE.Color(0xd6bba3), leather: new THREE.Color(0x6a3820), pipe: new THREE.Color(0x52301c), sole: new THREE.Color(0x1e1712) };
    var GHOST = new THREE.Color(0xcdc8c1);
    var GHOST_A = opts.ghostOpacity || 0.42;
    // depth pre-pass: a translucent foot shows only its front surface
    var depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true, opacity: 0 });

    function geometry(m) {
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(m.nrm, 3));
      g.setIndex(new THREE.BufferAttribute(m.idx, 1));
      g.computeBoundingSphere();
      return g;
    }

    var slots = TYPES.map(function (t, i) {
      var outer = new THREE.Group();
      var yaw = new THREE.Group();
      outer.add(yaw);
      var model = new THREE.Group();
      model.position.set(-0.47, 0.032, 0);
      yaw.add(model);
      scene.add(outer);
      var blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
      blob.rotation.x = -Math.PI / 2;
      blob.position.set(0.02, 0.001, 0);
      blob.scale.set(1.2, 0.46, 1);
      yaw.add(blob);
      var mats = {
        skin: new THREE.MeshPhysicalMaterial({ roughness: 0.6, sheen: 0.4, sheenRoughness: 0.8, sheenColor: new THREE.Color(0xfff1e6), envMapIntensity: 0.7, transparent: true }),
        leather: new THREE.MeshPhysicalMaterial({ roughness: 0.44, clearcoat: 0.35, clearcoatRoughness: 0.45, envMapIntensity: 0.9, transparent: true }),
        pipe: new THREE.MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.5, transparent: true }),
        sole: new THREE.MeshStandardMaterial({ roughness: 0.6, envMapIntensity: 0.6, transparent: true })
      };
      return { type: t, i: i, outer: outer, yaw: yaw, model: model, blob: blob, mats: mats, meshes: [], key: null, appear: 0 };
    });

    var gender = opts.gender || 'femme';
    var sel = Math.max(0, TYPES.indexOf(opts.foot || 'grec')), pos = sel, posV = 0;
    var dirty = true, firstFrame = false, complete = false, fills = 0;

    function fill(slot) {
      var k = keyOf(slot.type, gender);
      if (slot.key === k) return;
      slot.meshes.forEach(function (m) { slot.model.remove(m); if (!m.userData.shared) m.geometry.dispose(); });
      slot.meshes = [];
      slot.key = null;
      var data = geo.get(k);
      if (!data) return;
      slot.key = k;
      function add(g, mat) {
        var d = new THREE.Mesh(g, depthMat);
        d.renderOrder = 1;
        d.userData.shared = true;
        slot.model.add(d);
        slot.meshes.push(d);
        var m = new THREE.Mesh(g, mat);
        m.renderOrder = 2;
        m.receiveShadow = true;
        slot.model.add(m);
        slot.meshes.push(m);
      }
      add(geometry(data.foot), slot.mats.skin);
      add(geometry(data.upper), slot.mats.leather);
      add(geometry(data.sole), slot.mats.sole);
      var pts = [];
      for (var i = 0; i < data.piping.length; i += 3) pts.push(new THREE.Vector3(data.piping[i], data.piping[i + 1], data.piping[i + 2]));
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 160, 0.0062, 10, false), slot.mats.pipe);
      slot.appear = firstFrame && animated() ? 0 : 1; // fade in, except in the very first frame
      fills++;
      dirty = true;
    }
    function refresh() {
      slots.forEach(fill);
      if (opts.onLoading) opts.onLoading(!geo.get(keyOf(TYPES[sel], gender)));
      dirty = true;
    }
    geo.onBuilt(refresh);

    function setLeather(hex) {
      COLS.leather.set(hex);
      COLS.pipe.copy(COLS.leather).multiplyScalar(0.78);
      dirty = true;
    }
    var scaleNow = 1, targetScale = 1, scaleSet = false;
    function setScale(s) {
      targetScale = s;
      if (!scaleSet || !animated()) scaleNow = s; // no shrink at load
      scaleSet = true;
      dirty = true;
    }
    function setGender(g) {
      if (g === gender) return;
      gender = g;
      refresh();
      geo.want(sel, gender);
    }
    function setFoot(t) {
      var i = TYPES.indexOf(t);
      if (i < 0 || i === sel) return;
      sel = i;
      if (!animated()) { pos = sel; posV = 0; }
      refresh();
      geo.want(sel, gender);
      lastInteract = performance.now();
      dirty = true;
    }

    var camera = new THREE.PerspectiveCamera(26, 1, 0.05, 50);
    var target = new THREE.Vector3(0, 0.2, 0);
    var MIN_EL = 0.07, MAX_EL = 1.38;
    var az = -0.62, el = 0.5, vAz = 0, vEl = 0, goal = null;
    var dragging = false, downT = 0, moved = 0, lastX = 0, lastY = 0, lastInteract = performance.now();
    var width = 1, height = 1, spacing = 1.2;
    var raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();

    function resize() {
      var r = canvas.getBoundingClientRect();
      width = Math.max(1, r.width);
      height = Math.max(1, r.height);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      dirty = true;
    }
    function frameDistance() {
      var vHalf = THREE.MathUtils.degToRad(camera.fov / 2);
      var hHalf = Math.atan(Math.tan(vHalf) * camera.aspect);
      var fr = opts.frame || 1.12, se = Math.sin(el), needV = (0.44 + 0.22 * se * se) * fr, needH = 0.62 * fr;
      var r = Math.max(needV / Math.tan(vHalf), needH / Math.tan(hHalf));
      // Neighbours peek in from the edges: centred on the edge when there is
      // room (wide screens, as in the export), closer in on narrow screens so
      // that a part of them still shows beside the chosen foot.
      var halfW = r * Math.tan(hHalf), half = 0.42 * scaleNow;
      var shown = Math.max(0.14, Math.min(half, halfW - 0.5 * scaleNow));
      spacing = halfW + half - shown;
      return r;
    }
    function wrap(a) {
      while (a > Math.PI) a -= 2 * Math.PI;
      while (a < -Math.PI) a += 2 * Math.PI;
      return a;
    }
    function touched() { lastInteract = performance.now(); }

    function onDown(e) {
      dragging = true;
      goal = null;
      lastX = e.clientX;
      lastY = e.clientY;
      downT = performance.now();
      moved = 0;
      vAz = vEl = 0;
      canvas.style.cursor = 'grabbing';
      touched();
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* capture not supported */ }
    }
    function onMove(e) {
      if (!dragging) return;
      var dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      var k = 5.2 / Math.max(width, 400);
      vAz = dx * k;
      vEl = dy * k;
      az += vAz;
      el = Math.min(MAX_EL, Math.max(MIN_EL, el + vEl));
      touched();
      dirty = true;
    }
    function onUp(e) {
      if (!dragging) return;
      dragging = false;
      canvas.style.cursor = '';
      if (!animated()) vAz = vEl = 0; // no inertia
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* capture not supported */ }
      // a tap on a sketch picks that foot
      if (moved < 6 && performance.now() - downT < 500 && opts.onPick) {
        var r = canvas.getBoundingClientRect();
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
        var objs = [];
        slots.forEach(function (s) {
          if (s.i !== sel && s.outer.visible) s.meshes.forEach(function (m) { if (m.material !== depthMat) objs.push(m); });
        });
        var hit = raycaster.intersectObjects(objs, false)[0];
        if (hit) {
          var picked = slots.filter(function (s) { return s.meshes.indexOf(hit.object) >= 0; })[0];
          if (picked) opts.onPick(picked.type);
        }
      }
    }
    function nudge(dAz, dEl) {
      goal = null;
      vAz = vEl = 0;
      az += dAz;
      el = Math.min(MAX_EL, Math.max(MIN_EL, el + dEl));
      touched();
      dirty = true;
    }
    var VIEWS = { trois: { az: -0.62, el: 0.5 }, profil: { az: Math.PI / 2, el: 0.1 }, dessus: { az: Math.PI, el: 1.36 } };
    function view(name) {
      var v = VIEWS[name];
      if (!v) return;
      goal = { az: v.az, el: v.el };
      vAz = vEl = 0;
      touched();
      dirty = true;
    }
    // Keys on the canvas: ← → previous / next foot, Shift + ← → turn, ↑ ↓ tilt, Home = 3/4.
    function onKey(e) {
      var s = 0.14;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        var d = e.key === 'ArrowLeft' ? -1 : 1;
        if (e.shiftKey) nudge(d * s, 0);
        else if (opts.onStep) opts.onStep(d);
      } else if (e.key === 'ArrowUp') nudge(0, s);
      else if (e.key === 'ArrowDown') nudge(0, -s);
      else if (e.key === 'Home') view('trois');
      else return;
      e.preventDefault();
    }
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);
    canvas.addEventListener('keydown', onKey);
    canvas.addEventListener('webglcontextlost', function () { if (opts.onContextLost) opts.onContextLost(); });
    canvas.addEventListener('webglcontextrestored', function () {
      makeEnvironment(); // the environment map was a GPU render target: draw it again
      lastShadow = '';
      dirty = true;
      firstFrame = false;
    });

    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
    else window.addEventListener('resize', resize);
    resize();

    // Slow frames (under ~28 fps over 45 frames in a row): draw fewer pixels.
    var streak = 0, streakT0 = 0, lastDraw = 0;
    function adapt(t) {
      if (opts.adaptive === false || ratio <= 1) return;
      if (t - lastDraw > 250) streak = 0; // a pause (hidden tab, idle), not a slow frame
      lastDraw = t;
      if (streak === 0) streakT0 = t;
      if (++streak < 45) return;
      var avg = (t - streakT0) / (streak - 1);
      streak = 0;
      if (avg > 36) {
        ratio = Math.max(1, ratio - 0.25);
        renderer.setPixelRatio(ratio);
        resize();
      }
    }

    function sstep(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
    function paint(slot, a, vis) {
      var op = (GHOST_A + (1 - GHOST_A) * a * a) * vis;
      for (var k in slot.mats) {
        var m = slot.mats[k];
        m.color.copy(COLS[k]).lerp(GHOST, Math.min(1, (1 - a) * 1.1));
        m.opacity = op;
        m.envMapIntensity = (k === 'sole' ? 0.6 : 0.8) * (0.35 + 0.65 * a);
      }
    }

    var prevT = performance.now(), lastShadow = '';
    function tick(t) {
      requestAnimationFrame(tick);
      var dt = Math.min(0.05, Math.max(0, (t - prevT) / 1000));
      prevT = t;
      var anim = animated();
      if (!dragging) {
        if (goal) {
          if (anim) {
            var da = wrap(goal.az - az), de = goal.el - el;
            az += da * Math.min(1, dt * 6);
            el += de * Math.min(1, dt * 6);
            if (Math.abs(da) < 0.002 && Math.abs(de) < 0.002) { az = goal.az; el = goal.el; goal = null; }
          } else {
            az = goal.az;
            el = goal.el;
            goal = null;
          }
          dirty = true;
        } else if (Math.abs(vAz) > 1e-4 || Math.abs(vEl) > 1e-4) {
          az += vAz;
          el = Math.min(MAX_EL, Math.max(MIN_EL, el + vEl));
          var damp = Math.pow(0.0025, dt);
          vAz *= damp;
          vEl *= damp;
          dirty = true;
        } else if (anim && !opts.noAuto && firstFrame && t - lastInteract > 5000) {
          az -= dt * 0.12; // slow turn after 5 s without a touch
          dirty = true;
        }
      }
      // carousel position: critically damped spring toward the chosen foot
      if (Math.abs(sel - pos) > 1e-4 || Math.abs(posV) > 1e-4) {
        if (anim) {
          var w = 9, acc = w * w * (sel - pos) - 2 * w * posV;
          posV += acc * dt;
          pos += posV * dt;
          if (Math.abs(sel - pos) < 1e-4 && Math.abs(posV) < 1e-3) { pos = sel; posV = 0; }
        } else {
          pos = sel;
          posV = 0;
        }
        dirty = true;
      }
      if (Math.abs(targetScale - scaleNow) > 1e-4) {
        scaleNow += (targetScale - scaleNow) * Math.min(1, dt * 8);
        dirty = true;
      }
      slots.forEach(function (s) {
        if (s.key && s.appear < 1) {
          s.appear = anim ? Math.min(1, s.appear + dt * 2.5) : 1;
          dirty = true;
        }
      });
      if (!dirty) return;
      dirty = false;

      var r = frameDistance();
      slots.forEach(function (s) {
        var d = Math.abs(s.i - pos);
        var alpha = d <= 1 ? 1 - sstep(d) : 0;
        var vis = (d <= 1 ? 1 : 1 - sstep(d - 1)) * s.appear;
        if (opts.ghosts === false && s.i !== sel) vis = 0;
        var sz = scaleNow * (1 - 0.16 * sstep(Math.min(d, 1)));
        s.outer.position.set((s.i - pos) * spacing, 0, -0.25 * sstep(Math.min(d, 1)));
        s.outer.scale.setScalar(sz);
        s.yaw.rotation.y = az - Math.PI / 2;
        s.outer.visible = vis > 0.01 && s.meshes.length > 0;
        paint(s, alpha, vis);
        var cast = alpha > 0.5;
        s.meshes.forEach(function (m) { if (m.material !== depthMat) m.castShadow = cast; });
        s.blob.material.opacity = 0.75 * alpha * alpha * s.appear;
        s.blob.visible = alpha > 0.01;
      });
      // only the chosen foot casts a shadow: redraw the map when it moved
      var shadow = [az.toFixed(4), pos.toFixed(3), scaleNow.toFixed(4), fills].join();
      if (shadow !== lastShadow) {
        renderer.shadowMap.needsUpdate = true;
        lastShadow = shadow;
      }
      camera.position.set(target.x, target.y + r * Math.sin(el), target.z + r * Math.cos(el));
      camera.lookAt(target);
      renderer.render(scene, camera);

      if (!firstFrame && slots[sel].key) {
        firstFrame = true;
        lastInteract = performance.now(); // the 3/4 view stays 5 s before the slow turn
        if (opts.onFirstFrame) opts.onFirstFrame();
      }
      if (!complete && firstFrame && slots.every(function (s) { return Math.abs(s.i - sel) > 1 || (s.key && s.appear >= 1); })) {
        complete = true;
        if (opts.onComplete) opts.onComplete();
      }
      adapt(t);
    }
    requestAnimationFrame(tick);

    // Compile the shaders now, while the first model is still being built:
    // one triangle per material stands in for the meshes.
    var tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
    tri.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
    var stand = [];
    slots.forEach(function (s) {
      [s.mats.skin, s.mats.leather, s.mats.sole, s.mats.pipe, depthMat].forEach(function (mat) {
        var m = new THREE.Mesh(tri, mat);
        m.castShadow = m.receiveShadow = true;
        s.model.add(m);
        stand.push(m);
      });
    });
    try { renderer.compile(scene, camera); } catch (e) { /* compiled at the first frame instead */ }
    stand.forEach(function (m) { m.parent.remove(m); });
    tri.dispose();

    refresh();
    geo.want(sel, gender);
    return { setFoot: setFoot, setGender: setGender, setLeather: setLeather, setScale: setScale, view: view };
  }

  /* ---------- Page controls ---------- */
  var FEET = { egyptien: 'égyptien', grec: 'grec', carre: 'carré' };
  var TITLES = { egyptien: 'Égyptien', grec: 'Grec', carre: 'Carré' };
  function footLenMm(size) { return size * 6.667 - 12; }
  function sizeRange(g) { return g === 'homme' ? [39, 47] : [35, 42]; }

  function initApp(app) {
    function $(sel) { return app.querySelector(sel); }
    function $$(sel) { return Array.prototype.slice.call(app.querySelectorAll(sel)); }
    var canvas = $('[data-mo-canvas]');
    var status = $('[data-mo-status]');
    var genderBtn = $('[data-mo-gender]');
    var input = $('[data-mo-size]');
    var nameEl = $('[data-mo-name]');
    var prevBtn = $('[data-mo-nav="-1"]');
    var nextBtn = $('[data-mo-nav="1"]');
    var drawer = $('[data-mo-drawer]');
    var handle = $('[data-mo-handle]');
    var state = { gender: 'femme', foot: 'grec', size: 38 };
    var viewer = null, busy = true, failed = false, note = '', noteTimer = 0;

    function showStatus() {
      status.textContent = failed ? 'La vue 3D n’a pas pu démarrer dans ce navigateur.' : note || (busy ? 'Ajustement de la forme…' : '');
      status.classList.toggle('is-note', !!note || failed);
    }
    function fail() {
      if (failed) return;
      failed = true;
      app.classList.remove('is-live');
      app.classList.add('is-failed');
      document.documentElement.setAttribute('data-mo3d', 'failed');
      showStatus();
    }

    // Start the models now: three.js is still downloading.
    var geo = createGeoSource(window.innerWidth < 700 ? 1.25 : 1, fail);
    geo.want(TYPES.indexOf(state.foot), state.gender);

    function navButton(btn, type) {
      btn.hidden = !type;
      if (!type) return;
      btn.setAttribute('aria-label', 'Voir le pied ' + FEET[type]);
      btn.querySelector('[data-mo-nav-label]').textContent = TITLES[type];
    }
    function sync() {
      var r = sizeRange(state.gender), i = TYPES.indexOf(state.foot);
      genderBtn.textContent = state.gender === 'homme' ? 'un homme' : 'une femme';
      navButton(prevBtn, TYPES[i - 1]);
      navButton(nextBtn, TYPES[i + 1]);
      if (nameEl.textContent !== TITLES[state.foot]) nameEl.textContent = TITLES[state.foot];
      $$('[data-mo-dot]').forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-mo-dot') === state.foot ? 'true' : 'false');
      });
      input.min = r[0];
      input.max = r[1];
      if (document.activeElement !== input) input.value = state.size;
      var around = [TYPES[i - 1], TYPES[i + 1]].filter(Boolean).map(function (t) { return FEET[t]; }).join(' et ');
      canvas.setAttribute('aria-label', 'Vue 3D du mocassin ouvert sur un pied ' + FEET[state.foot] + ', pointure ' + state.size +
        ', avec en transparence le pied ' + around + '. Faites glisser pour le faire pivoter ; au clavier, flèches gauche et droite pour changer de pied.');
      if (viewer) {
        viewer.setGender(state.gender);
        viewer.setFoot(state.foot);
        viewer.setScale(footLenMm(state.size) / footLenMm(40));
      }
    }
    function pick(type) {
      if (TYPES.indexOf(type) < 0 || type === state.foot) return;
      var focused = document.activeElement;
      state.foot = type;
      sync();
      // a navigation button that just disappeared (first or last foot) hands focus to the other one
      if ((focused === prevBtn || focused === nextBtn) && focused.hidden) (focused === prevBtn ? nextBtn : prevBtn).focus();
    }
    function step(d) { pick(TYPES[TYPES.indexOf(state.foot) + d]); }
    function setSize(n) {
      var r = sizeRange(state.gender);
      state.size = Math.max(r[0], Math.min(r[1], n));
      input.value = state.size;
      sync();
    }

    genderBtn.addEventListener('click', function () {
      var g = state.gender === 'femme' ? 'homme' : 'femme', r = sizeRange(g);
      state.gender = g;
      if (state.size < r[0] || state.size > r[1]) state.size = g === 'homme' ? 42 : 38;
      input.value = state.size;
      sync();
    });
    prevBtn.addEventListener('click', function () { step(-1); });
    nextBtn.addEventListener('click', function () { step(1); });
    $$('[data-mo-dot]').forEach(function (b) {
      b.addEventListener('click', function () { pick(b.getAttribute('data-mo-dot')); });
    });
    $$('[data-mo-step]').forEach(function (b) {
      b.addEventListener('click', function () { setSize(state.size + Number(b.getAttribute('data-mo-step'))); });
    });
    input.addEventListener('input', function () {
      var n = parseInt(input.value, 10), r = sizeRange(state.gender);
      if (!isNaN(n) && n >= r[0] && n <= r[1]) { state.size = n; sync(); }
    });
    input.addEventListener('blur', function () { input.value = state.size; });
    $$('[data-mo-view]').forEach(function (b) {
      b.addEventListener('click', function () { if (viewer) viewer.view(b.getAttribute('data-mo-view')); });
    });
    $('[data-mo-order]').addEventListener('click', function () {
      note = 'Page de démonstration : la précommande n’est pas ouverte. Votre choix : pied ' + FEET[state.foot] + ', pointure ' + state.size + '.';
      showStatus();
      clearTimeout(noteTimer);
      noteTimer = setTimeout(function () { note = ''; showStatus(); }, 7000);
    });

    function setDrawer(open) {
      drawer.classList.toggle('is-open', open);
      handle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    handle.addEventListener('click', function () { setDrawer(!drawer.classList.contains('is-open')); });
    app.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) { setDrawer(false); handle.focus(); }
    });

    sync();
    showStatus();

    loadScript(BASE + 'three.r149.min.js' + QUERY).then(function () {
      try {
        viewer = createFootViewer(canvas, window.THREE, geo, {
          foot: state.foot,
          gender: state.gender,
          onLoading: function (b) { busy = b; showStatus(); },
          onPick: pick,
          onStep: step,
          onFirstFrame: function () {
            app.classList.add('is-live');
            document.documentElement.setAttribute('data-mo3d', 'ready');
          },
          onComplete: function () { document.documentElement.setAttribute('data-mo3d-sketches', 'ready'); },
          onContextLost: function () { app.classList.remove('is-live'); }
        });
      } catch (e) {
        fail(); // no WebGL: the poster stays
        return;
      }
      viewer.setLeather('#6A3820');
      sync();
    }, fail);
  }

  window.MocassinOuvert = { createGeoSource: createGeoSource, createFootViewer: createFootViewer, footLenMm: footLenMm };
  // Loaded async: start as soon as the page is parsed, without waiting for the fonts.
  function start() {
    var app = document.querySelector('[data-mo-app]');
    if (app) initApp(app);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
