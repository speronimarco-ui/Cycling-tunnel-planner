const test = require('node:test'), assert = require('node:assert');
const C = require('../public/core.js');
// Metres east/north of a base point -> [lat, lon]
const B = [45.9, 9.2], M = 111195, P = (x, y) => [B[0] + y / M, B[1] + x / (M * Math.cos(B[0] * Math.PI / 180))];
let id = 1;
const way = (tags, ...xy) => ({ type: 'way', id: id++, tags, geometry: xy.map(([x, y]) => ({ lat: P(x, y)[0], lon: P(x, y)[1] })) });
const route = [P(0, 0), P(3000, 0)];
const road = { highway: 'secondary', maxspeed: '50' }, tun = (o) => ({ highway: 'secondary', tunnel: 'yes', maxspeed: '50', lit: 'yes', ...o });
const run = (els, o, r = route) => C.analyse(r, els, o);

test('measures a tunnel, with joining roads not confusing the portals', () => {
  const { tunnels } = run([way(road, [0, 0], [1000, 0]), way(tun(), [1000, 0], [1300, 0]), way(road, [1300, 0], [3000, 0])]);
  assert.equal(tunnels.length, 1);
  assert.equal(tunnels[0].status, 'inside');
  assert.ok(Math.abs(tunnels[0].length - 300) <= 10, tunnels[0].length);
  assert.ok(Math.abs(tunnels[0].start - 1000) <= 5);
});
test('tunnel split over several ways is one tunnel, and is too long', () => {
  const { tunnels, summary } = run([way(tun(), [1000, 0], [1400, 0]), way(tun({ lit: 'no' }), [1400, 0], [1700, 0])]);
  assert.equal(tunnels.length, 1);
  assert.ok(tunnels[0].tooLong && tunnels[0].reasons.includes('Unlit'));
  assert.equal(summary.verdict, 'danger');
});
test('a short banned section inside a longer tunnel still counts', () => {
  const { tunnels } = run([way(tun(), [1000, 0], [1400, 0]), way(tun({ bicycle: 'no' }), [1400, 0], [1430, 0])]);
  assert.equal(tunnels[0].level, 'danger');
});
test('ignores tunnels crossing the route', () => assert.equal(run([way(tun(), [1500, -300], [1500, 300])]).tunnels.length, 0));
test('riding the lakeside path next to a tunnel is a bypass', () => {
  const { tunnels, summary } = run([way(tun({ bicycle: 'no' }), [1000, 15], [2000, 15]), way({ highway: 'cycleway' }, [900, 0], [2100, 0])]);
  assert.equal(tunnels[0].status, 'beside');
  assert.equal(summary.verdict, 'ok');
});
test('too close to call is reported, never dropped', () => {
  const { tunnels, summary } = run([way(tun({ lit: 'no', highway: 'primary' }), [1000, 1], [1400, 1]), way({ highway: 'cycleway' }, [900, -2], [2100, -2])]);
  assert.equal(tunnels[0].status, 'unsure');
  assert.equal(tunnels[0].alternatives.length, 1);
  assert.equal(summary.verdict, 'caution');
});
test('sloppy recorded track 25 m off is unsure, not missed', () => assert.equal(run([way(tun(), [1000, 25], [1400, 25])]).tunnels[0].status, 'unsure'));
test('brushing past one portal is not a maybe; losing the track in a bend is', () => {
  const near = [P(0, 0), P(1000, 0), P(1100, 3), P(1200, 500), P(1200, 3000)];
  assert.equal(run([way(tun(), [1000, 20], [2000, 20])], {}, near).tunnels[0].status, 'beside');
  const bend = run([way(tun(), [1000, 0], [1100, 30], [1500, 120], [1900, 30], [2000, 0])]).tunnels;
  assert.ok(bend.length && bend.every(t => t.status !== 'beside'));
});
test('twin tubes: picks the one going our way', () => {
  const { tunnels } = run([way(tun({ oneway: 'yes', name: 'back' }), [1400, 2], [1000, 2]), way(tun({ oneway: 'yes', name: 'out' }), [1000, -6], [1400, -6])]);
  assert.equal(tunnels.length, 1);
  assert.equal(tunnels[0].name, 'out');
});
test('out-and-back reports both passes', () => assert.equal(run([way(tun(), [1000, 0], [1200, 0])], {}, [P(0, 0), P(3000, 0), P(0, 0)]).tunnels.length, 2));
test('culverts and planned roads are ignored', () => assert.equal(run([way(tun({ tunnel: 'culvert' }), [1000, 0], [1200, 0]), way(tun({ highway: 'construction' }), [1500, 0], [1700, 0])]).tunnels.length, 0));

