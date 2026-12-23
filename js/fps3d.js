// Try it yourself: the whole FPS as a WebGL model (three.js). Units: mm, z up, focal plane at z=0.
// World y = -(simulation y), as in the 2D views. The page draws this canvas into its own canvas and adds the labels.
import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const VW = 1050, VH = 900, FL = 1250;
const FC = {apogee: 0xe2403f, boss: 0x2f6fdb, met: 0xf2c230}; // fiber colors (Pablo): APOGEE red, BOSS blue, metrology yellow

function make(rob, fids) {
  const cv = document.createElement('canvas');
  cv.width = VW; cv.height = VH;
  const R = new THREE.WebGLRenderer({canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance'});
  R.setPixelRatio(1); R.setSize(VW, VH, false);
  R.setClearColor(0x000000, 0);
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;

  const S = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(R);
  S.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  S.environmentIntensity = .9;
  const cam = new THREE.PerspectiveCamera(2 * Math.atan(VH / 2 / FL) * 180 / Math.PI, VW / VH, 8, 30000);
  cam.up.set(0, 0, 1);

  // lights: a soft sky, a key light from the front-left that casts shadows, a cool rim light from behind
  const hemi = new THREE.HemisphereLight(0xcfd8ea, 0x1a1d24, .55); hemi.position.set(0, 0, 1); S.add(hemi);
  const key = new THREE.DirectionalLight(0xfff3e2, 2.3); key.position.set(-900, -1400, 1500);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {left: -900, right: 900, top: 900, bottom: -900, near: 100, far: 5000});
  key.shadow.bias = -.0004; key.shadow.normalBias = 1.5; S.add(key);
  const rim = new THREE.DirectionalLight(0xa9c4ff, 1.1); rim.position.set(1200, 1500, 600); S.add(rim);
  const under = new THREE.DirectionalLight(0x8090b0, .9); under.position.set(0, -300, -1500); S.add(under);

  // materials
  const fanM = {};
  const std = (c, m, r, o = {}) => new THREE.MeshStandardMaterial({color: c, metalness: m, roughness: r, ...o});
  const M = {
    anod: std(0x24272e, .6, .38),           // black anodized aluminum
    anod2: std(0x2e323b, .55, .45),
    alu: std(0xc4cad3, 1, .28),               // bare / brushed aluminum
    steel: std(0x9aa1ad, 1, .22),
    copper: std(0xc0703a, 1, .3),
    hose: std(0x2fa3d6, 0, .35),
    red: std(0x8e1a17, .25, .45),
    conR: std(0xff4a3f, .1, .35), conW: std(0xeef0f4, .05, .4),
    fbi: std(0x2a3a5e, .35, .35),
    gfa: std(0x6c47a0, .5, .4),
    slit: std(0x0e1015, .4, .5),
    cable: std(0x111215, 0, .6),
    rbody: std(0x1b1e25, .5, .45), rgear: std(0xb08a3e, 1, .32), rmot: std(0xb9c0cb, 1, .25), rpcb: std(0x2f6b3e, .1, .55),
    arm: std(0x15171c, .45, .35), ferr: std(0xd8dde6, 1, .2),
    wok: std(0x9aa2ae, .9, .38),
  };
  Object.assign(fanM, {apogee: std(FC.apogee, 0, .5), boss: std(FC.boss, 0, .5), met: std(FC.met, 0, .5)});
  // the enclosure fades when the robots move or with See-through
  const fade = [M.anod, M.anod2, M.red];
  fade.forEach(m => { m.transparent = true; m.side = THREE.DoubleSide; });
  const add = (g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; S.add(o); return o; };
  const cylZ = (r0, r1, h, n = 64, open = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, open).rotateX(Math.PI / 2);
  const ringZ = (r0, r1, n = 96) => new THREE.RingGeometry(r0, r1, n);
  const tube = (pts, r, m, segs = 40, cast = true) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), segs, r, 10, false), m, 0, 0, 0, cast);
  const box = (x0, x1, y0, y1, z0, z1, m) => add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);

  // telescope side: Cassegrain flange and the three latches (thin, faint: they never hide the robots)
  const flangeM = std(0x5d6679, .9, .35, {transparent: true, opacity: .35, depthWrite: false});
  add(ringZ(470, 560), flangeM, 0, 0, 260, false).material.side = THREE.DoubleSide;
  for (let k = 0; k < 3; k++) {
    const a = Math.PI / 2 + k * 2 * Math.PI / 3, x = 455 * Math.cos(a), y = 455 * Math.sin(a);
    add(cylZ(5, 5, 200, 16), M.steel, x, y, 160); box(x - 25, x + 25, y - 25, y + 25, 40, 70, M.alu);
  }
  // thermal enclosure: front ring, main drum, base
  add(cylZ(395, 395, 150, 96, true), M.anod, 0, 0, 35);
  add(ringZ(378, 395), M.anod2, 0, 0, 110);
  add(cylZ(432, 432, 220, 96, true), M.anod, 0, 0, -150);
  add(ringZ(395, 432), M.anod2, 0, 0, -40);
  add(new THREE.CircleGeometry(432, 96), M.anod2, 0, 0, -260).rotation.x = Math.PI;
  for (const s of [-1, 1]) for (const yy of [-60, 60]) { const x = s * 432; tube([[x, yy, 10], [x + s * 80, yy, 8], [x + s * 95, yy, -40], [x + s * 95, yy, -170], [x + s * 80, yy, -200], [x, yy, -200]], 9, M.anod2, 40); }
  // glycol cooling: copper manifolds and blue hoses
  for (const a of [-Math.PI / 2, -Math.PI / 2 - .75, -Math.PI / 2 + .75, Math.PI / 2]) {
    const c = Math.cos(a), s = Math.sin(a), r = 446;
    for (let j = 0; j < 4; j++) { const z = -110 - j * 22; tube([[r * c - 70 * s, r * s + 70 * c, z], [r * c + 70 * s, r * s - 70 * c, z]], 6, M.copper, 2); }
    const b = add(new THREE.BoxGeometry(160, 10, 85), M.anod2, 437 * c, 437 * s, -142); b.rotation.z = a + Math.PI / 2;
  }
  // lower body: octagonal box (Figure 10 of the FPS paper). Face 0 = services, faces 1 and 7 = patch panels
  const OA = 400, OR = OA / Math.cos(Math.PI / 8), Z0 = -640, Z1 = -262;
  const fc = (k, u, v, o = 0) => { const a0 = -Math.PI / 2 + k * Math.PI / 4 - Math.PI / 8, a1 = a0 + Math.PI / 4, nm = -Math.PI / 2 + k * Math.PI / 4;
    const x0 = OR * Math.cos(a0), y0 = OR * Math.sin(a0), x1 = OR * Math.cos(a1), y1 = OR * Math.sin(a1);
    return [x0 + (x1 - x0) * u + o * Math.cos(nm), y0 + (y1 - y0) * u + o * Math.sin(nm), Z1 + (Z0 - Z1) * v]; };
  { const sh = new THREE.Shape(); for (let k = 0; k < 8; k++) { const p = fc(k, 0, 0); k ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]); }
    const g = new THREE.ExtrudeGeometry(sh, {depth: Z1 - Z0, bevelEnabled: true, bevelThickness: 4, bevelSize: 4, bevelSegments: 2});
    add(g, M.anod, 0, 0, Z0); }
  // a face-aligned plane on face k (u,v in 0..1, offset o along its normal)
  const facePlane = (k, u0, u1, v0, v1, o, m) => { const a = fc(k, u0, v0, o), b = fc(k, u1, v0, o), c = fc(k, u1, v1, o), d = fc(k, u0, v1, o);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals();
    const o2 = add(g, m, 0, 0, 0, false); o2.material.side = THREE.DoubleSide; return o2; };
  facePlane(0, .02, .98, .02, .98, 4.5, std(0x8d95a3, .85, .35, {side: THREE.DoubleSide}));
  // services: connector block, round connectors, two pressure gauges, valve block
  facePlane(0, .12, .88, .1, .42, 6, std(0x0b0d12, .3, .5, {side: THREE.DoubleSide}));
  const nrm = k => { const a = -Math.PI / 2 + k * Math.PI / 4; return new THREE.Vector3(Math.cos(a), Math.sin(a), 0); };
  const onFace = (k, u, v, o, g, m) => { const p = fc(k, u, v, o), ob = add(g, m, ...p); ob.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), nrm(k)); return ob; };
  for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) onFace(0, .2 + i * .12, .18 + j * .14, 14, new THREE.CylinderGeometry(10, 10, 16, 24).rotateX(Math.PI / 2), M.alu);
  const dial = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#f4f4f2'; x.beginPath(); x.arc(64, 64, 62, 0, 7); x.fill();
    x.strokeStyle = '#222'; x.lineWidth = 3; for (let i = 0; i <= 10; i++) { const a = Math.PI * .75 + i * Math.PI * 1.5 / 10; x.beginPath(); x.moveTo(64 + 46 * Math.cos(a), 64 + 46 * Math.sin(a)); x.lineTo(64 + 56 * Math.cos(a), 64 + 56 * Math.sin(a)); x.stroke(); }
    x.strokeStyle = '#c0392b'; x.lineWidth = 4; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + 40 * Math.cos(-.6), 64 + 40 * Math.sin(-.6)); x.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  for (const u of [.25, .75]) { onFace(0, u, .62, 14, new THREE.CylinderGeometry(20, 20, 14, 32).rotateX(Math.PI / 2), M.steel); onFace(0, u, .62, 21.5, new THREE.CircleGeometry(17, 32), std(0xffffff, 0, .3, {map: dial})); }
  onFace(0, .5, .62, 22, new THREE.BoxGeometry(120, 50, 22), M.alu);
  // shelf with the two FBI integrating spheres (they back-illuminate the metrology fibers and the fiducials)
  { const a = fc(0, -.1, -.02, 0), b = fc(0, 1.1, -.02, 90); box(Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1]), a[2] - 6, a[2], M.alu); }
  const fbiPos = [[-95, -OA - 45, -215], [95, -OA - 45, -215]];
  const fbiPort = std(0x220606, 0, .4, {emissive: 0xff3a2a, emissiveIntensity: 0});
  for (const p of fbiPos) { add(new THREE.SphereGeometry(46, 48, 32), M.fbi, ...p);
    add(new THREE.CylinderGeometry(9, 9, 14, 20), M.alu, p[0], p[1], p[2] + 48); const port = add(new THREE.CircleGeometry(12, 24), fbiPort, p[0], p[1] - 46.5, p[2], false); port.rotation.x = Math.PI / 2; }
  for (const p of fbiPos) tube([[p[0], p[1], p[2] + 52], [p[0] * .9, p[1] + 10, p[2] + 95], [p[0] * .7, -430, -120], [p[0] * .6, -380, -100]], 3.2, fanM.met, 24);
  // glycol hoses
  tube([[-310, -330, -150], [-150, -455, -160], [0, -462, -170], [150, -455, -160], [310, -330, -150]], 7, M.hose, 60);
  tube([[-120, -450, -200], [-90, -OA - 14, -330], [-60, -OA - 14, -430]], 7, M.hose); tube([[120, -450, -200], [90, -OA - 14, -330], [60, -OA - 14, -430]], 7, M.hose);
  // patch panels (faces 1 and 7): red-framed panel, a grid of connectors, handle and hinges, fibers fanning out
  const conG = new THREE.CylinderGeometry(4.2, 4.2, 9, 14).rotateX(Math.PI / 2);
  const fanKeys = ['apogee', 'boss', 'met'];
  for (const k of [1, 7]) {
    const s = k == 1 ? 1 : -1, nm = -Math.PI / 2 + k * Math.PI / 4, PP = (u, v, o = 3) => fc(k, .1 + .8 * u, .1 + .75 * v, o);
    facePlane(k, .07, .93, .06, .89, 6, M.red);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), nrm(k));
    const n = 14, m = 11, red = new THREE.InstancedMesh(conG, M.conR, n * m), wh = new THREE.InstancedMesh(conG, M.conW, n * m); let ir = 0, iw = 0; const mt = new THREE.Matrix4();
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = PP((i + .5) / n, (j + .5) / m, 10), w = (i * 7 + j * 3) % 9 == 0; mt.compose(new THREE.Vector3(...p), q, new THREE.Vector3(1, 1, 1)); (w ? wh : red).setMatrixAt(w ? iw++ : ir++, mt); }
    red.count = ir; wh.count = iw; S.add(red, wh);
    tube([PP(.3, -.12, 14), PP(.7, -.12, 14)], 4, M.alu, 2);
    for (const u of [.15, .5, .85]) { const p = PP(u, 1.1, 6); box(p[0] - 12, p[0] + 12, p[1] - 12, p[1] + 12, p[2] - 8, p[2] + 6, M.anod2); }
    for (let i = 0; i < 66; i++) { const qp = PP(((i * 5) % n + .5) / n, ((i * 7) % m + .5) / m, 12), sp = 40 + ((i * 13) % 60), out = [];
      for (let t = 0; t <= 6; t++) { const u = t / 6; out.push([qp[0] + Math.cos(nm) * sp * Math.sin(u * Math.PI * .8) + s * u * (60 + ((i * 11) % 50)), qp[1] + Math.sin(nm) * sp * Math.sin(u * Math.PI * .8) - u * 30, qp[2] - u * u * (250 + ((i * 17) % 90))]); }
      tube(out, 1.3, fanM[fanKeys[i % 3]], 16, false); }
  }
  // BOSS slithead box on the back, with its handles; APOGEE gang connector on the +x face with its cable
  box(-230, 230, OA + 5, OA + 165, -430, -280, M.slit);
  for (const x of [-180, 180]) tube([[x, OA + 165, -320], [x, OA + 192, -325], [x, OA + 192, -385], [x, OA + 165, -390]], 4, M.alu, 12);
  box(OA + 2, OA + 70, -45, 45, -600, -530, M.anod2); box(OA + 70, OA + 80, -35, 35, -590, -540, M.alu);
  tube([[OA + 36, 0, -600], [OA + 36, 0, -700], [OA, 40, -790], [OA - 60, 70, -830]], 11, M.cable, 30);

  // the wok (focal plate): brushed metal disk with a hole for each robot and fiducial
  { const T = 2048, c = document.createElement('canvas'); c.width = c.height = T; const x = c.getContext('2d'), k = T / 2 / 360;
    const g = x.createRadialGradient(T / 2, T / 2, 0, T / 2, T / 2, T / 2); g.addColorStop(0, '#2b2e35'); g.addColorStop(1, '#22252b'); x.fillStyle = g; x.fillRect(0, 0, T, T);
    x.globalAlpha = .06; for (let i = 0; i < 360; i++) { x.strokeStyle = i % 2 ? '#fff' : '#000'; x.beginPath(); x.arc(T / 2, T / 2, i * k, 0, 7); x.stroke(); } x.globalAlpha = 1;
    for (const p of rob) { x.fillStyle = '#0c0d10'; x.beginPath(); x.arc(T / 2 + p.x * k, T / 2 + p.y * k, 6.2 * k, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.25)'; x.lineWidth = 1.5; x.stroke(); }
    for (const p of fids) { x.fillStyle = '#3a3f48'; x.beginPath(); x.arc(T / 2 + p.x * k, T / 2 + p.y * k, 3.2 * k, 0, 7); x.fill(); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const top = std(0xffffff, .6, .45, {map: tx});
    const g2 = new THREE.CircleGeometry(360, 128); add(g2, top, 0, 0, 0, false).receiveShadow = true;
    add(cylZ(360, 360, 12, 128, true), M.alu, 0, 0, -6);
    const back = add(new THREE.RingGeometry(0, 360, 128), M.anod2, 0, 0, -12, false); back.rotation.x = Math.PI; }
  // Heights above the plate (mm). As in the photos, almost the whole robot stands in front of the plate:
  // the metal collar is bolted to it, and the fiber tips sit HT above it, on the focal surface.
  const HT = 92;
  // six guide cameras (GFA) around the plate, raised on posts to the focal surface
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6, x = 372 * Math.cos(a), y = 372 * Math.sin(a);
    add(cylZ(11, 13, HT - 28, 20), M.anod2, x, y, (HT - 28) / 2); add(cylZ(24, 24, 28, 8), M.gfa, x, y, HT - 14).rotation.z = Math.PI / 8;
    add(new THREE.CircleGeometry(10, 24), std(0x0a0c12, .2, .05), x, y, HT + .2, false); }
  // fiducials: fixed black posts with metal rings and a gray tip that carries a metrology fiber
  const mt = new THREE.Matrix4(), I = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);
  const fixedAt = (g, m, list, z, n = list.length) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = true; o.receiveShadow = true; list.forEach((p, i) => o.setMatrixAt(i, mt.compose(new THREE.Vector3(p.x, -p.y, z), I, ONE))); S.add(o); return o; };
  fixedAt(cylZ(3.6, 3.6, 66, 14), M.arm, fids, 33); fixedAt(cylZ(4.6, 4.6, 3, 14), M.steel, fids, 56); fixedAt(cylZ(4.6, 4.6, 3, 14), M.steel, fids, 63);
  fixedAt(cylZ(1.7, 3.6, 12, 14), M.arm, fids, 72); fixedAt(cylZ(2, 1.7, HT - 78, 14), M.alu, fids, (HT + 78) / 2); fixedAt(cylZ(5.4, 5.4, 4, 14), M.steel, fids, 2);

  // the 500 robots
  const N = rob.length, inst = (g, m) => { const o = new THREE.InstancedMesh(g, m, N); o.castShadow = true; o.receiveShadow = true; S.add(o); return o; };
  // fixed parts: behind the plate the gray motor housing and the electronics; on the plate the bolted metal collar; above it the black alpha housing
  fixedAt(cylZ(5.6, 5.6, 100, 16), M.rmot, rob, -62); fixedAt(cylZ(5.2, 5.2, 12, 16), M.rgear, rob, -118); fixedAt(cylZ(5, 5, 50, 16), M.rbody, rob, -149); fixedAt(new THREE.BoxGeometry(9, 3, 70), M.rpcb, rob, -210);
  fixedAt(cylZ(7.2, 7.2, 7, 24), M.alu, rob, 3.5);
  { const ear = new THREE.BoxGeometry(21, 6, 3), o = fixedAt(ear, M.alu, rob, 1.5), qe = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 6);
    rob.forEach((p, i) => o.setMatrixAt(i, mt.compose(new THREE.Vector3(p.x, -p.y, 1.5), qe, ONE)));
    const bolts = []; rob.forEach(p => { for (const s of [-1, 1]) bolts.push({x: p.x + s * 8.6 * Math.cos(Math.PI / 6), y: p.y - s * 8.6 * Math.sin(Math.PI / 6)}); }); fixedAt(cylZ(1.5, 1.5, 1.6, 8), M.steel, bolts, 3.6); }
  fixedAt(cylZ(5.8, 5.8, 20, 20), M.arm, rob, 17);
  // moving parts: the alpha stage turns about the robot axis and carries the slender column of the beta axis; the beta arm on top holds the fibers
  const alphaI = inst(new THREE.BoxGeometry(1, 7.5, 7), M.arm);
  const colI = inst(cylZ(2.7, 2.9, 40, 14), M.arm);
  const colFib = inst(cylZ(.55, .55, 36, 6), std(FC.met, 0, .4));
  const betaI = inst(new THREE.BoxGeometry(1, 3.4, 3), M.arm);
  const betaFib = inst(new THREE.BoxGeometry(1, .7, .5), std(FC.met, 0, .4));
  const ferI = inst(cylZ(1.9, 2.1, 9, 16), M.ferr);
  const capI = inst(cylZ(1.25, 1.25, .4, 16), new THREE.MeshBasicMaterial({color: 0xffffff}));
  // fibers from each robot down to the bundles: APOGEE red (robots that have one), BOSS blue, metrology yellow
  const fp = [], fcol = [], metIdx = [];
  rob.forEach(p => { const x = p.x, y = -p.y; [[FC.apogee, -2.2, p.ap], [FC.boss, 0, 1], [FC.met, 2.2, 1]].forEach(([c, dx, on], j) => { if (!on) return;
    const pts = [[x + dx, y, -245], [x * .95 + dx * 1.5, y * .95, -262], [x * .85 + dx * 3, y * .85, -275]];
    const col = new THREE.Color(c); if (j == 2) metIdx.push(fcol.length);
    for (let s = 0; s < 2; s++) { fp.push(...pts[s], ...pts[s + 1]); fcol.push(col.r, col.g, col.b, col.r, col.g, col.b); } }); });
  const fG = new THREE.BufferGeometry(); fG.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); const fCol = new THREE.Float32BufferAttribute(fcol, 3); fG.setAttribute('color', fCol);
  const fibers = new THREE.LineSegments(fG, new THREE.LineBasicMaterial({vertexColors: true, transparent: true, opacity: .9})); S.add(fibers);
  const metBase = fcol.slice();
  // inner bundles: from the robots to the back of the patch panels and to the BOSS slithead
  { const pp = [], cc = []; const push = (a, b, c, col) => { const C = new THREE.Color(col); const cu = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3(...b), new THREE.Vector3(...c)).getPoints(8);
      for (let i = 0; i < 8; i++) { pp.push(cu[i].x, cu[i].y, cu[i].z, cu[i + 1].x, cu[i + 1].y, cu[i + 1].z); cc.push(C.r, C.g, C.b, C.r, C.g, C.b); } };
    const keys = [FC.apogee, FC.boss, FC.met];
    for (const k of [1, 7]) { const s = k == 1 ? 1 : -1; for (let i = 0; i < 90; i++) { const hx = s * (40 + ((i * 37) % 200)), hy = -30 - ((i * 23) % 200), q = fc(k, .1 + .8 * (((i * 5) % 14 + .5) / 14), .1 + .75 * (((i * 7) % 11 + .5) / 11), -30);
      push([hx, hy, -275], [(hx + q[0]) / 2, (hy + q[1]) / 2, -300], q, keys[i % 3]); } }
    for (let i = 0; i < 30; i++) { const x = -150 + i * 10; push([x * .5, 100, -275], [x * .8, 280, -300], [x, OA + 5, -350], FC.boss); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    S.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({vertexColors: true, transparent: true, opacity: .75}))); }

  // glows: soft additive sprites for FBI light at the fiber tips and fiducials, and for starlight
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.85)'); g.addColorStop(.45, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const pts = (n, size) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const o = new THREE.Points(g, new THREE.PointsMaterial({size, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false})); o.frustumCulled = false; o.renderOrder = 5; S.add(o); return o; };
  const fbiGlow = pts(N + fids.length, 30), starGlow = pts(N, 34);
  // TARGET-COLOR GLOW (v114, coordinator's choice; to revert, delete this line and the block marked the same way in draw): seen from far above, each configured fiber tip glows in the color of its target
  const tgtGlow = pts(N, 15); { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(32, 32, 22, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = 'rgba(8,10,16,.9)'; x.stroke();
    tgtGlow.material = new THREE.PointsMaterial({size: 32, map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, depthWrite: false, depthTest: false, sizeAttenuation: true, toneMapped: false}); tgtGlow.renderOrder = 6; }
  const fbiSphereGlow = pts(2, 130); { const a = fbiSphereGlow.geometry.attributes; fbiPos.forEach((p, i) => { a.position.setXYZ(i, p[0], p[1] - 40, p[2]); a.color.setXYZ(i, 1, .25, .18); }); }
  const beams = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(N * 6), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(N * 6), 3));
    const o = new THREE.LineSegments(g, new THREE.LineBasicMaterial({vertexColors: true, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending})); o.frustumCulled = false; S.add(o); return o; })();

  const v3 = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), col = new THREE.Color(), Z = new THREE.Vector3(0, 0, 1), RED = new THREE.Color(1, .16, .1), Y = new THREE.Vector3(0, 1, 0), q2 = new THREE.Quaternion();
  let fbiK = 0;
  function draw(o) {
    const {V, HA, L, U, ang, fib, L1, L2, A0F, COL, SKC, sh, fbi, dt} = o;
    cam.position.set(...V.c); cam.up.set(...V.u); cam.lookAt(V.c[0] + V.f[0], V.c[1] + V.f[1], V.c[2] + V.f[2]);
    fbiK += ((fbi ? 1 : 0) - fbiK) * Math.min(1, dt * 4);
    // enclosure opacity
    const op = HA > .78 ? 1 : Math.max(.2, HA / .78); for (const m of fade) { m.opacity = op; m.transparent = op < 1; m.depthWrite = op >= 1; if (m !== M.red) m.side = op < 1 ? THREE.DoubleSide : THREE.FrontSide; }
    // lab lights dim when the FBI is on, as when the dome is dark
    const lit = 1 - .7 * fbiK; key.intensity = 2.3 * lit; rim.intensity = 1.1 * lit; hemi.intensity = .55 * lit + .05; under.intensity = .5 * lit; S.environmentIntensity = .9 * lit + .03;
    fbiPort.emissiveIntensity = 3 * fbiK; fbiSphereGlow.material.opacity = .9 * fbiK; fbiSphereGlow.visible = fbiK > .01;
    // robots
    const fg = fbiGlow.geometry.attributes; let nf = 0;
    L.forEach((p, i) => {
      const u = U(p), [a, b] = p.ty == 'none' ? [A0F, Math.PI] : ang(p, u), ex = p.x + L1 * Math.cos(a), ey = p.y + L1 * Math.sin(a), ff = fib(p, a, b);
      // alpha arm (from the robot axis to the elbow), beta arm (elbow to fiber tip)
      q.setFromAxisAngle(Z, -a);
      alphaI.setMatrixAt(i, mt.compose(v3.set((p.x + ex) / 2, -(p.y + ey) / 2, 30.5), q, sc.set(L1 + 5, 1, 1)));
      colI.setMatrixAt(i, mt.compose(v3.set(ex, -ey, 53), I, ONE));
      colFib.setMatrixAt(i, mt.compose(v3.set(ex + 3.4 * Math.sin(a), -(ey - 3.4 * Math.cos(a)), 52), I, ONE));
      // the beta arm rises at an angle from the top of the column to the fiber tip, as on the real robot
      const bx = ff[0] - ex, by = ff[1] - ey, bl = Math.hypot(bx, by), rise = 13, tl = Math.hypot(bl, rise); q.setFromAxisAngle(Z, -Math.atan2(by, bx)).multiply(q2.setFromAxisAngle(Y, -Math.atan2(rise, bl)));
      betaI.setMatrixAt(i, mt.compose(v3.set((ex + ff[0]) / 2, -(ey + ff[1]) / 2, HT - 12.5), q, sc.set(tl - 3, 1, 1)));
      betaFib.setMatrixAt(i, mt.compose(v3.set((ex + ff[0]) / 2, -(ey + ff[1]) / 2, HT - 10.4), q, sc.set(tl - 7, 1, 1)));
      ferI.setMatrixAt(i, mt.compose(v3.set(ff[0], -ff[1], HT - 4.5), I, ONE));
      capI.setMatrixAt(i, mt.compose(v3.set(ff[0], -ff[1], HT + .25), I, ONE)); capI.setColorAt(i, col.set(p.ty == 'none' ? '#596178' : COL[p.ty]));
      if (fbiK > .01) { fg.position.setXYZ(nf, ff[0], -ff[1], HT + 1.5); fg.color.setXYZ(nf++, fbiK, .16 * fbiK, .1 * fbiK); capI.setColorAt(i, col.lerp(RED, fbiK)); }
    });
    for (const o2 of [alphaI, colI, colFib, betaI, betaFib, ferI, capI]) o2.instanceMatrix.needsUpdate = true; capI.instanceColor.needsUpdate = true;
    if (fbiK > .01) for (const f of fids) { fg.position.setXYZ(nf, f.x, -f.y, HT + 1.5); fg.color.setXYZ(nf++, fbiK, .16 * fbiK, .1 * fbiK); }
    fbiGlow.geometry.setDrawRange(0, nf); fg.position.needsUpdate = fg.color.needsUpdate = true; fbiGlow.visible = nf > 0;
    // metrology fibers behind the plate carry the FBI light: yellow jacket, red light
    for (const k of metIdx) for (let j = 0; j < 12; j += 3) { fCol.array[k + j] = metBase[k + j] * (1 - fbiK) + 1 * fbiK; fCol.array[k + j + 1] = metBase[k + j + 1] * (1 - fbiK) + .25 * fbiK; fCol.array[k + j + 2] = metBase[k + j + 2] * (1 - fbiK) + .2 * fbiK; }
    fCol.needsUpdate = true;
    // starlight when the shutter is open
    const SH = {lA: 0, lit: 0, nS: 0}, bg = beams.geometry.attributes, sg = starGlow.geometry.attributes; let nb = 0, ns = 0;
    if (sh > 0) for (const p of L) {
      if (p.ty == 'none') continue; const po = p.ord ?? p.del, ff = fib(p, p.a1, p.b1);
      if (p.ty == 'sky') { if (sh >= 1) SH.nS++; continue; }
      const f = Math.min(1, Math.max(0, (sh - po * .6) / .4)); col.set(SKC[p.ty] || '#fff');
      if (f > 0 && f < 1) { bg.position.setXYZ(nb * 2, ff[0], -ff[1], 650); bg.position.setXYZ(nb * 2 + 1, ff[0], -ff[1], HT + 2 + (648 - HT) * (1 - f)); bg.color.setXYZ(nb * 2, col.r, col.g, col.b); bg.color.setXYZ(nb * 2 + 1, col.r, col.g, col.b); nb++; }
      if (f >= 1) { SH.lit++; if (p.ty == 'apogee') SH.lA++; sg.position.setXYZ(ns, ff[0], -ff[1], HT + 1.5); sg.color.setXYZ(ns++, col.r, col.g, col.b); }
    }
    beams.geometry.setDrawRange(0, nb * 2); bg.position.needsUpdate = bg.color.needsUpdate = true; starGlow.geometry.setDrawRange(0, ns); sg.position.needsUpdate = sg.color.needsUpdate = true;
    // TARGET-COLOR GLOW (v114): only from above and far away (o.tg), so that close views stay realistic
    { const tg = o.tg || 0, a = tgtGlow.geometry.attributes; let n = 0; if (tg > .01 && fbiK < .5) for (const p of L) { if (p.ty == 'none' || U(p) < .999) continue; const ff = fib(p, p.a1, p.b1); col.set(COL[p.ty]); a.position.setXYZ(n, ff[0], -ff[1], HT + 3); a.color.setXYZ(n++, col.r, col.g, col.b); }
      tgtGlow.geometry.setDrawRange(0, n); a.position.needsUpdate = a.color.needsUpdate = true; tgtGlow.material.opacity = tg; tgtGlow.visible = n > 0; }
    R.render(S, cam);
    return SH;
  }
  return {cv, draw};
}

window.G3 = {ok: false, init(rob, fids) { try { Object.assign(this, make(rob, fids)); this.ok = true; } catch (e) { console.warn('3D model: WebGL not available, using the 2D drawing', e); this.ok = false; } }};
window.dispatchEvent(new Event('g3ready'));
