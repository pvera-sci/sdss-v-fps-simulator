// "Follow a photon": one continuous flight from a quasar or a red giant to a line in the spectrum (three.js).
// Units: meters near the telescope, y up. Distances in space and the size of the Earth are compressed so that the
// whole trip fits in one scene: this is a picture of the route, not a scale model. The page draws this canvas into
// its own canvas and adds the captions.
import * as THREE from 'three';

const VW = 1600, VH = 900, TILT = 20 * Math.PI / 180, RE = 40000, DS = 600000;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function glowTex(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, inner); g.addColorStop(.25, outer); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function earthTex() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#0b1c3a'; x.fillRect(0, 0, 2048, 1024);
  const M = window.NEMAP || [];
  for (const [f, p] of M) {
    x.beginPath(); for (let i = 0; i < p.length; i += 2) { const X = (p[i] / 5 + 180) / 360 * 2048, Y = (90 - p[i + 1] / 5) / 180 * 1024; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.closePath();
    x.fillStyle = f == 2 ? '#3f9a6b' : '#27504a'; x.fill(); x.strokeStyle = f == 2 ? '#8fe0b0' : '#4f8a7e'; x.lineWidth = 1.2; x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function starTex() { // granulated surface of a red giant (drawing)
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#ff7a3c'; x.fillRect(0, 0, 512, 256);
  let h = 7; const r = () => (h = h * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() < .5 ? '255,200,120' : '190,50,20'},${.08 + r() * .14})`; x.beginPath(); x.arc(r() * 512, r() * 256, 4 + r() * 16, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function diskTex() { // accretion disk: hot and blue-white inside, orange outside (drawing)
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  const g = x.createRadialGradient(256, 256, 18, 256, 256, 256); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.06, 'rgba(235,240,255,1)'); g.addColorStop(.25, 'rgba(255,214,150,.9)'); g.addColorStop(.6, 'rgba(255,120,50,.45)'); g.addColorStop(1, 'rgba(120,30,10,0)');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  let h = 11; const r = () => (h = h * 16807 % 2147483647) / 2147483647; x.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(0,0,0,${.1 + r() * .25})`; x.lineWidth = 1 + r() * 3; x.beginPath(); const R = 30 + r() * 220, a = r() * 7; x.arc(256, 256, R, a, a + .6 + r() * 2.2); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function make() {
  const cv = document.createElement('canvas'); cv.width = VW; cv.height = VH;
  const R = new THREE.WebGLRenderer({canvas: cv, antialias: true, alpha: false, logarithmicDepthBuffer: true, powerPreference: 'high-performance'});
  R.setPixelRatio(1); R.setSize(VW, VH, false); R.setClearColor(0x03050b, 1); R.outputColorSpace = THREE.SRGBColorSpace;
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, VW / VH, .05, 6e6);
  S.add(new THREE.AmbientLight(0x8fa0c8, .55));
  const moon = new THREE.DirectionalLight(0xdfe8ff, 1.5); moon.position.set(-1, .55, -.7); S.add(moon);
  const inLamp = new THREE.PointLight(0xff5a4a, 55, 40, 1.6); inLamp.position.set(-4, 7, 5); S.add(inLamp);
  const lowLamp = new THREE.PointLight(0xfff0d8, 40, 30, 1.6); lowLamp.position.set(0, -1.2, 3); S.add(lowLamp);
  const glow = glowTex('rgba(255,255,255,1)', 'rgba(255,255,255,.35)');
  const lam = (c, o = {}) => new THREE.MeshLambertMaterial({color: c, ...o});
  const std = (c, m, r, o = {}) => new THREE.MeshStandardMaterial({color: c, metalness: m, roughness: r, ...o});
  const fades = []; // materials of the covers that open up when the photon goes inside
  const fade = (m, grp) => { m.transparent = true; m.depthWrite = false; m.userData.g = grp; fades.push(m); return m; };

  // telescope frame: u = optical axis (points at the source), ex and ez across it
  const u = V(Math.sin(TILT), Math.cos(TILT), 0), ex = V(Math.cos(TILT), -Math.sin(TILT), 0), ez = V(0, 0, 1), PIV = V(0, 6, 0);
  const LMCP = V(0, 0, 0);
  const tube = new THREE.Group(); tube.position.copy(PIV); tube.rotation.z = -TILT; S.add(tube);
  const TL = (x, y, z) => V(x, y, z).applyAxisAngle(ez, -TILT).add(PIV); // tube coordinates to world

  // ---- Earth, mountain, building, dome
  const earth = new THREE.Mesh(new THREE.SphereGeometry(RE, 96, 64), new THREE.MeshLambertMaterial({map: earthTex(), emissive: 0xffffff, emissiveIntensity: .32}));
  earth.material.emissiveMap = earth.material.map;
  { const la = -29.01 * Math.PI / 180, lo = -70.69 * Math.PI / 180, site = V(Math.cos(lo) * Math.cos(la), Math.sin(la), -Math.sin(lo) * Math.cos(la));
    earth.quaternion.setFromUnitVectors(site, V(0, 1, 0)); const spin = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), 2.3); earth.quaternion.premultiply(spin); }
  const NORTH = V(0, 1, 0).applyQuaternion(earth.quaternion).setY(0).normalize();
  earth.position.set(0, -500 - RE, 0); S.add(earth);
  const air = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.025, 64, 48), new THREE.MeshBasicMaterial({color: 0x4f8cff, transparent: true, opacity: .13, side: THREE.BackSide, depthWrite: false})); air.position.copy(earth.position); S.add(air);
  const mount = new THREE.Mesh(new THREE.CylinderGeometry(70, 1700, 600, 40, 9), new THREE.MeshLambertMaterial({vertexColors: true, flatShading: true})); mount.position.y = -305; S.add(mount);
  { const g = mount.geometry.attributes.position; let h = 3; const r = () => (h = h * 16807 % 2147483647) / 2147483647; for (let i = 0; i < g.count; i++) { const y = g.getY(i); if (y < 290) { const k = 1 + (r() - .5) * .3; g.setX(i, g.getX(i) * k); g.setZ(i, g.getZ(i) * k); g.setY(i, y + (r() - .5) * 60); } } const c = []; for (let i = 0; i < g.count; i++) { const f = (g.getY(i) + 300) / 600, w = .8 + r() * .3; c.push((.3 + .32 * f) * w, (.25 + .27 * f) * w, (.2 + .22 * f) * w); } mount.geometry.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); mount.geometry = mount.geometry.toNonIndexed(); mount.geometry.computeVertexNormals(); }
  const white = lam(0xe9edf2, {side: THREE.DoubleSide}), wallM = fade(lam(0xdfe4ea, {side: THREE.DoubleSide}), 'dome'), domeM = fade(lam(0xf2f4f7, {side: THREE.DoubleSide}), 'dome');
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 9, 48, 1, true), wallM); wall.position.y = -.5; S.add(wall);
  const SLIT = .95, dome = new THREE.Mesh(new THREE.SphereGeometry(11, 48, 24, Math.PI + SLIT / 2, 2 * Math.PI - SLIT, 0, Math.PI / 2), domeM); dome.position.y = 4; S.add(dome);
  { const cream = lam(0xe6dccf), walk = new THREE.Mesh(new THREE.RingGeometry(11, 12.6, 48), lam(0xb9b2a6, {side: THREE.DoubleSide})); walk.rotation.x = -Math.PI / 2; walk.position.y = -.05; S.add(walk);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(12.6, .05, 6, 64), lam(0xd8d8d8)); rail.rotation.x = Math.PI / 2; rail.position.y = 1; S.add(rail);
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(12.6, 12.6, 5, 48, 1, true), cream); skirt.position.y = -2.55; S.add(skirt);
    const annex = new THREE.Mesh(new THREE.BoxGeometry(13, 8, 11), cream); annex.position.set(-16.5, -1, 0); S.add(annex);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), new THREE.MeshBasicMaterial({color: 0xff9a3c})); door.position.set(-16.5, -3.8, 5.52); S.add(door);
    const dl = new THREE.PointLight(0xff9a3c, 30, 25, 1.8); dl.position.set(-16.5, -3.5, 7); S.add(dl); }
  const floor = new THREE.Mesh(new THREE.CircleGeometry(11, 48), lam(0x6d7480, {side: THREE.DoubleSide})); floor.rotation.x = -Math.PI / 2; S.add(floor);
  const low = new THREE.Mesh(new THREE.CircleGeometry(11, 48), lam(0x4d525c)); low.rotation.x = -Math.PI / 2; low.position.y = -4.98; S.add(low);
  // fork mount and pier (simplified drawing of the du Pont mount: light blue fork, yellow tube)
  const blue = fade(lam(0x86b9dd), 'fork'); blue.depthWrite = true;
  for (const s of [-1, 1]) { const a = new THREE.Mesh(new THREE.BoxGeometry(1, 5.2, .55), blue); a.position.set(0, 3.9, s * 2.05); S.add(a); }
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 4.65), blue); base.position.set(0, .65, 0); S.add(base);

  // ---- telescope tube (tube coordinates: primary mirror at y = 0, light arrives along -y)
  const yellow = lam(0xe8b923), mir = std(0xdfe7f2, 1, .08, {envMapIntensity: 1, emissive: 0x30415e, emissiveIntensity: .5, side: THREE.DoubleSide});
  const m1 = new THREE.Mesh(new THREE.LatheGeometry([...Array(13)].map((_, i) => { const r = .3 + i * .95 / 12; return new THREE.Vector2(r, r * r * .05); }), 64), mir); tube.add(m1);
  const cellM = lam(0xe8c53a), cell = new THREE.Mesh(new THREE.LatheGeometry([[.3, -.02], [.3, -.4], [1.42, -.4], [1.42, .25], [1.3, .25], [1.3, 0]].map(p => new THREE.Vector2(p[0], p[1])), 64), cellM); cell.material.side = THREE.DoubleSide; tube.add(cell);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, .26, 64, 1, true), lam(0xe8b923, {side: THREE.DoubleSide})); ring.position.y = 4.1; tube.add(ring);
  for (const y of [4.23, 3.97]) { const f = new THREE.Mesh(new THREE.RingGeometry(1.24, 1.5, 64), lam(y > 4 ? 0x15171b : 0xe8b923, {side: THREE.DoubleSide})); f.rotation.x = -Math.PI / 2; f.position.y = y; tube.add(f); }
  // the primary sits in a large yellow box; a black baffle tube rises from its center (as in Pablo's photos)
  for (let k = 0; k < 4; k++) { const w = new THREE.Mesh(new THREE.BoxGeometry(3.0, .75, .06), cellM); const a = k * Math.PI / 2; w.position.set(1.47 * Math.sin(a), -.05, 1.47 * Math.cos(a)); w.rotation.y = a; tube.add(w); }
  const baf = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, 1.3, 32, 1, true), new THREE.MeshLambertMaterial({color: 0x101216, side: THREE.DoubleSide, transparent: true, opacity: .5, depthWrite: false})); baf.position.y = .7; tube.add(baf);
  for (let k = 0; k < 8; k++) { const a0 = k * Math.PI / 4, a1 = a0 + (k % 2 ? -1 : 1) * Math.PI / 4, A = V(1.42 * Math.cos(a0), .25, 1.42 * Math.sin(a0)), B = V(1.42 * Math.cos(a1), 4.1, 1.42 * Math.sin(a1)), m = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, A.distanceTo(B), 8), yellow); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); tube.add(m); }
  const m2h = new THREE.Mesh(new THREE.CylinderGeometry(.44, .44, .95, 32), lam(0x17191d)); m2h.position.y = 4.16; tube.add(m2h);
  const m2 = new THREE.Mesh(new THREE.SphereGeometry(1.6, 32, 12, 0, 7, Math.PI - .26, .26), mir); m2.position.y = 3.7 + 1.6 * Math.cos(.26); tube.add(m2);
  for (let k = 0; k < 4; k++) { const v = new THREE.Mesh(new THREE.BoxGeometry(1.0, .34, .03), lam(0x17191d)); const a = k * Math.PI / 2 + Math.PI / 4; v.position.set(.93 * Math.cos(a), 4.08, .93 * Math.sin(a)); v.rotation.y = -a; tube.add(v); }
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(.33, .33, .05, 40), new THREE.MeshStandardMaterial({color: 0x9fd0ff, transparent: true, opacity: .28, roughness: .05, metalness: 0, depthWrite: false})); lens.position.y = -.58; tube.add(lens);
  // FPS at the Cassegrain focus, with BOSS mounted next to it
  const fpsM = fade(std(0x23262d, .5, .5, {side: THREE.DoubleSide}), 'fps');
  const fps = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 1.25, 40, 1, true), fpsM); fps.position.y = -1.03; tube.add(fps);
  const fpsCap = new THREE.Mesh(new THREE.RingGeometry(.3, .5, 40), fpsM); fpsCap.rotation.x = -Math.PI / 2; fpsCap.position.y = -.405; tube.add(fpsCap);
  const fpsBot = new THREE.Mesh(new THREE.CircleGeometry(.5, 40), fpsM); fpsBot.rotation.x = Math.PI / 2; fpsBot.position.y = -1.655; tube.add(fpsBot);
  const PY = -.95, HT = .092, plate = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .02, 6), std(0x0c0d10, .6, .5)); plate.position.y = PY - .01; plate.rotation.y = Math.PI / 6; tube.add(plate);
  // robots: real pitch (22.4 mm) and height; simplified shapes
  const P = .0224, pos = []; for (let q = -13; q <= 13; q++) for (let r = -13; r <= 13; r++) { if (Math.abs(q + r) > 13) continue; pos.push([P * (q + r / 2), P * r * Math.sqrt(3) / 2]); }
  const n = pos.length, body = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0055, .0065, .055, 10), std(0x15171c, .5, .45), n), arm = new THREE.InstancedMesh(new THREE.BoxGeometry(.017, .005, .0045), std(0x0b0c0f, .4, .5), n), fer = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0019, .0019, .03, 8), std(0x9aa0aa, .8, .35), n), tip = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0021, .0021, .005, 10), new THREE.MeshBasicMaterial({color: 0xffffff}), n);
  const mt = new THREE.Matrix4(), q4 = new THREE.Quaternion(), one = V(1, 1, 1), colr = new THREE.Color(); let hh = 5; const rnd = () => (hh = hh * 16807 % 2147483647) / 2147483647;
  let hero = 0, best = 9; pos.forEach((p, i) => { const d = Math.hypot(p[0] - .09, p[1] - .055); if (d < best) { best = d; hero = i; } });
  const tips = pos.map((p, i) => { const a = i == hero ? .6 : rnd() * 6.28, l = .012; return [p[0] + l * Math.cos(a), p[1] + l * Math.sin(a), a]; });
  pos.forEach((p, i) => { const t = tips[i]; body.setMatrixAt(i, mt.compose(V(p[0], PY + .0275, p[1]), q4.identity(), one)); arm.setMatrixAt(i, mt.compose(V((p[0] + t[0]) / 2, PY + HT - .028, (p[1] + t[1]) / 2), q4.setFromAxisAngle(V(0, 1, 0), -t[2]), one)); fer.setMatrixAt(i, mt.compose(V(t[0], PY + HT - .019, t[1]), q4.identity(), one)); tip.setMatrixAt(i, mt.compose(V(t[0], PY + HT - .0025, t[1]), q4.identity(), one)); tip.setColorAt(i, colr.set(i == hero ? 0xffffff : rnd() < .6 ? 0x2f6fdb : 0xe2403f).multiplyScalar(i == hero ? 1 : .8)); });
  tube.add(body, arm, fer, tip);
  const F = V(tips[hero][0], PY + HT, tips[hero][1]); // where the fiber of our robot waits

  // ---- spectrograph (schematic): slit, collimator mirror, grating, detector
  function spectro(scale, cols) {
    const g = new THREE.Group(), pts = {S: V(-.22, -.12, 0), C: V(.22, -.12, 0), G: V(-.08, .02, 0)}, D = cols.map((_, k) => V(.215, .2 + (k - (cols.length - 1) / 2) * .022, 0));
    const add = (geo, m, p, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.copy(p); o.rotation.z = rz; g.add(o); return o; };
    add(new THREE.BoxGeometry(.012, .05, .05), std(0x8c94a3, .8, .3), pts.S);
    add(new THREE.CylinderGeometry(.07, .07, .012, 32), mir, pts.C, Math.PI / 2);
    add(new THREE.BoxGeometry(.012, .11, .1), std(0x7ad0c2, .2, .2, {emissive: 0x1e5a52, emissiveIntensity: .6}), pts.G, .5);
    add(new THREE.BoxGeometry(.012, .2, .1), std(0x0e1016, .3, .6), V(.225, .2, 0));
    const lp = [], lc = [], line = (a, b, c, o) => { lp.push(a.x, a.y, a.z, b.x, b.y, b.z); for (let i = 0; i < 2; i++) lc.push(c.r * o, c.g * o, c.b * o); }, wcol = new THREE.Color(0xfff2d0);
    for (const dy of [-.04, 0, .04]) { line(pts.S, pts.C.clone().add(V(0, dy, 0)), wcol, .5); line(pts.C.clone().add(V(0, dy, 0)), pts.G.clone().add(V(0, dy * .9, 0)), wcol, .5); }
    cols.forEach((c, k) => line(pts.G, D[k], new THREE.Color(c), .9));
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3));
    const rays = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false})); g.add(rays);
    g.scale.setScalar(scale); return {g, pts, D, rays};
  }
  const RB = ['#7a5cff', '#3d8bff', '#3fd6c0', '#7ddc4a', '#ffd84a', '#ff9a3c', '#ff4a3c'], IR = ['#ffd9a0', '#ffc070', '#ffa650', '#ff8c3c', '#f26a30', '#d94a28', '#b83220'];
  const boss = spectro(1, RB); boss.g.position.set(.85, -.95, 0); tube.add(boss.g);
  const bossM = fade(std(0x14161b, .4, .5, {side: THREE.DoubleSide}), 'boss'), bossBox = new THREE.Mesh(new THREE.BoxGeometry(.6, .62, .5), bossM); bossBox.position.copy(boss.g.position).add(V(0, .04, 0)); tube.add(bossBox);
  const apo = spectro(3, IR); apo.g.position.set(-6, -3, 3); apo.g.rotation.y = Math.PI; S.add(apo.g);
  const apoM = fade(std(0xb9c0c9, .9, .3, {side: THREE.DoubleSide}), 'apo'), apoTank = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 2.3, 40), apoM); apoTank.rotation.z = Math.PI / 2; apoTank.position.set(-6, -2.9, 3); S.add(apoTank);
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.2, 1.1, 1.6), lam(0x3b4049)); l.position.set(-6 + s * .8, -4.45, 3); S.add(l); }
  tube.updateMatrixWorld(true); S.updateMatrixWorld(true);
  const W = (o, v) => o.localToWorld(v.clone());

  // ---- the route of the photon
  const PHI = 2.5, P0 = TL(Math.cos(PHI), .05, Math.sin(PHI)), Q0 = TL(.33 * Math.cos(PHI), 3.67, .33 * Math.sin(PHI)), A = TL(Math.cos(PHI), 4.4, Math.sin(PHI)), Fw = TL(F.x, F.y, F.z);
  const SRC = A.clone().addScaledVector(u, DS);
  const fibB = new THREE.CatmullRomCurve3([TL(F.x, PY - .02, F.z), TL(F.x, -1.2, F.z), TL(.2, -1.45, .1), TL(.42, -1.55, .12), TL(.6, -1.4, .05), W(boss.g, V(-.3, -.2, 0)), W(boss.g, boss.pts.S)], false, 'centripetal');
  const GC = TL(0, -1.7, 0), fibA = new THREE.CatmullRomCurve3([TL(F.x, PY - .02, F.z), TL(F.x * .5, -1.3, F.z * .5), GC, GC.clone().add(V(.6, -1.3, .5)), V(2.4, .6, 1.6), V(3.6, .05, 2.4), V(3.6, -1.6, 2.6), V(1, -3.9, 3), V(-3, -3.9, 3), W(apo.g, V(-.4, -.16, 0)), W(apo.g, apo.pts.S)], false, 'centripetal');
  const tubeMesh = (c, col, r) => { const m = new THREE.Mesh(new THREE.TubeGeometry(c, 200, r, 6), new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: .9})); S.add(m); return m; };
  const fbB = tubeMesh(fibB, 0x2f6fdb, .006), fbA = tubeMesh(fibA, 0xe2403f, .012);
  const gcM = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .12, 20), std(0x9aa3b0, .8, .35)); gcM.position.set(0, -1.72, 0); tube.add(gcM);
  const RK = [[0, DS], [3, DS], [5, DS - 22000], [9, 4.6e5], [17, 1.15e5], [20.5, 2.2e4], [23.5, 2600], [26, 300], [28.5, 34], [31, 0]];
  const kt = k => k.t ?? k[0], key = (K, t) => { let i = 0; while (i < K.length - 2 && t > kt(K[i + 1])) i++; const a = K[i], b = K[i + 1]; return [a, b, Math.min(1, Math.max(0, (t - kt(a)) / (kt(b) - kt(a))))]; };
  const sm = e => e * e * (3 - 2 * e);
  function rOf(t) { const [a, b, e] = key(RK, t); return Math.exp(Math.log(a[1] + 6) + (Math.log(b[1] + 6) - Math.log(a[1] + 6)) * e) - 6; }
  function where(kind, t) {
    const sp = kind == 'star' ? apo : boss, sg = sp.g, fb = kind == 'star' ? fibA : fibB, lp = (a, b, e) => a.clone().lerp(b, sm(Math.min(1, Math.max(0, e))));
    if (t < 31) return A.clone().addScaledVector(u, Math.max(0, rOf(t)));
    if (t < 34) return lp(A, P0, (t - 31) / 3); if (t < 37) return lp(P0, Q0, (t - 34) / 3); if (t < 41) return lp(Q0, Fw, (t - 37) / 4);
    if (t < 43) return Fw.clone(); if (t < 45) return lp(Fw, fb.getPoint(0), (t - 43) / 2);
    if (t < 54) return fb.getPointAt(sm((t - 45) / 9));
    const s = W(sg, sp.pts.S), c = W(sg, sp.pts.C), g = W(sg, sp.pts.G), d = W(sg, sp.D[kind == 'star' ? 3 : 6]);
    if (t < 55.5) return lp(s, c, (t - 54) / 1.5); if (t < 57) return lp(c, g, (t - 55.5) / 1.5); return lp(g, d, (t - 57) / 2);
  }
  // camera: where it sits relative to the photon (direction, distance) and how much it looks at a fixed point instead
  const B = (a, b, c) => V(0, 0, 0).addScaledVector(ex, a).addScaledVector(u, b).addScaledVector(ez, c).normalize(), mid = TL(0, 1.0, 0), fpc = TL(0, -.9, 0);
  const CK = kind => { const sg = (kind == 'star' ? apo : boss).g, sc = kind == 'star' ? 3 : 1, cen = W(sg, V(.03, -.07, 0)), side = kind == 'star' ? V(.15, .25, -1).normalize() : V(.1, .2, 1).normalize();
    return [
      {t: 0, d: B(.5, -.75, .45), r: 52000, p: SRC, w: 1}, {t: 3, d: B(.6, -.6, .5), r: 40000, p: SRC, w: 1}, {t: 6, d: B(.35, -1, .2), r: 9000, p: SRC, w: .5},
      ...(kind == 'star' ? [{t: 7.5, d: B(.5, -1, .3), r: 90000, p: LMCP, w: .85}, {t: 10, d: B(1, -.2, .3), r: 9000, p: SRC, w: 0}] : [{t: 9, d: B(1, -.1, .3), r: 2600, p: SRC, w: 0}]), {t: 12, d: B(.3, 1, .15), r: 2200}, {t: 17, d: B(.22, 1, .12), r: 3000}, {t: 20.5, d: B(.25, 1, .15), r: 900},
      {t: 23.5, d: B(.35, 1, .3), r: 260}, {t: 26, d: B(.5, 1, .5), r: 70, p: mid, w: .4}, {t: 28.5, d: B(.9, .8, .7), r: 30, p: mid, w: .6}, {t: 31, d: B(1, .45, .45), r: 9.5, p: mid, w: 1},
      {t: 34, d: B(1, .1, .6), r: 10.2, p: mid, w: 1}, {t: 37, d: B(1, .0, .3), r: 9, p: mid, w: 1}, {t: 39.5, d: B(1, .5, .5), r: 2.4, p: fpc, w: .5},
      {t: 41.5, d: B(.5, .75, .6), r: .5}, {t: 43.5, d: B(.5, .5, .7), r: .16}, {t: 45.5, d: B(.6, .1, .8), r: .6},
      ...(kind == 'star' ? [{t: 47.5, d: V(.6, .2, .8).normalize(), r: 5}, {t: 50, d: V(.5, .5, .7).normalize(), r: 4.5}, {t: 52.5, d: V(.3, .35, -1).normalize(), r: 4}] : [{t: 49, d: B(.3, -.15, 1), r: 1.5}, {t: 52.5, d: B(.2, .1, 1), r: 1.5}]),
      {t: 54.5, d: side, r: 1.15 * sc, p: cen, w: 1}, {t: 59, d: side, r: 1.05 * sc, p: cen, w: 1}, {t: 70, d: side, r: .95 * sc, p: cen, w: 1}]; };
  const CKS = {quasar: CK('quasar'), star: CK('star')};

  // ---- the photon, the ray bundle, the sky and the sources
  const phot = new THREE.Sprite(new THREE.SpriteMaterial({map: glow, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true})); phot.renderOrder = 10; S.add(phot);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex('rgba(255,255,255,1)', 'rgba(255,255,255,.9)'), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true})); core.renderOrder = 11; S.add(core);
  const trG = new THREE.BufferGeometry(); trG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(60 * 3), 3)); trG.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(60 * 3), 3));
  const trail = new THREE.Line(trG, new THREE.LineBasicMaterial({vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false})); trail.frustumCulled = false; trail.renderOrder = 9; S.add(trail);
  const bp = []; for (let k = 0; k < 12; k++) { const a = PHI + k * Math.PI / 6, p0 = TL(Math.cos(a), .05, Math.sin(a)); bp.push(p0.clone().addScaledVector(u, 60), p0, p0, TL(.33 * Math.cos(a), 3.67, .33 * Math.sin(a)), TL(.33 * Math.cos(a), 3.67, .33 * Math.sin(a)), Fw); }
  const bundle = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(bp), new THREE.LineBasicMaterial({color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false})); S.add(bundle);
  let h2 = 21; const r2 = () => (h2 = h2 * 16807 % 2147483647) / 2147483647;
  { const p = [], c = []; for (let i = 0; i < 2600; i++) { const z = r2() * 2 - 1, a = r2() * 6.283, s = Math.sqrt(1 - z * z), b = .35 + r2() * .65, w = r2(); p.push(2e6 * s * Math.cos(a), 2e6 * z, 2e6 * s * Math.sin(a)); c.push(b * (w < .2 ? 1 : .8), b * .85, b * (w > .7 ? 1 : .75)); }
    var sky = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false})); sky.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); sky.geometry.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); sky.frustumCulled = false; S.add(sky); }
  // things the photon passes on the way: galaxies for the quasar, stars of the Milky Way for the red giant (illustrative)
  const lat = (r0, r1) => { const a = r2() * 6.283, r = r0 + (r1 - r0) * Math.sqrt(r2()); return ex.clone().multiplyScalar(r * Math.cos(a)).addScaledVector(ez, r * Math.sin(a)); };
  const gals = new THREE.Group(); S.add(gals);
  { const gm = [['rgba(255,244,214,1)', 'rgba(255,196,120,.35)'], ['rgba(220,232,255,1)', 'rgba(120,160,255,.3)'], ['rgba(255,226,200,1)', 'rgba(255,140,90,.3)']].map(c => new THREE.SpriteMaterial({map: glowTex(c[0], c[1]), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true}));
    for (let i = 0; i < 110; i++) { const m = gm[i % 3].clone(); m.rotation = r2() * 3; const s = new THREE.Sprite(m), k = 1200 + r2() * 3800; s.scale.set(k, k * (.25 + r2() * .5), 1); s.position.copy(A).addScaledVector(u, 1.2e5 + r2() * 4.5e5).add(lat(2500, 42000)); gals.add(s); } }
  const mw = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({size: 800, map: glow, sizeAttenuation: true, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false}));
  { const p = [], c = []; for (let i = 0; i < 2600; i++) { const q = A.clone().addScaledVector(u, 1.0e5 + r2() * 1.9e5).add(lat(700, 30000)); p.push(q.x, q.y, q.z); const w = r2(); c.push(1, .75 + w * .25, .5 + w * .5); } mw.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); mw.geometry.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); mw.frustumCulled = false; S.add(mw); }
  // quasar: bright disk of gas around a black hole, two jets (drawing)
  const qso = new THREE.Group(); qso.position.copy(SRC); S.add(qso);
  { const d = new THREE.Mesh(new THREE.CircleGeometry(17000, 64), new THREE.MeshBasicMaterial({map: diskTex(), transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false})); const nrm = B(.35, -.25, .9); d.quaternion.setFromUnitVectors(V(0, 0, 1), nrm); qso.add(d);
    const hole = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), new THREE.MeshBasicMaterial({color: 0})); qso.add(hole);
    for (const s of [-1, 1]) { const j = new THREE.Mesh(new THREE.ConeGeometry(2600, 60000, 24, 1, true), new THREE.MeshBasicMaterial({color: 0x9cc4ff, transparent: true, opacity: .2, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false})); j.quaternion.setFromUnitVectors(V(0, -s, 0), nrm); j.position.copy(nrm).multiplyScalar(s * 30000); qso.add(j); }
    const g = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex('rgba(255,255,255,1)', 'rgba(190,210,255,.4)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true})); g.scale.setScalar(26000); qso.add(g); qso.userData.g = g; }
  const star = new THREE.Group(); star.position.copy(SRC).addScaledVector(u, 9000); S.add(star);
  { const b = new THREE.Mesh(new THREE.SphereGeometry(9000, 64, 40), new THREE.MeshBasicMaterial({map: starTex()})); b.rotation.z = Math.PI / 2 - TILT; star.add(b); star.userData.b = b;
    const g = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex('rgba(255,170,90,1)', 'rgba(255,90,30,.4)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true})); g.scale.setScalar(46000); star.add(g); }

  // the Large Magellanic Cloud around the red giant: an irregular galaxy with a bar (drawing)
  const lmc = new THREE.Group(); LMCP.copy(star.position).add(B(.5, .3, -.4).multiplyScalar(26000)); lmc.position.copy(LMCP); S.add(lmc);
  { const p = [], c = [], gs = () => (r2() + r2() + r2() + r2() - 2) / 2, a1 = B(1, .25, .3), a2 = B(-.3, .2, 1), a3 = B(.1, 1, -.2);
    for (let i = 0; i < 3200; i++) { const bar = i < 1100, x = gs() * (bar ? 62000 : 95000), y = gs() * (bar ? 13000 : 80000), z = gs() * 12000, q = V(0, 0, 0).addScaledVector(a1, x).addScaledVector(a2, y).addScaledVector(a3, z); p.push(q.x, q.y, q.z); const w = r2(), k = .5 + r2() * .5; c.push(k * (bar ? 1 : .75 + w * .25), k * (bar ? .86 : .8), k * (bar ? .7 : 1)); }
    for (let i = 0; i < 26; i++) { const q = V(0, 0, 0).addScaledVector(a1, gs() * 90000).addScaledVector(a2, gs() * 70000); for (let j = 0; j < 14; j++) { p.push(q.x + gs() * 5000, q.y + gs() * 5000, q.z + gs() * 5000); c.push(1, .45, .6); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({size: 2600, map: glow, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false})); pts.frustumCulled = false; lmc.add(pts);
    const hz = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex('rgba(200,210,255,.5)', 'rgba(120,140,220,.16)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true})); hz.scale.setScalar(260000); lmc.add(hz); }
  const LAB = {m1: TL(-1.25, .1, 0), m2: TL(-.42, 3.9, 0), corr: TL(-.33, -.58, 0), fp: TL(-.34, PY, 0), dome: V(0, 15.2, 0), lco: V(0, 40, 0), src: SRC, lmc: lmc.position, spec: null, fiber: null};
  const tmp = V(0, 0, 0), tmp2 = V(0, 0, 0), cT = new THREE.Color(), prj = p => { tmp.copy(p).project(cam); return [(tmp.x + 1) / 2 * VW, (1 - tmp.y) / 2 * VH, tmp.z < 1 && tmp.z > -1]; };
  const win = (t, a, b, f = 1) => Math.max(0, Math.min(1, (t - a) / f, (b - t) / f));

  function draw({kind, t, col}) {
    const q = kind != 'star', K = CKS[q ? 'quasar' : 'star'], pp = where(kind, t), [ka, kb, e0] = key(K, t), e = sm(e0);
    // camera
    const dir = tmp.copy(ka.d).lerp(kb.d, e).normalize(), r = Math.exp(Math.log(ka.r) + (Math.log(kb.r) - Math.log(ka.r)) * e), w = (ka.w || 0) + ((kb.w || 0) - (ka.w || 0)) * e;
    cam.position.copy(pp).addScaledVector(dir, r);
    const tg = tmp2.copy(pp); if (w > 0) tg.lerp((kb.w ? kb.p : ka.p) || pp, w); if (ka.p && kb.p && ka.p !== kb.p) tg.copy(pp).lerp(ka.p.clone().lerp(kb.p, e), w);
    cam.up.set(0, 1, 0); if (t < 26) cam.up.copy(NORTH).lerp(V(0, 1, 0), sm(win(t, 22, 99, 4))).normalize();
    cam.near = Math.max(.01, r * .04); cam.far = 6e6; cam.updateProjectionMatrix(); cam.lookAt(tg);
    sky.position.copy(cam.position);
    // who is on stage
    qso.visible = q && t < 24; star.visible = !q && t < 24; gals.visible = q && t < 24; mw.visible = !q && t < 24; lmc.visible = !q && t < 22; star.scale.setScalar(1 - .7 * sm(win(t, 5.5, 99, 2)));
    if (q) qso.userData.g.material.opacity = .8 + .2 * Math.sin(t * 3);
    fbB.visible = q; fbA.visible = !q;
    const es = .04 + .96 * sm(win(t, 10.5, 99, 6.5)); earth.scale.setScalar(es); air.scale.setScalar(es); mount.visible = t >= 17;
    const op = {dome: 1 - .86 * win(t, 30, 99, 1.5), fps: 1 - .93 * win(t, 37.5, 99, 2), boss: q ? 1 - .9 * win(t, 51.5, 99, 2) : 1, apo: q ? 1 : 1 - .88 * win(t, 51.5, 99, 2), fork: q ? 1 - .93 * win(t, 50.5, 99, 2.5) : 1};
    for (const m of fades) m.opacity = op[m.userData.g];
    bundle.material.opacity = .16 * win(t, 27.5, 45, 2); bundle.material.color.set(col);
    boss.rays.material.opacity = q ? win(t, 53.5, 99, 1.5) : 0; apo.rays.material.opacity = q ? 0 : win(t, 53.5, 99, 1.5);
    // photon: constant size on screen, with a short tail
    cT.set(col); const k = r * .085 * (t < 3 ? sm(t / 3) * .6 + .0 : 1) * (1 + .12 * Math.sin(t * 9));
    phot.position.copy(pp); phot.scale.setScalar(k * 2.4); phot.material.color.copy(cT); core.position.copy(pp); core.scale.setScalar(k * .7);
    phot.visible = core.visible = t >= .4;
    const ta = trG.attributes, N = 60, back = t < 31 ? Math.min(1.6, .35 + (t - 3) * .2) : .9; let nn = 0;
    if (t > 3.2) for (let i = 0; i < N; i++) { const tb = t - back * i / (N - 1); if (tb < 3) break; const p = t < 31 ? pp.clone().addScaledVector(u, r * 1.1 * i / (N - 1) * Math.min(1, (t - 3.2) / 2)) : where(kind, tb), f = Math.pow(1 - i / (N - 1), 1.6) * .9; ta.position.setXYZ(i, p.x, p.y, p.z); ta.color.setXYZ(i, cT.r * f, cT.g * f, cT.b * f); nn++; }
    trG.setDrawRange(0, nn); ta.position.needsUpdate = ta.color.needsUpdate = true;
    R.render(S, cam);
    const sg = (q ? boss : apo).g, out = {x: 0, y: 0, lab: {}}; [out.x, out.y] = prj(pp);
    for (const n in LAB) if (LAB[n]) out.lab[n] = prj(LAB[n]);
    out.lab.spec = prj(W(sg, V(0, .34, 0))); out.lab.det = prj(W(sg, V(.225, .2, 0))); out.lab.grat = prj(W(sg, V(-.08, .02, 0))); out.lab.coll = prj(W(sg, V(.22, -.12, 0))); out.lab.slit = prj(W(sg, V(-.22, -.12, 0)));
    out.lab.fps = prj(TL(.5, -1, 0)); out.lab.robot = prj(Fw); out.lab.gc = prj(GC); out.lab.earth = prj(V(0, -500, 0));
    return out;
  }
  return {cv, draw};
}

window.PH3 = {ok: false, tried: false, init() { if (this.tried) return this.ok; this.tried = true; try { Object.assign(this, make()); this.ok = true; } catch (e) { console.warn('Follow a photon: WebGL not available', e); this.ok = false; } return this.ok; }};
window.dispatchEvent(new Event('ph3ready'));
