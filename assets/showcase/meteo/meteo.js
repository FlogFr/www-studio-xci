/* Météo glisse — the dashboard of /web/meteo/ (IV Web).
   Asks Open-Meteo for the forecast (four points), the marine forecast
   (Saint-Gilles) and last year's reanalysis (Nantes), reads the precomputed
   Nantes normals (normales-nantes.json, from scripts/meteo/), then draws the
   three cards. Plain JS, no dependency. The points come from _data/meteo.yml
   through the root's data-mt-places attribute. */
(function () {
  'use strict';

  var TZ = 'Europe/Paris';
  var FORECAST = 'https://api.open-meteo.com/v1/forecast';
  var MARINE = 'https://marine-api.open-meteo.com/v1/marine';
  var ARCHIVE = 'https://archive-api.open-meteo.com/v1/archive';
  var REFRESH_AFTER = 30 * 60 * 1000; // reload when the tab comes back after 30 min
  var RAIN_HOUR = 0.2;                // mm in an hour that counts as rain
  var NBSP = '\u00a0';

  var root, places, lastLoad = 0, loading = false;

  /* ---------- formatting ---------- */

  function num(v, digits) {
    if (v == null || isNaN(v)) return '—';
    var s = Number(v).toLocaleString('fr-FR', { minimumFractionDigits: digits || 0, maximumFractionDigits: digits || 0 });
    return s.replace('-', '\u2212');
  }
  function signed(v, digits) {
    var r = Number(v.toFixed(digits || 0));
    return (r > 0 ? '+' : r < 0 ? '' : '±') + num(r, digits);
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; });
  }
  function hourLabel(h) { return h + NBSP + 'h'; }
  function dateLabel(iso, opts) {
    return new Intl.DateTimeFormat('fr-FR', Object.assign({ timeZone: 'UTC' }, opts)).format(new Date(iso + 'T12:00:00Z'));
  }
  function parisToday() {
    // en-CA formats as YYYY-MM-DD
    return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  }
  function lastYear(iso) {
    var y = Number(iso.slice(0, 4)) - 1, md = iso.slice(5);
    if (md === '02-29') md = '02-28';
    return y + '-' + md;
  }

  var CARDINALS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
  var DIR_NAMES = ['nord', 'nord-nord-est', 'nord-est', 'est-nord-est', 'est', 'est-sud-est', 'sud-est', 'sud-sud-est',
    'sud', 'sud-sud-ouest', 'sud-ouest', 'ouest-sud-ouest', 'ouest', 'ouest-nord-ouest', 'nord-ouest', 'nord-nord-ouest'];
  function sector(deg) { return Math.round(((deg % 360) + 360) % 360 / 22.5) % 16; }
  function cardinal(deg) { return CARDINALS[sector(deg)]; }
  // Words, not letters, on screen: a lone « O » (ouest) reads as a zero.
  function dirName(deg) { return DIR_NAMES[sector(deg)]; }
  function fromName(deg) { var n = dirName(deg); return (/^[eo]/.test(n) ? 'd’' : 'de ') + n; }

  // Beaufort upper bounds in knots (force = index)
  var BEAUFORT = [1, 3, 6, 10, 16, 21, 27, 33, 40, 47, 55, 63];
  function beaufort(kn) {
    for (var i = 0; i < BEAUFORT.length; i++) if (kn < BEAUFORT[i] + 0.5) return i;
    return 12;
  }
  // Wind colour class: 0–5, 5–10, … 30+ knots
  function windClass(kn) { return Math.max(0, Math.min(6, Math.floor(Math.round(kn) / 5))); }

  // Arrow pointing where the wind (or swell) goes: it comes from `deg`.
  function arrow(deg, cls) {
    return '<svg class="mt-arrow' + (cls ? ' ' + cls : '') + '" viewBox="0 0 16 16" aria-hidden="true" style="transform:rotate(' +
      Math.round(deg + 180) + 'deg)"><path d="M8 1.5 12.6 14 8 11.2 3.4 14Z"/></svg>';
  }

  var LEVELS = [
    { key: 'non', label: 'Non', icon: '<path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/>' },
    { key: 'moyen', label: 'Moyen', icon: '<path d="M3 9.2c1.6-2.4 3.4-2.4 5 0s3.4 2.4 5 0"/>' },
    { key: 'bon', label: 'Bon', icon: '<path d="M3.5 8.5l3 3 6-7"/>' }
  ];
  function levelIcon(l) {
    return '<svg class="mt-icon" viewBox="0 0 16 16" aria-hidden="true">' + LEVELS[l].icon + '</svg>';
  }

  /* ---------- data helpers ---------- */

  function getJSON(url) {
    var ctl = 'AbortController' in window ? new AbortController() : null;
    var timer = ctl && setTimeout(function () { ctl.abort(); }, 20000);
    return fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (body) {
        if (!r.ok || body.error) throw new Error(body.reason || ('HTTP ' + r.status));
        return body;
      });
    }).finally(function () { if (timer) clearTimeout(timer); });
  }

  function query(base, params) {
    return base + '?' + Object.keys(params).map(function (k) { return k + '=' + encodeURIComponent(params[k]); }).join('&');
  }

  // Hourly rows of one date: [{ h, i }] with the index into the hourly arrays.
  function hoursOf(hourly, date) {
    var rows = [];
    hourly.time.forEach(function (t, i) { if (t.slice(0, 10) === date) rows.push({ h: Number(t.slice(11, 13)), i: i, t: t }); });
    return rows;
  }
  function hm(t) { return Number(t.slice(11, 13)) + Number(t.slice(14, 16)) / 60; }

  // Full hours of daylight (first hour after sunrise … last hour before sunset).
  function daylight(daily, d) {
    return { from: Math.ceil(hm(daily.sunrise[d])), to: Math.floor(hm(daily.sunset[d])) };
  }
  function shownHours(span) {
    var step = span.to - span.from + 1 > 12 ? 2 : 1, out = [];
    for (var h = span.from; h <= span.to; h += step) out.push(h);
    return out;
  }

  // Direction of a set of (degrees, weight) pairs; null when too spread out.
  function meanDirection(dirs, weights) {
    var x = 0, y = 0, w = 0;
    dirs.forEach(function (d, k) {
      var r = d * Math.PI / 180, wk = weights ? weights[k] : 1;
      x += Math.cos(r) * wk; y += Math.sin(r) * wk; w += wk;
    });
    if (!w || Math.hypot(x, y) / w < 0.5) return null;
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  function angleBetween(a, b) {
    var d = Math.abs(((a - b) % 360 + 360) % 360);
    return d > 180 ? 360 - d : d;
  }

  // Runs of consecutive shown hours with a given level: [[from, to], …]
  function runs(items, pick) {
    var out = [], cur = null;
    items.forEach(function (it, k) {
      if (pick(it)) {
        if (cur && items[k - 1] && pick(items[k - 1])) cur[1] = it.h;
        else { cur = [it.h, it.h]; out.push(cur); }
      }
    });
    return out;
  }
  function spanText(r) { return r[0] === r[1] ? 'à ' + hourLabel(r[0]) : 'de ' + hourLabel(r[0]) + ' à ' + hourLabel(r[1]); }
  function joinFr(list) {
    return list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' et ' + list[list.length - 1];
  }

  /* ---------- Nantes, today ---------- */

  function renderNantes(fc, past, normals, today) {
    var d = fc.daily, i = d.time.indexOf(today);
    if (i < 0) throw new Error('jour absent de la prévision');
    var tmin = d.temperature_2m_min[i], tmax = d.temperature_2m_max[i], rr = d.precipitation_sum[i];
    var prob = d.precipitation_probability_max ? d.precipitation_probability_max[i] : null;
    var mean = (tmin + tmax) / 2;

    var norm = normals && normals.days[today.slice(5)];
    var last = past && past.daily && past.daily.temperature_2m_max[0] != null ? {
      tmin: past.daily.temperature_2m_min[0], tmax: past.daily.temperature_2m_max[0], rr: past.daily.precipitation_sum[0], date: past.daily.time[0]
    } : null;

    // Verdict on the daily mean temperature
    var parts = [];
    if (norm) {
      var dn = mean - norm.tmean, sd = norm.sd || 3;
      var word = Math.abs(dn) < 0.5 * sd ? 'De saison' :
        (Math.abs(dn) >= 1.5 * sd ? 'Bien plus ' : 'Plus ') + (dn > 0 ? 'doux' : 'frais') + ' que la normale';
      parts.push(word + ' (' + signed(dn, 1) + NBSP + '°C)');
    }
    if (last) {
      var dl = mean - (last.tmin + last.tmax) / 2;
      var w2 = Math.abs(dl) < 0.5 ? 'comme l’an dernier' : (dl > 0 ? 'plus doux' : 'plus frais') + ' que l’an dernier';
      parts.push(w2 + ' (' + signed(dl, 1) + NBSP + '°C)');
    }
    var verdict = parts.length ? parts.join(', ') + '.' : '';
    if (verdict && !norm) verdict = verdict.charAt(0).toUpperCase() + verdict.slice(1);

    var lastLabel = last ? dateLabel(last.date, { day: 'numeric', month: 'short', year: 'numeric' }) : '';

    // Temperature ranges on one scale
    var rows = [{ label: 'Aujourd’hui', lo: tmin, hi: tmax, cls: 'is-today' }];
    if (norm) rows.push({ label: 'Normale', lo: norm.tmin, hi: norm.tmax, cls: 'is-normal' });
    if (last) rows.push({ label: lastLabel, lo: last.tmin, hi: last.tmax, cls: 'is-last' });
    var lo = Math.floor(Math.min.apply(null, rows.map(function (r) { return r.lo; }))) - 1;
    var hi = Math.ceil(Math.max.apply(null, rows.map(function (r) { return r.hi; }))) + 1;
    var pct = function (v) { return ((v - lo) / (hi - lo) * 100).toFixed(1) + '%'; };
    var tempRows = rows.map(function (r) {
      return '<div class="mt-row ' + r.cls + '"><span class="mt-row-label">' + esc(r.label) + '</span>' +
        '<span class="mt-track"><span class="mt-range" style="left:' + pct(r.lo) + ';width:calc(' + pct(r.hi) + ' - ' + pct(r.lo) + ')">' +
        '<b class="mt-lo">' + num(r.lo) + '</b><b class="mt-hi">' + num(r.hi) + '</b></span></span></div>';
    }).join('');

    // Rain totals on one scale
    var rain = [{ label: 'Aujourd’hui', v: rr, cls: 'is-today' }];
    if (norm) rain.push({ label: 'Normale', v: norm.rr, cls: 'is-normal' });
    if (last) rain.push({ label: lastLabel, v: last.rr, cls: 'is-last' });
    var rmax = Math.max(2, Math.max.apply(null, rain.map(function (r) { return r.v || 0; })));
    var rainRows = rain.map(function (r) {
      var w = (r.v || 0) / rmax * 100;
      return '<div class="mt-row ' + r.cls + '"><span class="mt-row-label">' + esc(r.label) + '</span>' +
        '<span class="mt-track mt-track-bar"><span class="mt-bar" style="width:' + w.toFixed(1) + '%"></span>' +
        '<b class="mt-bar-val" style="left:' + w.toFixed(1) + '%">' + num(r.v, 1) + NBSP + 'mm</b></span></div>';
    }).join('');

    // Rain hour by hour
    var hrs = hoursOf(fc.hourly, today), nowH = fc.current ? Number(fc.current.time.slice(11, 13)) : 0;
    var pr = hrs.map(function (r) { return fc.hourly.precipitation[r.i] || 0; });
    var pmax = Math.max(1, Math.max.apply(null, pr));
    var strip = hrs.map(function (r, k) {
      var v = pr[k];
      return '<span class="mt-hr' + (r.h < nowH ? ' is-past' : '') + (r.h === nowH ? ' is-now' : '') + '" title="' +
        hourLabel(r.h) + NBSP + ': ' + num(v, 1) + NBSP + 'mm"><i style="height:' + (v ? Math.max(8, v / pmax * 100) : 0).toFixed(0) + '%"></i></span>';
    }).join('');
    var items = hrs.map(function (r, k) { return { h: r.h, v: pr[k] }; });
    var wet = function (it) { return it.v >= RAIN_HOUR; };
    var ahead = runs(items.filter(function (it) { return it.h >= nowH; }), wet);
    var before = runs(items.filter(function (it) { return it.h < nowH; }), wet);
    var rainText = ahead.length ? 'Pluie ' + joinFr(ahead.slice(0, 3).map(spanText)) + (ahead.length > 3 ? '…' : '') + '.' :
      before.length ? 'Plus de pluie prévue d’ici ce soir.' : 'Pas de pluie prévue aujourd’hui.';

    var wetDays = norm ? Math.round(norm.wet * 10) : null;

    body('nantes').innerHTML =
      '<div class="mt-stats">' +
        '<div class="mt-stat"><p class="mt-label">Température</p><p class="mt-value">' + num(tmin) + '<span class="mt-to"> → </span>' + num(tmax) + NBSP + '°C</p>' +
        (fc.current ? '<p class="mt-note">maintenant ' + num(fc.current.temperature_2m) + NBSP + '°C</p>' : '') + '</div>' +
        '<div class="mt-stat"><p class="mt-label">Pluie</p><p class="mt-value">' + num(rr, 1) + NBSP + 'mm</p>' +
        (prob != null ? '<p class="mt-note">risque ' + num(prob) + NBSP + '%</p>' : '') + '</div>' +
      '</div>' +
      (verdict ? '<p class="mt-verdict">' + verdict + '</p>' : '') +
      '<figure class="mt-fig"><figcaption class="mt-label">Min – max, °C</figcaption>' + tempRows + '</figure>' +
      '<figure class="mt-fig"><figcaption class="mt-label">Pluie du jour</figcaption>' + rainRows +
        (wetDays != null ? '<p class="mt-note">Normale' + NBSP + ': il pleut (1' + NBSP + 'mm ou plus) ' + wetDays + ' jours sur 10 à cette date.</p>' : '') + '</figure>' +
      '<div class="mt-fig"><p class="mt-label">Pluie heure par heure</p>' +
        '<div class="mt-strip" aria-hidden="true">' + strip + '</div>' +
        '<div class="mt-strip-axis" aria-hidden="true"><span>0' + NBSP + 'h</span><span>6' + NBSP + 'h</span><span>12' + NBSP + 'h</span><span>18' + NBSP + 'h</span><span>24' + NBSP + 'h</span></div>' +
        '<p class="mt-rain-text">' + rainText + '</p></div>';

    when('nantes', 'aujourd’hui · ' + dateLabel(today, { weekday: 'short', day: 'numeric', month: 'short' }));
    return { text: num(tmin) + ' → ' + num(tmax) + NBSP + '°C · ' + num(rr, 1) + NBSP + 'mm' };
  }

  /* ---------- Wind, tomorrow ---------- */

  function windSpot(loc, place, date, span, hours) {
    var rows = hoursOf(loc.hourly, date), hy = loc.hourly;
    var day = rows.filter(function (r) { return r.h >= span.from && r.h <= span.to; });
    var sp = day.map(function (r) { return hy.wind_speed_10m[r.i]; });
    var gu = day.map(function (r) { return hy.wind_gusts_10m[r.i]; });
    var di = day.map(function (r) { return hy.wind_direction_10m[r.i]; });
    var smin = Math.min.apply(null, sp), smax = Math.max.apply(null, sp), gmax = Math.max.apply(null, gu);
    var dir = meanDirection(di, sp);
    var bmin = beaufort(smin), bmax = beaufort(smax);
    var shown = rows.filter(function (r) { return hours.indexOf(r.h) >= 0; });

    var head = '<tr><th scope="row" class="mt-th">h</th>' + shown.map(function (r) { return '<th scope="col">' + r.h + '</th>'; }).join('') + '</tr>';
    var rDir = '<tr class="mt-tr-dir"><th scope="row" class="mt-th"><span class="sr-only">Direction</span></th>' + shown.map(function (r) {
      var d = hy.wind_direction_10m[r.i];
      return '<td title="' + dirName(d) + '">' + arrow(d) + '<span class="sr-only">' + dirName(d) + '</span></td>';
    }).join('') + '</tr>';
    var rKn = '<tr class="mt-tr-kn"><th scope="row" class="mt-th">nds</th>' + shown.map(function (r) {
      var s = hy.wind_speed_10m[r.i];
      return '<td class="mt-w mt-w' + windClass(s) + '" title="' + hourLabel(r.h) + NBSP + ': ' + num(s) + NBSP + 'nds, rafales ' + num(hy.wind_gusts_10m[r.i]) + NBSP + 'nds, vent ' + fromName(hy.wind_direction_10m[r.i]) + '">' + num(s) + '</td>';
    }).join('') + '</tr>';
    var rGu = '<tr class="mt-tr-gust"><th scope="row" class="mt-th">raf.</th>' + shown.map(function (r) {
      return '<td>' + num(hy.wind_gusts_10m[r.i]) + '</td>';
    }).join('') + '</tr>';

    var range = Math.round(smin) === Math.round(smax) ? num(smax) : num(smin) + '–' + num(smax);
    var force = bmin === bmax ? 'force ' + bmax : 'force ' + bmin + ' à ' + bmax;
    var dirText = dir == null ? 'variable' : dirName(dir);

    var html = '<div class="mt-spot">' +
      '<div class="mt-spot-head"><h3 class="mt-spot-name">' + esc(place.name) + (place.note ? ' <span>' + esc(place.note) + '</span>' : '') + '</h3>' +
      '<p class="mt-spot-sum"><span class="mt-value">' + range + NBSP + 'nds</span>' +
      '<span class="mt-dir">' + (dir == null ? '' : arrow(dir)) + dirText + '</span></p>' +
      '<p class="mt-note">rafales jusqu’à ' + num(gmax) + NBSP + 'nds · ' + force + '</p></div>' +
      '<table class="mt-table mt-wind-table"><caption class="sr-only">Vent heure par heure à ' + esc(place.name) + ', en nœuds</caption>' +
      '<thead>' + head + '</thead><tbody>' + rDir + rKn + rGu + '</tbody></table></div>';
    return { html: html, text: range + NBSP + 'nds, ' + dirText };
  }

  function renderWind(fcs, date) {
    var maz = fcs[1], bre = fcs[2];
    var d = maz.daily.time.indexOf(date);
    var a = daylight(maz.daily, d), b = daylight(bre.daily, bre.daily.time.indexOf(date));
    var span = { from: Math.min(a.from, b.from), to: Math.max(a.to, b.to) }, hours = shownHours(span);
    var m = windSpot(maz, places.mazerolles, date, span, hours), s = windSpot(bre, places.brevin, date, span, hours);
    body('wind').innerHTML = m.html + s.html +
      '<div class="mt-legend" aria-hidden="true"><span>nds</span><span class="mt-keys">' +
      [0, 1, 2, 3, 4, 5, 6].map(function (c) { return '<span class="mt-key"><i class="mt-w' + c + '"></i>' + (c * 5) + (c === 6 ? '+' : '') + '</span>'; }).join('') +
      '</span></div>';
    when('wind', 'demain · ' + dateLabel(date, { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + hourLabel(span.from) + '–' + hourLabel(span.to));
    return { maz: m.text, bre: s.text };
  }

  /* ---------- Surf, tomorrow ---------- */

  // Points for one hour (see the method table on the page).
  function surfHour(hs, tp, ws, wd, offshore) {
    var res = { size: 0, period: 0, wind: 0, kill: null };
    if (hs < 0.5) res.kill = 'plat';
    else if (hs > 3.5) res.kill = 'trop gros';
    else res.size = hs < 0.8 || hs > 2.5 ? 1 : 2;
    res.sizeText = hs < 0.5 ? 'plat' : hs < 0.8 ? 'petit' : hs <= 2.5 ? 'bonne taille' : hs <= 3.5 ? 'gros' : 'trop gros';

    res.period = tp < 7 ? 0 : tp < 10 ? 1 : 2;
    res.periodText = tp < 7 ? 'période courte' : tp < 10 ? 'période moyenne' : 'période longue';

    var rel = angleBetween(wd, offshore);
    res.side = rel <= 45 ? 'de terre' : rel <= 112.5 ? 'de travers' : 'de mer';
    if (ws < 5) { res.wind = 2; res.windText = 'vent faible'; }
    else if (res.side === 'de terre') { res.wind = ws <= 20 ? 2 : 1; res.windText = 'vent de terre'; }
    else if (res.side === 'de travers') {
      res.wind = ws <= 10 ? 1 : 0; res.windText = 'vent de travers';
      if (ws > 18 && !res.kill) res.kill = 'vent de travers trop fort';
    } else {
      res.wind = ws <= 8 ? 1 : 0; res.windText = 'vent de mer';
      if (ws > 14 && !res.kill) res.kill = 'vent de mer trop fort';
    }
    res.score = res.size + res.period + res.wind;
    res.level = res.kill ? 0 : res.score >= 5 ? 2 : res.score >= 3 ? 1 : 0;
    return res;
  }

  function renderSurf(loc, marine, date) {
    var place = places.gilles, mh = marine.hourly, hy = loc.hourly;
    var d = loc.daily.time.indexOf(date);
    var span = daylight(loc.daily, d), hours = shownHours(span);
    var mIndex = {};
    mh.time.forEach(function (t, i) { mIndex[t] = i; });
    // Peak period of the swell; the mean period of all waves when it is missing
    var period = mh.time.map(function (t, j) {
      var p = mh.swell_wave_peak_period && mh.swell_wave_peak_period[j];
      return p != null ? p : mh.wave_period[j];
    });

    var all = hoursOf(hy, date).filter(function (r) { return r.h >= span.from && r.h <= span.to && mIndex[r.t] != null; }).map(function (r) {
      var j = mIndex[r.t];
      var it = { h: r.h, hs: mh.wave_height[j], tp: period[j], wdir: mh.wave_direction[j], sst: mh.sea_surface_temperature ? mh.sea_surface_temperature[j] : null,
        ws: hy.wind_speed_10m[r.i], wd: hy.wind_direction_10m[r.i] };
      it.r = surfHour(it.hs, it.tp, it.ws, it.wd, place.offshore);
      return it;
    }).filter(function (it) { return it.hs != null && it.tp != null; });
    if (!all.length) throw new Error('pas de données de vagues pour demain');

    var best = Math.max.apply(null, all.map(function (it) { return it.r.level; }));
    var bestRuns = best > 0 ? runs(all, function (it) { return it.r.level === best; }) : [];
    // The hour that explains the verdict: the best score of the best level
    var star = all.slice().sort(function (p, q) { return (q.r.level - p.r.level) || (q.r.score - p.r.score); })[0];
    var m = NBSP + 'm)', kn = NBSP + 'nds)', r = star.r;
    var why = 'À ' + hourLabel(star.h) + NBSP + ': ' + (r.kill ?
      r.kill + ' (' + (/vent/.test(r.kill) ? num(star.ws) + kn : num(star.hs, 1) + m) :
      r.sizeText + ' (' + num(star.hs, 1) + m + ', ' + r.periodText + ' (' + num(star.tp) + NBSP + 's), ' + r.windText + ' (' + num(star.ws) + kn);
    var windowText = best > 0 ? joinFr(bestRuns.slice(0, 2).map(spanText)) : 'aucun créneau demain';
    var shortWindow = bestRuns.slice(0, 2).map(function (x) { return x[0] === x[1] ? x[0] + NBSP + 'h' : x[0] + '–' + x[1] + NBSP + 'h'; }).join(', ');

    var range = function (key, digits, unit) {
      var v = all.map(function (it) { return it[key]; });
      var a = num(Math.min.apply(null, v), digits), b = num(Math.max.apply(null, v), digits);
      return (a === b ? a : a + '–' + b) + NBSP + unit;
    };
    var swell = meanDirection(all.map(function (it) { return it.wdir; }), all.map(function (it) { return it.hs; }));
    var sst = all.map(function (it) { return it.sst; }).filter(function (v) { return v != null; });
    var sstAvg = sst.length ? sst.reduce(function (p, q) { return p + q; }, 0) / sst.length : null;

    var shown = all.filter(function (it) { return hours.indexOf(it.h) >= 0; });
    var cells = function (fn) { return shown.map(fn).join(''); };
    var table = '<table class="mt-table mt-surf-table"><caption class="sr-only">Vagues et vent heure par heure à ' + esc(place.name) + '</caption>' +
      '<thead><tr><th scope="row" class="mt-th">h</th>' + cells(function (it) { return '<th scope="col">' + it.h + '</th>'; }) + '</tr></thead><tbody>' +
      '<tr class="mt-tr-level"><th scope="row" class="mt-th">note</th>' + cells(function (it) {
        return '<td><span class="mt-level mt-level-' + LEVELS[it.r.level].key + '" title="' + hourLabel(it.h) + NBSP + ': ' + LEVELS[it.r.level].label.toLowerCase() + '">' +
          levelIcon(it.r.level) + '<span class="sr-only">' + LEVELS[it.r.level].label + '</span></span></td>';
      }) + '</tr>' +
      '<tr><th scope="row" class="mt-th">m</th>' + cells(function (it) { return '<td>' + num(it.hs, 1) + '</td>'; }) + '</tr>' +
      '<tr><th scope="row" class="mt-th">s</th>' + cells(function (it) { return '<td>' + num(it.tp) + '</td>'; }) + '</tr>' +
      '<tr class="mt-tr-dir"><th scope="row" class="mt-th"><span class="sr-only">Direction du vent</span></th>' + cells(function (it) {
        return '<td title="' + dirName(it.wd) + ', vent ' + it.r.side + '">' + arrow(it.wd) + '<span class="sr-only">' + dirName(it.wd) + ', ' + it.r.side + '</span></td>';
      }) + '</tr>' +
      '<tr><th scope="row" class="mt-th">nds</th>' + cells(function (it) { return '<td class="mt-side-' + it.r.side.slice(3) + '">' + num(it.ws) + '</td>'; }) + '</tr>' +
      '</tbody></table>';

    body('surf').innerHTML =
      '<div class="mt-surf-head"><p class="mt-badge mt-level-' + LEVELS[best].key + '">' + levelIcon(best) + LEVELS[best].label + '</p>' +
      '<p class="mt-window">' + windowText + '</p></div>' +
      '<p class="mt-verdict">' + esc(why) + '.</p>' +
      '<dl class="mt-facts">' +
        '<div><dt>Vagues</dt><dd>' + range('hs', 1, 'm') + '</dd></div>' +
        '<div><dt>Période</dt><dd>' + range('tp', 0, 's') + '</dd></div>' +
        '<div><dt>Houle</dt><dd>' + (swell == null ? 'variable' : arrow(swell) + dirName(swell)) + '</dd></div>' +
        '<div><dt>Vent</dt><dd>' + range('ws', 0, 'nds') + '</dd></div>' +
        (sstAvg != null ? '<div><dt>Eau</dt><dd>' + num(sstAvg) + NBSP + '°C</dd></div>' : '') +
      '</dl>' + table +
      '<p class="mt-legend"><span><span class="mt-level mt-level-bon">' + levelIcon(2) + '</span>bon</span>' +
      '<span><span class="mt-level mt-level-moyen">' + levelIcon(1) + '</span>moyen</span>' +
      '<span><span class="mt-level mt-level-non">' + levelIcon(0) + '</span>non</span>' +
      '<span class="mt-legend-wind">nds' + NBSP + ': <b class="mt-side-terre">de terre</b> · de travers · <i class="mt-side-mer">de mer</i></span></p>';

    when('surf', 'demain · ' + dateLabel(date, { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + hourLabel(span.from) + '–' + hourLabel(span.to));
    return { level: best, text: shortWindow };
  }

  /* ---------- page ---------- */

  function body(name) { return root.querySelector('[data-mt-body="' + name + '"]'); }
  function when(name, text) { root.querySelector('[data-mt-when="' + name + '"]').textContent = text; }
  function fail(name, err) {
    var why = String(err && err.message || err);
    if (/limit exceeded/i.test(why)) why = 'quota gratuit d’Open-Meteo épuisé pour cette connexion';
    else if (/abort/i.test(why)) why = 'pas de réponse d’Open-Meteo';
    body(name).innerHTML = '<p class="mt-error">Prévisions indisponibles pour le moment (' + esc(why) + '). Réessayez avec «' + NBSP + 'Actualiser' + NBSP + '».</p>';
  }
  function status(text) { root.querySelector('[data-mt-updated]').textContent = text; }

  function brief(items) {
    root.querySelector('[data-mt-brief]').innerHTML = items.filter(Boolean).map(function (it) {
      return '<li><a href="#' + it.id + '"><span class="mt-brief-name">' + esc(it.name) + '</span><span class="mt-brief-val">' + it.html + '</span></a></li>';
    }).join('');
  }

  function load() {
    if (loading) return;
    loading = true;
    root.classList.add('is-loading');
    status('Chargement des prévisions…');

    var today = parisToday();
    var pts = [places.nantes, places.mazerolles, places.brevin, places.gilles];
    var fcURL = query(FORECAST, {
      latitude: pts.map(function (p) { return p.lat; }).join(','),
      longitude: pts.map(function (p) { return p.lon; }).join(','),
      current: 'temperature_2m',
      hourly: 'precipitation,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
      daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,sunrise,sunset',
      wind_speed_unit: 'kn', timezone: TZ, forecast_days: 2
    });
    var marineURL = query(MARINE, {
      latitude: places.gilles.lat, longitude: places.gilles.lon,
      hourly: 'wave_height,wave_direction,wave_period,swell_wave_peak_period,sea_surface_temperature',
      timezone: TZ, forecast_days: 2
    });
    var ly = lastYear(today);
    var pastURL = query(ARCHIVE, {
      latitude: places.nantes.lat, longitude: places.nantes.lon, start_date: ly, end_date: ly,
      daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum', timezone: TZ,
      models: 'era5_seamless' // the normals' data: ERA5-Land temperature, ERA5 precipitation
    });

    var settle = function (p) { return p.then(function (v) { return { ok: true, v: v }; }, function (e) { return { ok: false, e: e }; }); };
    Promise.all([getJSON(fcURL), getJSON(marineURL), getJSON(pastURL), getJSON(root.getAttribute('data-mt-normals'))].map(settle)).then(function (r) {
      var fc = r[0], marine = r[1], past = r[2], normals = r[3];
      var out = {};
      if (!fc.ok) { ['nantes', 'wind', 'surf'].forEach(function (n) { fail(n, fc.e); }); }
      else {
        var fcs = fc.v, tomorrow = fcs[0].daily.time[1];
        today = fcs[0].daily.time[0];
        try { out.nantes = renderNantes(fcs[0], past.ok ? past.v : null, normals.ok ? normals.v : null, today); } catch (e) { fail('nantes', e); }
        try { out.wind = renderWind(fcs, tomorrow); } catch (e) { fail('wind', e); }
        if (!marine.ok) fail('surf', marine.e);
        else try { out.surf = renderSurf(fcs[3], marine.v, tomorrow); } catch (e) { fail('surf', e); }
      }
      brief([
        out.nantes && { id: 'nantes', name: 'Nantes', html: out.nantes.text },
        out.wind && { id: 'vent', name: places.mazerolles.name, html: out.wind.maz },
        out.wind && { id: 'vent', name: places.brevin.short || places.brevin.name, html: out.wind.bre },
        out.surf && { id: 'surf', name: 'Surf ' + (places.gilles.short || ''), html: '<span class="mt-level mt-level-' + LEVELS[out.surf.level].key + '">' + levelIcon(out.surf.level) + '</span>' + LEVELS[out.surf.level].label + (out.surf.text ? ' ' + out.surf.text : '') }
      ]);
      lastLoad = Date.now();
      var t = new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      var part = function (k) { return t.filter(function (x) { return x.type === k; })[0].value; };
      status(fc.ok ? 'Mis à jour à ' + Number(part('hour')) + NBSP + 'h' + NBSP + part('minute') : 'Échec du chargement');
      document.documentElement.setAttribute('data-meteo', fc.ok ? 'ready' : 'failed');
    }).finally(function () {
      loading = false;
      root.classList.remove('is-loading');
    });
  }

  function start() {
    root = document.querySelector('[data-mt]');
    if (!root || !window.fetch) return;
    places = JSON.parse(root.getAttribute('data-mt-places'));
    root.querySelector('[data-mt-refresh]').addEventListener('click', load);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && Date.now() - lastLoad > REFRESH_AFTER) load();
    });
    load();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
