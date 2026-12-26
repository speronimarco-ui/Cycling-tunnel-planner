/* Route parsing, tunnel matching and risk rules. No DOM, no network: runs in the browser and in Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TunnelCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const RAD = Math.PI / 180, M_LAT = 111195;

  // ---------- geometry ----------
  // Offset of b from a in metres (local flat projection; fine below a few km).
  function offset(a, b) {
    let dLon = b[1] - a[1];
    if (dLon > 180) dLon -= 360; else if (dLon < -180) dLon += 360;
    return [dLon * M_LAT * Math.cos(((a[0] + b[0]) / 2) * RAD), (b[0] - a[0]) * M_LAT];
  }
  function dist(a, b) {
    const s1 = Math.sin(((b[0] - a[0]) * RAD) / 2), s2 = Math.sin(((b[1] - a[1]) * RAD) / 2);
    const h = s1 * s1 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * s2 * s2;
    return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  const lineLength = pts => pts.reduce((s, p, i) => (i ? s + dist(pts[i - 1], p) : 0), 0);

  // Evenly spaced samples: {p:[lat,lon], d: metres from start, dir: unit vector}
  function resample(pts, step) {
    const out = [];
    let base = 0, next = 0;
    for (let i = 1; i < pts.length; i++) {
      const L = dist(pts[i - 1], pts[i]);
      if (!L) continue;
      const o = offset(pts[i - 1], pts[i]), n = Math.hypot(o[0], o[1]) || 1, dir = [o[0] / n, o[1] / n];
      for (; next <= base + L; next += step) {
        const t = (next - base) / L;
        out.push({ p: [pts[i - 1][0] + t * (pts[i][0] - pts[i - 1][0]), pts[i - 1][1] + t * (pts[i][1] - pts[i - 1][1])], d: next, dir });
      }
      base += L;
    }
    return out;
  }

  // ---------- input ----------
  function parseRouteFile(text) {
    let pts = [];
    const nameM = text.match(/<(?:trk|rte|metadata)\b[^>]*>[\s\S]*?<name>([\s\S]*?)<\/name>/);
    const grab = tag => {
      const re = new RegExp('<(?:\\w+:)?' + tag + '\\b([^>]*)>', 'g'), r = [];
      for (let m; (m = re.exec(text));) {
        const la = m[1].match(/\blat\s*=\s*["']([^"']+)/), lo = m[1].match(/\blon\s*=\s*["']([^"']+)/);
        const e = text.slice(re.lastIndex, re.lastIndex + 80).match(/^\s*<(?:\w+:)?ele>\s*(-?[\d.]+)/);
        if (la && lo) r.push(e ? [+la[1], +lo[1], +e[1]] : [+la[1], +lo[1]]);
      }
      return r;
    };
    pts = grab('trkpt');
    if (pts.length < 2) pts = grab('rtept');
    pts = pts.filter(p => Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180 && !(p[0] === 0 && p[1] === 0));
    if (pts.length < 2) throw new Error('No route found in this file. Use a GPX file.');
    const name = nameM ? nameM[1].replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&(?:apos|#39);/g, "'").trim() : '';
    return { name, points: pts };
  }

  // ---------- Overpass ----------
  // Step 1: every tunnel in small boxes along the route. Boxes are far cheaper for the server than a corridor search.
  function tunnelQueries(points, opt) {
    const o = Object.assign({ box: 5000, perQuery: 25 }, opt);
    const pad = 50 / M_LAT, boxes = [], step = resample(points, 200).map(s => s.p);
    step.push(points[points.length - 1]);
    let b = null, from = null;
    for (const p of step) {
      const n = b && [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])];
      if (n && dist([n[0], n[1]], [n[2], n[3]]) <= o.box) b = n;
      else { b = from ? [Math.min(from[0], p[0]), Math.min(from[1], p[1]), Math.max(from[0], p[0]), Math.max(from[1], p[1])] : [p[0], p[1], p[0], p[1]]; boxes.push(b); }
      boxes[boxes.length - 1] = b;
      from = p;
    }
    const out = [];
    for (let i = 0; i < boxes.length; i += o.perQuery) {
      const sel = boxes.slice(i, i + o.perQuery).map(q => {
        // The route can bulge past its 200 m samples by up to 100 m.
        const y = pad + 100 / M_LAT, x = y / Math.max(0.05, Math.cos(q[0] * RAD));
        const bb = `(${[q[0] - y, q[1] - x, q[2] + y, q[3] + x].map(v => v.toFixed(5)).join(',')})`;
        return `way[highway][tunnel][tunnel!~"^(no|culvert)$"]${bb};way[highway][covered=yes]${bb};`;
      }).join('');
      out.push(`[out:json][timeout:40][maxsize:67108864];(${sel});out tags geom;`);
    }
    return out;
  }
  // Step 2: roads and paths next to the tunnels the route touches, to tell "through" from "beside".
  function neighbourQueries(points, elements, perQuery) {
    const ids = [...new Set(matchTunnels(points, cleanWays(elements)).flatMap(t => t.ways.map(w => w.id)))], out = [], n = perQuery || 60;
    for (let i = 0; i < ids.length; i += n) out.push(`[out:json][timeout:40][maxsize:67108864];way(id:${ids.slice(i, i + n).join(',')});way(around:40)[highway];out tags geom;`);
    return out;
  }

  const DEAD = /^(proposed|construction|abandoned|razed|platform|corridor|elevator|rest_area|services|bus_stop|raceway)$/;
  const isTunnel = t => (!!t.tunnel && !/^(no|culvert)$/.test(t.tunnel)) || t.covered === 'yes';
  function cleanWays(elements) {
    const m = new Map();
    for (const e of elements) {
      if (e.type !== 'way' || !e.geometry || !e.tags || !e.tags.highway || DEAD.test(e.tags.highway)) continue;
      const g = e.geometry.filter(Boolean).map(p => [p.lat, p.lon]);
      if (g.length < 2) continue;
      m.set(e.id, { id: e.id, tags: e.tags, geom: g, tunnel: isTunnel(e.tags) });
    }
    return [...m.values()];
  }

  // ---------- access ----------
  const BIKE_OK = /^(yes|designated|permissive|official)$/;
  const CAR_FREE = /^(cycleway|footway|path|pedestrian|bridleway|steps)$/;
  const isCarFree = t => CAR_FREE.test(t.highway) || ((t.motor_vehicle || t.vehicle || '') === 'no');
  // Messages are English text, or [text, values] when they hold a value. i18n.js translates both.
  function bikeBan(t) {
    if (BIKE_OK.test(t.bicycle || '')) return null;
    if (t.bicycle === 'no') return 'Bicycles are banned here (bicycle=no)';
    if (t.bicycle === 'use_sidepath') return 'Cyclists must use the separate path, not this road';
    if (/^motorway/.test(t.highway)) return 'This is a motorway';
    if (t.motorroad === 'yes') return 'Motor-vehicles-only road';
    if (t.vehicle === 'no') return 'Closed to all vehicles, bicycles included';
    if (/^(no|private)$/.test(t.access || '')) return ['No public access (access={v})', { v: t.access }];
    return null;
  }

  // ---------- matching ----------
  const MAX_D = 35;   // m: beyond this the route is not on the way
  const SURE_D = 15;  // m: closer than this is a confident match
  const MARGIN = 4;   // m: two ways closer than this cannot be told apart

  // Distance from sample to way, only where the way runs alongside (not past its ends, not crossing).
  function along(s, way) {
    let best = Infinity, sign = 1;
    const g = way.geom, last = g.length - 2;
    let a = offset(s.p, g[0]);
    for (let i = 0; i <= last; i++) {
      const b = offset(s.p, g[i + 1]), dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
      if (L2 > 0) {
        const raw = -(a[0] * dx + a[1] * dy) / L2;
        const t = Math.max(0, Math.min(1, raw));
        const past = (i === 0 && raw < 0) || (i === last && raw > 1);
        const d = Math.hypot(a[0] + t * dx, a[1] + t * dy);
        const c = (dx * s.dir[0] + dy * s.dir[1]) / Math.sqrt(L2);
        if (!past && d < best && Math.abs(c) > 0.82) { best = d; sign = c; } // within ~35 degrees
      }
      a = b;
    }
    return { d: best, sign };
  }
  function box(way) {
    let s = 90, n = -90, w = 180, e = -180;
    for (const p of way.geom) { s = Math.min(s, p[0]); n = Math.max(n, p[0]); w = Math.min(w, p[1]); e = Math.max(e, p[1]); }
    const pad = (MAX_D + 5) / M_LAT, padE = pad / Math.max(0.05, Math.cos(((s + n) / 2) * RAD));
    way.box = [s - pad, n + pad, w - padE, e + padE];
  }
  const inBox = (p, b) => p[0] >= b[0] && p[0] <= b[1] && p[1] >= b[2] && p[1] <= b[3];

  function matchTunnels(points, ways, step) {
    step = step || 5;
    ways.forEach(box);
    const tunnels = ways.filter(w => w.tunnel), others = ways.filter(w => !w.tunnel);
    const samples = resample(points, step), runs = [];
    let run = null;
    for (const s of samples) {
      let T = null;
      const near = [];
      for (const w of tunnels) {
        if (!inBox(s.p, w.box)) continue;
        const r = along(s, w);
        if (r.d > MAX_D) continue;
        // Twin tubes: prefer the one running our way.
        const ow = w.tags['oneway:bicycle'] === 'no' ? '' : w.tags.oneway;
        const wrong = (ow === 'yes' && r.sign < 0) || (ow === '-1' && r.sign > 0);
        const c = { w, d: r.d, cost: r.d + (wrong ? 12 : 0) };
        near.push(c);
        if (!T || c.cost < T.cost) T = c;
      }
      if (!T) continue;
      let O = Infinity;
      for (const w of others) {
        if (!inBox(s.p, w.box)) continue;
        const r = along(s, w);
        if (r.d > MAX_D) continue;
        near.push({ w, d: r.d });
        if (r.d < O) O = r.d;
      }
      // A car-free tunnel next to a road tunnel is a different ride: don't guess between them.
      let twin = false;
      for (const c of near) if (c.w.tunnel && c.w !== T.w && isCarFree(c.w.tags) !== isCarFree(T.w.tags) && c.cost - T.cost < MARGIN) { twin = true; if (!isCarFree(c.w.tags)) T = c; }
      const state = O + MARGIN < T.d ? 'beside' : O - T.d <= MARGIN || twin || T.d > SURE_D ? 'unsure' : 'inside';
      if (!run || s.d - run.end > step + 15) runs.push((run = { start: s.d, end: s.d, hits: [] }));
      run.end = s.d;
      run.hits.push({ s, w: T.w, state, near });
    }
    return runs.map(r => {
      const n = r.hits.length, share = k => r.hits.filter(h => h.state === k).length / n;
      const beside = share('beside'), inside = share('inside');
      let status = beside >= 0.6 && inside < 0.2 ? 'beside' : inside >= 0.6 ? 'inside' : 'unsure';
      const count = new Map(), alt = new Map();
      for (const h of r.hits) {
        count.set(h.w, (count.get(h.w) || 0) + 1);
        for (const c of h.near) if (c.w !== h.w) alt.set(c.w, (alt.get(c.w) || 0) + 1);
      }
      // Ignore ways that only touch the run, but keep every substantial piece: one banned section is enough.
      const parts = [...count].filter(([, c]) => c / n >= 0.15 || c * step >= 25).sort((a, b) => b[1] - a[1]).map(([w]) => w);
      // Brushing past a small part of a tunnel without reaching both portals means we rode outside it.
      if (status === 'unsure' && parts.length === 1 && n * step < 0.5 * lineLength(parts[0].geom)) {
        const g = parts[0].geom, reached = q => samples.some(s => dist(s.p, q) < 40);
        if (!(reached(g[0]) && reached(g[g.length - 1]))) status = 'beside';
      }
      const alternatives = [...alt].filter(([w, c]) => c / n >= 0.3 && !bikeBan(w.tags) && w.tags.highway !== 'steps' &&
        ((!w.tunnel && !/^(motorway|trunk)/.test(w.tags.highway)) || (isCarFree(w.tags) && !isCarFree(parts[0].tags)))).map(([w]) => w);
      return { start: r.start, length: Math.max(step, r.end - r.start + step), status, ways: parts, alternatives, path: r.hits.map(h => h.s.p), view: entranceView(samples, r.start, step) };
    }).filter(r => r.ways.length && !(r.status !== 'inside' && r.length < 25));
  }

  // Street View from the road ~20 m before the portal, looking along the route into it.
  function streetViewUrl(view) {
    // Embedded viewer on purpose: the full site (maps/@?api=1&map_action=pano) often opens black for
    // Google's own street imagery until you move. Must be shown in an iframe.
    return `https://www.google.com/maps?layer=c&cbll=${view.p[0].toFixed(6)},${view.p[1].toFixed(6)}&cbp=12,${view.heading},0,0,0&output=svembed`;
  }
  function entranceView(samples, start, step) {
    const at = d => samples[Math.max(0, Math.min(samples.length - 1, Math.round(d / step)))].p;
    const p = at(start - 20), o = offset(p, at(start + 5));
    return { p, heading: (Math.round(Math.atan2(o[0], o[1]) / RAD) + 360) % 360 };
  }

  // ---------- risk ----------
  function speedKmh(v) {
    const m = /^(\d+(?:\.\d+)?)\s*(mph)?$/.exec((v || '').trim());
    return m ? (m[2] ? m[1] * 1.609 : +m[1]) : null;
  }
  const CLASS = { trunk: 3, primary: 2, secondary: 1 };

  function assess(t, opt) {
    const o = Object.assign({ maxLength: 500, speed: 15 }, opt);
    const L = t.length, reasons = [], unknown = [], tagsAll = t.ways.map(w => w.tags);
    const bans = [...new Map(tagsAll.map(bikeBan).filter(Boolean).map(b => [String(b[1].v || b), b])).values()];
    const carFree = tagsAll.every(isCarFree);
    const res = level => ({ level, reasons, unknown, carFree, tooLong: L > o.maxLength, seconds: Math.round((L / 1000 / o.speed) * 3600) });

    const lits = tagsAll.map(x => x.lit);
    const dark = lits.some(v => v === 'no' || v === 'disused'), lit = lits.every(v => v && !/^(no|disused)$/.test(v));
    let score = L > 1000 ? 6 : L > 500 ? 4 : L > 200 ? 2 : L > 50 ? 1 : 0;
    if (L > o.maxLength) reasons.push(['Longer than your {m} m limit', { m: o.maxLength }]);
    if (dark) { score += 2; reasons.push('Unlit'); }
    else if (!lit) { if (L >= 100) score += 1; unknown.push('lighting'); }

    if (tagsAll.some(x => x.bicycle === 'dismount')) reasons.push('Cyclists must dismount');
    if (bans.length) { reasons.unshift(...bans); return res('danger'); }
    if (carFree) {
      reasons.push('No motor traffic');
      return res(L > o.maxLength || (dark && L > 200) ? 'caution' : 'ok');
    }

    const cls = Math.max(...tagsAll.map(x => CLASS[(x.highway || '').replace('_link', '')] || 0));
    score += cls;
    if (cls) reasons.push({ 3: 'Trunk road: fast, heavy traffic', 2: 'Main road (primary)', 1: 'Secondary road' }[cls]);
    const speeds = tagsAll.map(x => speedKmh(x.maxspeed));
    const v = Math.max(...speeds.map(x => x || 0));
    if (speeds.some(x => x === null)) unknown.push('speed limit');
    if (v >= 90) score += 2; else if (v >= 70) score += 1; else if (v && v <= 30 && !speeds.includes(null)) score -= 1;
    if (v >= 70) reasons.push(['Speed limit {v} km/h', { v: Math.round(v) }]);

    // Credit bike space only if every section has it; one side counts for less, we may be on the other.
    const lane = x => {
      const both = [x.cycleway, x['cycleway:both']], one = [x['cycleway:left'], x['cycleway:right']];
      const val = a => (a.includes('track') ? 3 : a.includes('lane') ? 2 : 0);
      return val(both) || (one[0] && one[1] ? Math.min(val([one[0]]), val([one[1]])) : 0) || (val(one) ? 1 : 0);
    };
    const bike = Math.min(...tagsAll.map(lane));
    score -= bike;
    if (bike) reasons.push(['', 'Bike lane on one side only', 'Has a bike lane', 'Has a separated bike track'][bike]);
    if (tagsAll.every(x => x.tunnel === 'avalanche_protector' || (!x.tunnel && x.covered === 'yes'))) { score -= 1; reasons.push('Open-sided gallery or cover, so probably some daylight'); }

    let level = L > o.maxLength || score >= 7 ? 'danger' : score >= 4 ? 'caution' : 'ok';
    // Under a minute at normal speed: worth care, not a detour, unless bikes are banned (handled above).
    if (L <= 200 && level === 'danger' && L <= o.maxLength) level = 'caution';
    return res(level);
  }

  function analyse(points, elements, opt) {
    const ways = cleanWays(elements);
    const list = matchTunnels(points, ways).map(t => {
      const names = [...new Set(t.ways.map(w => w.tags['tunnel:name'] || (w.tags.tunnel ? w.tags.name : '') || w.tags.name || w.tags.ref).filter(Boolean))];
      const real = names.filter(n => !/^[A-Z]{1,3} ?\d+\w*$/.test(n)); // prefer a name to a bare road number
      if (real.length) names.splice(0, names.length, ...real);
      return Object.assign(t, { name: names.slice(0, 2).join(' / ') || 'Unnamed tunnel', refs: [...new Set(t.ways.map(w => w.tags.ref).filter(Boolean))] }, assess(t, opt));
    });
    return { tunnels: list, summary: summarise(list) };
  }
  function summarise(list) {
    const on = list.filter(t => t.status !== 'beside');
    return {
      verdict: on.some(t => t.level === 'danger' && t.status === 'inside') ? 'danger' : on.some(t => t.level !== 'ok') ? 'caution' : 'ok',
      total: on.length, danger: on.filter(t => t.level === 'danger').length, caution: on.filter(t => t.level === 'caution').length,
      beside: list.length - on.length, metres: on.reduce((s, t) => s + t.length, 0)
    };
  }
  // Elevation along the route, or null if the file has none. Elevation models show the mountain above a
  // tunnel, not the road in it, so tunnels are drawn as a straight line between their portals.
  function profile(points, tunnels) {
    let d = 0;
    const all = points.map((p, i) => ({ d: (d += i ? dist(points[i - 1], p) : 0), e: p[2], p }));
    const pts = all.filter(q => Number.isFinite(q.e));
    if (pts.length < 2 || pts.length < all.length * 0.8) return null;
    for (const t of tunnels.filter(t => t.status !== 'beside')) {
      const a = pts.findLastIndex(q => q.d <= t.start), b = pts.findIndex(q => q.d >= t.start + t.length);
      if (a < 0 || b < 0) continue;
      for (let i = a + 1; i < b; i++) pts[i].e = pts[a].e + (pts[b].e - pts[a].e) * (pts[i].d - pts[a].d) / (pts[b].d - pts[a].d);
    }
    // Count climbs only once they pass 5 m, so sensor noise doesn't add up.
    let up = 0, down = 0, ref = pts[0].e;
    for (const q of pts) if (Math.abs(q.e - ref) >= 5) { if (q.e > ref) up += q.e - ref; else down += ref - q.e; ref = q.e; }
    return { pts, up, down, length: d, min: pts.reduce((m, q) => Math.min(m, q.e), Infinity), max: pts.reduce((m, q) => Math.max(m, q.e), -Infinity) };
  }
  // Long straight jumps mean lost GPS signal, often a tunnel the recorded track doesn't follow.
  function longGaps(points, min) {
    let d = 0; const r = [];
    for (let i = 1; i < points.length; i++) { const l = dist(points[i - 1], points[i]); if (l > (min || 1000)) r.push({ start: d, length: l }); d += l; }
    return r;
  }
  return { dist, lineLength, resample, parseRouteFile, tunnelQueries, neighbourQueries, cleanWays, matchTunnels, assess, analyse, summarise, profile, longGaps, bikeBan, streetViewUrl };
});