const rate = (length, tags, o) => C.assess({ length, ways: [{ tags }] }, o);
test('risk rules', () => {
  assert.equal(rate(60, tun({ highway: 'residential' })).level, 'ok');
  assert.equal(rate(300, { highway: 'secondary', tunnel: 'yes', lit: 'no' }).level, 'caution');
  assert.equal(rate(300, { highway: 'trunk', tunnel: 'yes', lit: 'no', maxspeed: '90' }).level, 'danger');
  assert.equal(rate(140, { highway: 'primary', tunnel: 'yes', lit: 'no', maxspeed: '90' }).level, 'caution');
  assert.equal(rate(30, tun({ bicycle: 'no' })).level, 'danger');
  assert.equal(rate(30, { highway: 'motorway', tunnel: 'yes' }).level, 'danger');
  assert.equal(rate(400, { highway: 'cycleway', tunnel: 'yes', lit: 'yes' }).level, 'ok');
  assert.equal(rate(2000, { highway: 'cycleway', tunnel: 'yes', lit: 'yes' }).level, 'caution');
  assert.equal(rate(400, tun(), { maxLength: 300 }).level, 'danger');
  assert.equal(rate(800, tun({ highway: 'residential' }), { maxLength: 2000 }).level, 'caution');
  assert.deepEqual(rate(300, { highway: 'tertiary', tunnel: 'yes' }).unknown, ['lighting', 'speed limit']);
});
test('reasons with values, and one entry per kind of ban', () => {
  const ways = ['private', 'private', 'no'].map(access => ({ tags: { highway: 'service', tunnel: 'yes', access } }));
  assert.deepEqual(C.assess({ length: 600, ways }).reasons.slice(0, 3), [['No public access (access={v})', { v: 'private' }], ['No public access (access={v})', { v: 'no' }], ['Longer than your {m} m limit', { m: 500 }]]);
  assert.equal(rate(60, tun({ bicycle: 'no' })).reasons[0], 'Bicycles are banned here (bicycle=no)');
});
test('parses GPX, route-only GPX; rejects junk', () => {
  assert.deepEqual(C.parseRouteFile('<gpx><trk><name>A &amp; B</name><trkseg><trkpt lon="9" lat="45"><ele>1</ele></trkpt><trkpt lat=\'45.1\' lon=\'9.1\'/></trkseg></trk></gpx>'), { name: 'A & B', points: [[45, 9, 1], [45.1, 9.1]] });
  assert.equal(C.parseRouteFile('<rte><rtept lat="1" lon="2"/><rtept lat="1.1" lon="2"/></rte>').points.length, 2);
  assert.throws(() => C.parseRouteFile('hello'));
});
test('the lookup boxes cover every point of the route, bulges included', () => {
  const wavy = Array.from({ length: 4000 }, (_, i) => P(i * 40, 400 * Math.sin(i / 3)));
  const text = C.tunnelQueries(wavy).join(''), boxes = [...text.matchAll(/\[covered=yes\]\(([^)]+)\)/g)].map(m => m[1].split(',').map(Number));
  assert.ok(boxes.length > 20);
  for (const s of C.resample(wavy, 10)) assert.ok(boxes.some(b => s.p[0] >= b[0] && s.p[1] >= b[1] && s.p[0] <= b[2] && s.p[1] <= b[3]), String(s.p));
});
test('neighbours are only asked for around tunnels on the route', () => {
  const on = way(tun(), [1000, 0], [1200, 0]), off = way(tun(), [1000, 900], [1200, 900]);
  const q = C.neighbourQueries(route, [on, off]);
  assert.equal(q.length, 1);
  assert.ok(q[0].includes(`way(id:${on.id})`));
  assert.deepEqual(C.neighbourQueries(route, [off]), []);
});
test('Street View opens outside the portal, facing the tunnel, in both directions', () => {
  const els = [way(tun(), [1000, 0], [1200, 0])], x = v => C.dist(P(0, 0), v.p);
  const [out, back] = run(els, {}, [P(0, 0), P(3000, 0), P(0, 0)]).tunnels.map(t => t.view);
  assert.ok(Math.abs(x(out) - 980) <= 6 && out.heading === 90, JSON.stringify(out));
  assert.ok(Math.abs(x(back) - 1220) <= 6 && back.heading === 270, JSON.stringify(back));
  const atStart = run([way(tun(), [0, 0], [200, 0])]).tunnels[0].view;
  assert.equal(atStart.heading, 90);
  assert.match(C.streetViewUrl(out), /cbll=45\.9\d*,9\.2\d*&cbp=12,90,0,0,0&output=svembed$/);
});
test('elevation: tunnels are flattened, so the mountain above adds no climbing', () => {
  const pts = [[0, 100], [1000, 100], [1100, 400], [1200, 110], [3000, 200]].map(([x, e]) => [...P(x, 0), e]);
  const { tunnels } = run([way(tun(), [1000, 0], [1200, 0])], {}, pts);
  const f = C.profile(pts, tunnels);
  assert.ok(Math.abs(f.up - 100) < 1 && f.down === 0 && f.max === 200, JSON.stringify([f.up, f.down, f.max]));
  assert.equal(C.profile(route, tunnels), null);
});
