/* Mocassin ouvert — 3D foot carousel (procedural SDF geometry + three.js r149) */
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
var FOOTGEO = footGeoFactory();

// three.js carousel viewer around FOOTGEO.
// Three feet (égyptien, grec, carré) sit side by side; the selected one is full colour in the centre,
// its neighbours are translucent "sketch" ghosts peeking in from the edges. Dragging turns every foot
// around its own vertical axis; the camera only tilts, and never goes below the ground.
function createFootViewer(canvas, THREE, GEO, opts) {
  opts = opts || {};
  if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;
  var TYPES = ['egyptien', 'grec', 'carre'];
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!opts.preserve });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  var scene = new THREE.Scene();
  var pmrem = new THREE.PMREMGenerator(renderer);
  var env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: 0x9a9a98, side: THREE.BackSide })));
  function panel(w, h, x, y, z, k) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  }
  panel(5, 5, 0, 4.9, 0, 2.2);
  panel(3, 4, 4.9, 1.5, 2, 1.4);
  panel(3, 4, -4.9, 1, -2, 0.8);
  panel(10, 10, 0, -4.9, 0, 0.35);
  scene.environment = pmrem.fromScene(env, 0.04).texture;

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d6d2, 0.35));
  var key = new THREE.DirectionalLight(0xfff6ec, 1.35);
  key.position.set(0.9, 3.2, 1.9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  var sc = key.shadow.camera; sc.left = -1; sc.right = 1; sc.top = 1; sc.bottom = -1; sc.near = 0.5; sc.far = 8;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01;
  scene.add(key); scene.add(key.target);
  var rim = new THREE.DirectionalLight(0xe9eef6, 0.5);
  rim.position.set(-2, 1.4, -1.8);
  scene.add(rim);

  var ground = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), new THREE.ShadowMaterial({ opacity: 0.14 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  scene.add(ground);
  var bc = document.createElement('canvas'); bc.width = bc.height = 256;
  var g2 = bc.getContext('2d');
  var grd = g2.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(40,34,28,0.55)'); grd.addColorStop(0.55, 'rgba(40,34,28,0.18)'); grd.addColorStop(1, 'rgba(40,34,28,0)');
  g2.fillStyle = grd; g2.fillRect(0, 0, 256, 256);
  var blobTex = new THREE.CanvasTexture(bc); blobTex.encoding = THREE.sRGBEncoding;

  var BASE = { skin: new THREE.Color(0xd6bba3), leather: new THREE.Color(0x6a3820), pipe: new THREE.Color(0x52301c), sole: new THREE.Color(0x1e1712) };
  var GHOST = new THREE.Color(0xcdc8c1);
  var GHOST_A = opts.ghostOpacity || 0.42;
  var depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true, opacity: 0 });

  function geo(m) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(m.nrm, 3));
    g.setIndex(new THREE.BufferAttribute(m.idx, 1));
    g.computeBoundingSphere();
    return g;
  }

  // one slot per foot type
  var slots = TYPES.map(function (t, i) {
    var outer = new THREE.Group();
    var yaw = new THREE.Group(); outer.add(yaw);
    var model = new THREE.Group(); model.position.set(-0.47, 0.032, 0); yaw.add(model);
    scene.add(outer);
    var blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.set(0.02, 0.001, 0); blob.scale.set(1.2, 0.46, 1);
    yaw.add(blob);
    var mats = {
      skin: new THREE.MeshPhysicalMaterial({ roughness: 0.6, sheen: 0.4, sheenRoughness: 0.8, sheenColor: new THREE.Color(0xfff1e6), envMapIntensity: 0.7, transparent: true }),
      leather: new THREE.MeshPhysicalMaterial({ roughness: 0.44, clearcoat: 0.35, clearcoatRoughness: 0.45, envMapIntensity: 0.9, transparent: true }),
      pipe: new THREE.MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.5, transparent: true }),
      sole: new THREE.MeshStandardMaterial({ roughness: 0.6, envMapIntensity: 0.6, transparent: true })
    };
    return { type: t, i: i, outer: outer, yaw: yaw, model: model, blob: blob, mats: mats, meshes: [], key: null, alpha: -1 };
  });

  var cache = {}, pending = {};
  var gender = 'femme', sel = 1, pos = 1, posV = 0;
  var worker = null;
  try {
    if (typeof Worker !== 'undefined' && typeof footGeoFactory === 'function') {
      var src = 'var G=(' + footGeoFactory.toString() + ')();onmessage=function(e){var d=e.data;var r=G.build(d.type,d.gender,d.q);' +
        'var pip=new Float32Array(r.piping);postMessage({key:d.key,data:{foot:r.foot,upper:r.upper,sole:r.sole,piping:pip}},' +
        '[r.foot.pos.buffer,r.foot.nrm.buffer,r.foot.idx.buffer,r.upper.pos.buffer,r.upper.nrm.buffer,r.upper.idx.buffer,r.sole.pos.buffer,r.sole.nrm.buffer,r.sole.idx.buffer,pip.buffer]);};';
      worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      worker.onmessage = function (e) { delete pending[e.data.key]; cache[e.data.key] = e.data.data; refresh(); pump(); };
      worker.onerror = function () { worker = null; pending = {}; pump(); };
    }
  } catch (err) { worker = null; }

  function keyOf(t, g) { return t + '|' + g; }
  function wantedKeys() {
    var c = TYPES[sel], ks = [keyOf(c, gender)];
    if (sel > 0) ks.push(keyOf(TYPES[sel - 1], gender));
    if (sel < 2) ks.push(keyOf(TYPES[sel + 1], gender));
    TYPES.forEach(function (t) { ks.push(keyOf(t, gender)); });
    TYPES.forEach(function (t) { ks.push(keyOf(t, gender === 'femme' ? 'homme' : 'femme')); });
    return ks;
  }
  var localBusy = false;
  function pump() {
    var ks = wantedKeys();
    for (var i = 0; i < ks.length; i++) {
      var k = ks[i];
      if (cache[k] || pending[k]) { if (pending[k] && worker) return; continue; }
      var p = k.split('|');
      if (worker) {
        pending[k] = true;
        worker.postMessage({ key: k, type: p[0], gender: p[1], q: opts.quality || 1 });
        return;
      }
      if (i > 2 || localBusy) return; // without a worker, only build what is on screen
      localBusy = true;
      setTimeout(function () {
        cache[k] = GEO.build(p[0], p[1], opts.quality || 1);
        localBusy = false; refresh(); pump();
      }, 40);
      return;
    }
  }
  function fill(slot) {
    var k = keyOf(slot.type, gender);
    if (slot.key === k) return;
    var data = cache[k];
    slot.meshes.forEach(function (m) { slot.model.remove(m); if (!m.userData.shared) m.geometry.dispose(); });
    slot.meshes = [];
    slot.key = null;
    if (!data) return;
    slot.key = k;
    function add(g, mat) {
      var d = new THREE.Mesh(g, depthMat); d.renderOrder = 1; d.userData.shared = true; slot.model.add(d); slot.meshes.push(d);
      var m = new THREE.Mesh(g, mat); m.renderOrder = 2; m.receiveShadow = true; slot.model.add(m); slot.meshes.push(m);
    }
    add(geo(data.foot), slot.mats.skin);
    add(geo(data.upper), slot.mats.leather);
    add(geo(data.sole), slot.mats.sole);
    var pts = [];
    for (var i = 0; i < data.piping.length; i += 3) pts.push(new THREE.Vector3(data.piping[i], data.piping[i + 1], data.piping[i + 2]));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 160, 0.0062, 10, false), slot.mats.pipe);
    dirty = true;
  }
  function refresh() {
    slots.forEach(fill);
    if (opts.onLoading) opts.onLoading(!cache[keyOf(TYPES[sel], gender)]);
    dirty = true;
  }

  function setLeather(hex) {
    BASE.leather.set(hex);
    BASE.pipe.copy(BASE.leather).multiplyScalar(0.78);
    dirty = true;
  }
  var scaleNow = 1, targetScale = 1;
  function setScale(s) { targetScale = s; }
  function setGender(g) { if (g !== gender) { gender = g; refresh(); pump(); } }
  function setFoot(t) {
    var i = TYPES.indexOf(t); if (i < 0) return;
    sel = i; refresh(); pump(); lastInteract = performance.now(); dirty = true;
  }

  var camera = new THREE.PerspectiveCamera(26, 1, 0.05, 50);
  var target = new THREE.Vector3(0, 0.2, 0);
  var MIN_EL = 0.07, MAX_EL = 1.38;
  var az = -0.62, el = 0.5, vAz = 0, vEl = 0, goal = null;
  var dragging = false, downX = 0, downY = 0, downT = 0, moved = 0, lastX = 0, lastY = 0, lastInteract = performance.now(), dirty = true;
  var width = 1, height = 1, spacing = 1.2;
  var raycaster = new THREE.Raycaster(), ndc = new THREE.Vector2();

  function resize() {
    var r = canvas.getBoundingClientRect();
    width = Math.max(1, r.width); height = Math.max(1, r.height);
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
    // neighbours sit where the edge of the frame is, so they peek in from the sides
    var halfW = r * Math.tan(hHalf);
    spacing = Math.max(1.12, halfW * 0.98);
    return r;
  }
  function wrap(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

  function onDown(e) {
    dragging = true; goal = null; lastX = downX = e.clientX; lastY = downY = e.clientY; downT = performance.now(); moved = 0; vAz = vEl = 0;
    lastInteract = performance.now();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
  }
  function onMove(e) {
    if (!dragging) return;
    var dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    var k = 5.2 / Math.max(width, 400);
    vAz = dx * k; vEl = dy * k;
    az += vAz; el = Math.min(MAX_EL, Math.max(MIN_EL, el + vEl));
    lastInteract = performance.now(); dirty = true;
  }
  function onUp(e) {
    if (!dragging) return;
    dragging = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
    if (moved < 6 && performance.now() - downT < 500 && opts.onPick) {
      var r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      var objs = [];
      slots.forEach(function (s) { if (s.i !== sel && s.outer.visible) s.meshes.forEach(function (m) { if (m.material !== depthMat) objs.push(m); }); });
      var hit = raycaster.intersectObjects(objs, false)[0];
      if (hit) {
        var o = hit.object; while (o && !slots.some(function (s) { return s.outer === o; })) o = o.parent;
        var s2 = slots.filter(function (s) { return s.outer === o; })[0];
        if (s2) opts.onPick(s2.type);
      }
    }
  }
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  var ro = new ResizeObserver(resize); ro.observe(canvas);
  resize();

  function sstep(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  var tmpC = new THREE.Color();
  var COLS = null;
  function paint(slot, a, vis) {
    COLS = COLS || { skin: BASE.skin, leather: BASE.leather, pipe: BASE.pipe, sole: BASE.sole };
    var op = (GHOST_A + (1 - GHOST_A) * a * a) * vis;
    for (var k in slot.mats) {
      var m = slot.mats[k];
      m.color.copy(COLS[k]).lerp(GHOST, Math.min(1, (1 - a) * 1.1));
      m.opacity = op;
      m.envMapIntensity = (k === 'sole' ? 0.6 : 0.8) * (0.35 + 0.65 * a);
    }
  }

  var raf = 0, prevT = performance.now();
  function tick(t) {
    raf = requestAnimationFrame(tick);
    var dt = Math.min(0.05, (t - prevT) / 1000); prevT = t;
    if (!dragging) {
      if (goal) {
        var da = wrap(goal.az - az), de = goal.el - el;
        az += da * Math.min(1, dt * 6); el += de * Math.min(1, dt * 6);
        if (Math.abs(da) < 0.002 && Math.abs(de) < 0.002) { az = goal.az; el = goal.el; goal = null; }
        dirty = true;
      } else if (Math.abs(vAz) > 1e-4 || Math.abs(vEl) > 1e-4) {
        az += vAz; el = Math.min(MAX_EL, Math.max(MIN_EL, el + vEl));
        var damp = Math.pow(0.0025, dt); vAz *= damp; vEl *= damp; dirty = true;
      } else if (!opts.noAuto && t - lastInteract > 5000) {
        az -= dt * 0.12; dirty = true;
      }
    }
    // carousel position: critically damped spring toward the selected slot
    if (Math.abs(sel - pos) > 1e-4 || Math.abs(posV) > 1e-4) {
      var w = 9, acc = w * w * (sel - pos) - 2 * w * posV;
      posV += acc * dt; pos += posV * dt;
      if (Math.abs(sel - pos) < 1e-4 && Math.abs(posV) < 1e-3) { pos = sel; posV = 0; }
      dirty = true;
    }
    if (Math.abs(targetScale - scaleNow) > 1e-4) { scaleNow += (targetScale - scaleNow) * Math.min(1, dt * 8); dirty = true; }
    if (!dirty) return;
    dirty = false;
    var r = frameDistance();
    slots.forEach(function (s) {
      var d = Math.abs(s.i - pos);
      var alpha = d <= 1 ? 1 - sstep(d) : 0;
      var vis = d <= 1 ? 1 : 1 - sstep(d - 1);
      var sz = scaleNow * (1 - 0.16 * sstep(Math.min(d, 1)));
      s.outer.position.set((s.i - pos) * spacing, 0, -0.25 * sstep(Math.min(d, 1)));
      s.outer.scale.setScalar(sz);
      s.yaw.rotation.y = az - Math.PI / 2;
      s.outer.visible = vis > 0.01 && s.meshes.length > 0;
      paint(s, alpha, vis);
      var cast = alpha > 0.5;
      s.meshes.forEach(function (m) { if (m.material !== depthMat) m.castShadow = cast; });
      s.blob.material.opacity = 0.75 * alpha * alpha;
      s.blob.visible = alpha > 0.01;
    });
    var tg = target.clone();
    camera.position.set(tg.x, tg.y + r * Math.sin(el), tg.z + r * Math.cos(el));
    camera.lookAt(tg);
    renderer.render(scene, camera);
  }
  raf = requestAnimationFrame(tick);

  return {
    setFoot: setFoot,
    setGender: setGender,
    setModel: function (t, g) { gender = g; setFoot(t); },
    setLeather: setLeather,
    setScale: setScale,
    view: function (name) {
      var v = { trois: { az: -0.62, el: 0.5 }, profil: { az: Math.PI / 2, el: 0.1 }, dessus: { az: Math.PI, el: 1.36 } }[name];
      if (v) { goal = { az: v.az, el: v.el }; vAz = vEl = 0; lastInteract = performance.now(); }
    },
    turn: function (d) { goal = { az: wrap(az + d), el: el }; az = wrap(az); vAz = vEl = 0; lastInteract = performance.now(); },
    setAngles: function (a, e) { az = a; el = e; goal = null; dirty = true; },
    jump: function () { pos = sel; posV = 0; dirty = true; },
    render: function () { dirty = true; tick(performance.now()); },
    dispose: function () {
      cancelAnimationFrame(raf); ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown); canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp); canvas.removeEventListener('pointercancel', onUp);
      slots.forEach(function (s) { s.meshes.forEach(function (m) { if (!m.userData.shared) m.geometry.dispose(); }); });
      if (worker) { try { worker.terminate(); } catch (err) {} }
      renderer.dispose();
    }
  };
}

window.createFootViewer = createFootViewer;
window.FOOTGEO = FOOTGEO;
