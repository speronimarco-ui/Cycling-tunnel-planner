(function () {
  'use strict';
  const C = TunnelCore, I = TunnelText, $ = id => document.getElementById(id);
  const SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
  const COLOR = { danger: '#d03b3b', caution: '#e08a00', ok: '#1f7a45', beside: '#7d8478' }, ROUTE = '#2468d6';
  const WORD = { danger: 'Avoid', caution: 'Caution', ok: 'Low risk', beside: 'Bypassed' };
  const kind = t => (t.status === 'beside' ? 'beside' : t.level);
  let current = null, job = 0, view = null, filter = null, selected = null;
  let lang, said = [];
  const T = (msg, values) => I.translate(lang, msg, values);
  const dec = n => n.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false });
  const nameOf = t => (t.name === 'Unnamed tunnel' ? T(t.name) : t.name);

  const map = L.map('map', { zoomControl: false }).setView([46, 9], 5);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap contributors' }).addTo(map);
  L.control.zoom({ position: 'topright' }).addTo(map);
  const layer = L.featureGroup().addTo(map);
  const cursor = L.circleMarker([0, 0], { radius: 7, color: '#fff', weight: 3, fillColor: ROUTE, fillOpacity: 1, interactive: false });
  const zoomed = () => $('map').classList.toggle('far', map.getZoom() < 12); // numbers only when there is room
  map.on('zoomend', zoomed); zoomed();
  new ResizeObserver(() => map.invalidateSize()).observe($('map'));
  function drawRoute(points) {
    L.polyline(points, { color: '#fff', weight: 9, opacity: 0.9, interactive: false }).addTo(layer);
    return L.polyline(points, { color: ROUTE, weight: 5, interactive: false }).addTo(layer);
  }
  function reset() {
    current = view = filter = selected = null;
    $('results').replaceChildren(); layer.clearLayers(); cursor.remove();
    $('profile').hidden = true;
    document.body.classList.remove('has-result');
  }

  function el(tag, props, ...kids) {
    const e = Object.assign(document.createElement(tag), props || {});
    e.append(...kids.filter(k => k != null));
    return e;
  }
  const link = (href, text) => el('a', { href, target: '_blank', rel: 'noopener' }, text);
  // Takes untranslated messages, so they can be shown again when the language changes.
  function status(msgs, error) { said = [].concat(msgs || []); $('status').className = error ? 'error' : ''; saySaid(); }
  function saySaid() { $('status').textContent = said.map(m => T(m.text || m, m.values)).join(' '); }
  const metres = m => (m >= 1000 ? dec(m / 1000) + ' km' : Math.round(m / 5) * 5 + ' m');
  const time = s => (s < 60 ? s + ' s' : Math.floor(s / 60) + ' min' + (s % 60 >= 5 ? ' ' + (s % 60) + ' s' : ''));

  const done = new Map(); // answered queries, so a retry only repeats the failed part
  function streetView(t) {
    $('svTitle').textContent = `${nameOf(t)}, ${km(t.start)}`;
    // A fresh frame each time keeps the browser's Back button working.
    $('svFrame').replaceChildren(el('iframe', { src: C.streetViewUrl(t.view), title: 'Street View', allowFullscreen: true }));
    $('sv').showModal();
  }
  $('sv').addEventListener('close', () => $('svFrame').replaceChildren());
  $('sv').addEventListener('click', e => { if (e.target === $('sv')) $('sv').close(); });

  async function overpass(query) {
    if (done.has(query)) return done.get(query);
    // Public servers are often briefly overloaded, so go round five times with growing pauses.
    for (const [i, url] of Array(5).fill([...SERVERS]).flat().entries()) {
      if (i && i % SERVERS.length === 0) await new Promise(r => setTimeout(r, (i / SERVERS.length) * 5000));
      try {
        const r = await fetch(url, { method: 'POST', body: new URLSearchParams({ data: query }), signal: AbortSignal.timeout(70000) });
        if (!r.ok) continue;
        const j = await r.json();
        // Overpass reports timeouts inside a 200 answer; treating that as "no tunnels" would be unsafe.
        if (j.remark && /error|timed out|out of memory/i.test(j.remark)) continue;
        if (Array.isArray(j.elements)) {
          SERVERS.unshift(...SERVERS.splice(SERVERS.indexOf(url), 1)); // start with the one that works
          done.set(query, j.elements);
          return j.elements;
        }
      } catch (e) { /* try the next server */ }
    }
    throw new Error('The OpenStreetMap servers are not answering, so this route has NOT been checked. Choose the file again in a minute.');
  }

  async function check(route) {
    const me = ++job;
    reset();
    const line = drawRoute(route.points);
    map.fitBounds(line.getBounds(), { padding: [24, 24] });
    try {
      const found = [];
      const ask = async (queries, what) => {
        for (const [i, q] of queries.entries()) {
          status(queries.length > 1 ? [what, { text: '({i} of {n})', values: { i: i + 1, n: queries.length } }] : what);
          for (const e of await overpass(q)) found.push(e);
          if (me !== job) return;
        }
      };
      await ask(C.tunnelQueries(route.points), 'Looking for tunnels…');
      if (me !== job) return;
      let partial = false;
      try { await ask(C.neighbourQueries(route.points, found), 'Checking the roads around them…'); } catch (e) { partial = true; }
      if (me !== job) return;
      current = { route, found, partial };
      status('');
      document.body.classList.add('has-result');
      $('panel').scrollTop = 0;
      render();
      map.invalidateSize();
      map.fitBounds(line.getBounds(), { padding: [24, 24] });
    } catch (e) { if (me === job) status(e.message, true); }
  }

  const wayLink = w => link('https://www.openstreetmap.org/way/' + w.id, w.tags.name || T(w.tags.highway.replace('_', ' ')));
  const km = m => 'km ' + dec(m / 1000);

  function render() {
    if (!current) return;
    const { route, found, partial } = current;
    const num = (id, d) => (+$(id).value > 0 ? +$(id).value : d);
    const { tunnels, summary: s } = C.analyse(route.points, found, { maxLength: num('maxLength', 500), speed: num('speed', 15) });
    let n = 0;
    for (const t of tunnels) if (t.status !== 'beside') t.no = ++n;
    const groups = {
      care: tunnels.filter(t => ['danger', 'caution'].includes(kind(t))), ok: tunnels.filter(t => kind(t) === 'ok'), beside: tunnels.filter(t => kind(t) === 'beside')
    };
    if (!filter || !groups[filter].length) filter = ['care', 'ok', 'beside'].find(k => groups[k].length) || 'care';
    const elevation = C.profile(route.points, tunnels);
    const keep = selected;
    selected = null;
    view = { tunnels, groups, elevation, pins: new Map(), rows: new Map() };

    layer.clearLayers();
    drawRoute(route.points);
    for (const t of tunnels) {
      const k = kind(t);
      L.polyline(t.path, { color: COLOR[k], weight: 9, dashArray: t.status === 'unsure' ? '10 12' : null }).on('click', () => select(t)).addTo(layer);
      const pin = L.marker(t.path[Math.floor(t.path.length / 2)], {
        icon: L.divIcon({ className: '', html: el('span', { className: 'pin ' + k }, t.no || ''), iconSize: [28, 28] }),
        zIndexOffset: { danger: 3000, caution: 2000, ok: 1000, beside: 0 }[k], keyboard: false
      }).on('click', () => select(t)).addTo(layer);
      pin.bindTooltip(el('span', {}, `${nameOf(t)}, ${metres(t.length)}`), { direction: 'top', offset: [0, -12] });
      view.pins.set(t, pin);
    }

    const title = s.verdict === 'danger' ? T(s.danger > 1 ? '{n} tunnels to avoid' : '1 tunnel to avoid', { n: s.danger })
      : s.verdict === 'caution' ? T('Some tunnels need a closer look')
      : s.total ? T('Only low-risk tunnels found') : T('No tunnels mapped on this route');
    const sub = s.verdict === 'danger' ? (s.caution ? T(s.caution > 1 ? 'And {n} more that need care.' : 'And 1 more that needs care.', { n: s.caution }) : T('Consider a different road.'))
      : s.total ? T('Based on OpenStreetMap data.') : T('A tunnel could still be missing from the map data.');
    const secs = tunnels.filter(t => t.status !== 'beside').reduce((a, t) => a + t.seconds, 0);
    const stat = (label, value) => el('div', {}, el('dt', {}, T(label)), el('dd', {}, value));
    const out = [
      el('h1', { className: 'route' }, route.name || T('Your route')),
      el('dl', { className: 'stats' }, stat('Distance', metres(C.lineLength(route.points))),
        elevation && stat('Uphill', Math.round(elevation.up) + ' m'), elevation && stat('Downhill', Math.round(elevation.down) + ' m'),
        stat('Tunnels', String(s.total)), stat('Total length', metres(s.metres)), stat('Time inside', secs < 60 ? secs + ' s' : Math.round(secs / 60) + ' min')),
      el('div', { className: 'verdict ' + s.verdict }, el('strong', {}, title), el('span', {}, sub))];
    const note = (...k) => out.push(el('div', { className: 'note' }, ...k));
    if (partial) note(T('The map server stopped answering halfway. Tunnels next to your route may be listed as if you ride through them, and ways around them are missing.'), ' ', el('button', { type: 'button', className: 'textlink', onclick: () => check(route) }, T('Check again')));
    const gaps = C.longGaps(route.points);
    if (gaps.length) note(T(gaps.length > 1 ? 'The route has {n} straight jumps of over 1 km (first at {km}). If this is a recorded ride, a tunnel there may be missed.' : 'The route has 1 straight jump of over 1 km (at {km}). If this is a recorded ride, a tunnel there may be missed.', { n: gaps.length, km: km(gaps[0].start) }));

    if (tunnels.length) {
      const chip = (k, label) => el('button', { type: 'button', className: 'chip', ariaPressed: String(filter === k), disabled: !groups[k].length, onclick: () => { filter = k; list(); } }, `${T(label)} ${groups[k].length}`);
      view.chips = { care: chip('care', 'Need care'), ok: chip('ok', 'Low risk'), beside: chip('beside', 'chip.bypassed') };
      out.push(el('div', { className: 'chips', role: 'group', ariaLabel: T('Show tunnels') }, ...Object.values(view.chips)), (view.list = el('ol', { className: 'tunnels' })));
    }
    $('results').replaceChildren(...out);
    if (tunnels.length) list();
    $('profile').hidden = !elevation;
    drawProfile();
    const again = keep && tunnels.find(t => t.start === keep.start);
    if (again) select(again, true);
  }

  function list() {
    for (const [k, c] of Object.entries(view.chips)) c.ariaPressed = String(k === filter);
    view.rows.clear();
    view.list.replaceChildren(...view.groups[filter].map(t => {
      const k = kind(t), more = el('div', { className: 'more', hidden: true });
      const brief = k === 'beside' ? T('Your route goes around it') : t.reasons.map(r => T(r)).join(', ') || T('Nothing unusual recorded');
      const row = el('button', { type: 'button', className: 'row-btn', ariaExpanded: 'false', onclick: () => (selected === t ? select(null) : select(t)) },
        el('span', { className: `badge ${k}${t.status === 'unsure' ? ' unsure' : ''}` }, t.no || ''),
        el('span', { className: 'main' }, el('span', { className: 'name' }, nameOf(t)), el('span', { className: 'muted' }, `${km(t.start)} · ${metres(t.length)} · ${time(t.seconds)}`), el('span', { className: 'muted brief' }, brief)),
        el('span', { className: 'tag ' + k }, T(WORD[k])));
      if (t.status === 'unsure') more.append(el('p', {}, T('Your route runs so close to another way that it may not enter this tunnel. Check the map.')));
      if (k !== 'beside') {
        if (t.reasons.length) more.append(el('ul', {}, ...t.reasons.map(r => el('li', {}, T(r)))));
        if (t.refs.length) more.append(el('p', { className: 'muted' }, T('Road {refs}', { refs: t.refs.join(', ') })));
        if (t.unknown.length) more.append(el('p', { className: 'muted' }, T('Not recorded in the map data: {list}', { list: t.unknown.map(u => T(u)).join(', ') })));
        if (t.alternatives.length) more.append(el('p', { className: 'tip' }, T('Another way runs alongside and may avoid the tunnel:'), ' ', wayLink(t.alternatives[0])));
      }
      more.append(el('div', { className: 'actions' }, el('button', { type: 'button', className: 'secondary', onclick: () => streetView(t) }, T('Street View at the entrance')), link('https://www.openstreetmap.org/way/' + t.ways[0].id, T('Map data'))));
      view.rows.set(t, { row, more });
      return el('li', {}, row, more);
    }));
    if (selected && view.rows.has(selected)) toggle(selected, true);
  }
  function toggle(t, on) {
    const r = view.rows.get(t);
    if (r) { r.row.ariaExpanded = String(on); r.more.hidden = !on; }
    const pin = view.pins.get(t).getElement();
    if (pin) pin.firstChild.classList.toggle('on', on);
  }
  function select(t, quiet) {
    if (selected) toggle(selected, false);
    selected = t;
    if (t) {
      const g = Object.keys(view.groups).find(k => view.groups[k].includes(t));
      if (g !== filter) { filter = g; list(); }
      toggle(t, true);
      if (!quiet) {
        map.fitBounds(L.latLngBounds(t.path), { maxZoom: 16, padding: [50, 50] });
        view.rows.get(t).row.scrollIntoView({ block: 'nearest' });
      }
    }
    drawProfile();
  }

  // ---------- elevation profile ----------
  const svg = (tag, attrs) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const niceStep = (range, n) => { const raw = range / n, p = 10 ** Math.floor(Math.log10(raw)); return [1, 2, 5, 10].map(m => m * p).find(v => v >= raw); };
  let scale = null;
  function drawProfile() {
    const f = view && view.elevation, box = $('chart');
    if (!f || !box.clientWidth) return;
    const W = box.clientWidth, H = box.clientHeight, m = { l: 48, r: 14, t: 10, b: 22 };
    const pad = Math.max(10, (f.max - f.min) * 0.08), lo = f.min - pad, hi = f.max + pad;
    const x = d => m.l + (d / f.length) * (W - m.l - m.r), y = e => H - m.b - ((e - lo) / (hi - lo)) * (H - m.t - m.b), base = H - m.b;
    const root = svg('svg', { width: W, height: H, role: 'img', 'aria-label': T('Elevation from {min} to {max} metres. The tunnels are listed in the panel.', { min: Math.round(f.min), max: Math.round(f.max) }) });
    const text = (s, a) => { const e = svg('text', a); e.textContent = s; root.append(e); };
    const ys = niceStep(hi - lo, 3), xs = niceStep(f.length / 1000, Math.max(2, W / 130));
    for (let e = Math.ceil(lo / ys) * ys; e <= hi; e += ys) { root.append(svg('line', { x1: m.l, x2: W - m.r, y1: y(e), y2: y(e), class: 'grid' })); text(Math.round(e) + ' m', { x: m.l - 6, y: y(e) + 4, 'text-anchor': 'end' }); }
    for (let k = 0; k * 1000 <= f.length; k += xs) text(k.toLocaleString(lang, { maximumFractionDigits: 1, useGrouping: false }) + (k ? '' : ' km'), { x: x(k * 1000), y: H - 6, 'text-anchor': k ? 'middle' : 'start' });
    const line = f.pts.map((q, i) => (i ? 'L' : 'M') + x(q.d).toFixed(1) + ',' + y(q.e).toFixed(1)).join('');
    const area = `${line}L${x(f.pts[f.pts.length - 1].d)},${base}L${x(f.pts[0].d)},${base}Z`;
    const clip = svg('clipPath', { id: 'under' });
    clip.append(svg('path', { d: area }));
    const bands = svg('g', { 'clip-path': 'url(#under)' });
    for (const k of ['ok', 'caution', 'danger']) for (const t of view.tunnels) if (kind(t) === k) {
      const w = Math.max(3, x(t.length) - x(0)), at = x(t.start + t.length / 2) - w / 2; // at least 3 px, or short tunnels vanish
      bands.append(svg('rect', { x: at, y: 0, width: w, height: H, class: 'band ' + k + (selected && selected !== t ? ' dim' : '') }));
    }
    root.append(clip, svg('path', { d: area, class: 'area' }), bands, svg('path', { d: line, class: 'line' }), svg('line', { class: 'cross', y1: m.t, y2: base, visibility: 'hidden' }));
    box.replaceChildren(root);
    scale = { m, W, x, f, cross: root.lastChild };
  }
  function nearest(ev) {
    const { m, W, f } = scale, px = ev.clientX - $('chart').getBoundingClientRect().left;
    const d = Math.max(0, Math.min(1, (px - m.l) / (W - m.l - m.r))) * f.length;
    let a = 0, b = f.pts.length - 1;
    while (b - a > 1) { const c = (a + b) >> 1; if (f.pts[c].d <= d) a = c; else b = c; }
    const A = f.pts[a], B = f.pts[b], u = Math.max(0, Math.min(1, (d - A.d) / (B.d - A.d || 1))), mix = (p, q) => p + (q - p) * u;
    const reach = (8 / (W - m.l - m.r)) * f.length, off = t => Math.max(0, t.start - d, d - t.start - t.length);
    const t = view.tunnels.filter(t => t.status !== 'beside' && off(t) <= reach).sort((p, q) => off(p) - off(q))[0];
    return { d, e: mix(A.e, B.e), p: [mix(A.p[0], B.p[0]), mix(A.p[1], B.p[1])], t };
  }
  $('chart').addEventListener('pointermove', ev => {
    if (!scale || !view) return;
    const h = nearest(ev), X = scale.x(h.d), tip = $('tip');
    scale.cross.setAttribute('x1', X); scale.cross.setAttribute('x2', X); scale.cross.setAttribute('visibility', 'visible');
    tip.replaceChildren(T('{e} m at {km}', { e: Math.round(h.e), km: km(h.d) }));
    if (h.t) tip.append(el('span', {}, `${nameOf(h.t)}, ${metres(h.t.length)} (${T(WORD[kind(h.t)])})`));
    tip.hidden = false;
    tip.style.left = Math.max(0, Math.min(scale.W - tip.offsetWidth, X - tip.offsetWidth / 2)) + 'px';
    cursor.setLatLng(h.p).addTo(map);
  });
  const leave = () => { $('tip').hidden = true; cursor.remove(); if (scale) scale.cross.setAttribute('visibility', 'hidden'); };
  $('chart').addEventListener('pointerleave', leave);
  $('chart').addEventListener('pointercancel', leave);
  $('chart').addEventListener('click', ev => { if (scale && view) { const h = nearest(ev); if (h.t) select(h.t); } });
  new ResizeObserver(drawProfile).observe($('chart'));
  $('again').addEventListener('click', () => { job++; reset(); status(''); $('file').focus(); });

  async function openFile(f) {
    if (!f) return;
    job++; reset();
    try { const r = C.parseRouteFile(await f.text()); r.name = r.name || f.name; await check(r); } catch (e) { status(e.message, true); }
  }

  $('file').addEventListener('change', e => { openFile(e.target.files[0]); e.target.value = ''; });
  addEventListener('dragover', e => { e.preventDefault(); document.body.classList.add('drag'); });
  addEventListener('dragleave', e => { if (!e.relatedTarget) document.body.classList.remove('drag'); });
  addEventListener('drop', e => { e.preventDefault(); document.body.classList.remove('drag'); openFile(e.dataTransfer.files[0]); });
  for (const id of ['maxLength', 'speed']) $(id).addEventListener('input', render);

  // ---------- language ----------
  const fixed = [...document.querySelectorAll('[data-t]')].map(e => [e, e.textContent]);
  function setLang(l) {
    lang = l;
    document.documentElement.lang = $('lang').value = l;
    $('langCode').textContent = l.toUpperCase();
    for (const [e, text] of fixed) e.textContent = T(text);
    for (const e of document.querySelectorAll('[data-label]')) e.ariaLabel = T(e.dataset.label);
    for (const [c, text] of [['in', 'Zoom in'], ['out', 'Zoom out']]) { const b = document.querySelector('.leaflet-control-zoom-' + c); b.title = b.ariaLabel = T(text); }
    saySaid();
    const at = $('panel').scrollTop;
    render();
    $('panel').scrollTop = at;
  }
  let saved = null;
  try { saved = localStorage.getItem('lang'); } catch (e) { /* storage may be blocked */ }
  $('lang').append(...Object.entries(I.LANGS).map(([value, text]) => el('option', { value, lang: value }, text)));
  $('lang').addEventListener('change', e => { setLang(e.target.value); try { localStorage.setItem('lang', lang); } catch (err) { /* not remembered */ } });
  setLang(I.choose([saved, ...navigator.languages]));
})();
