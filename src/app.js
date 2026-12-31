import * as THREE from 'three';
import { Font } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FXAAPass } from 'three/addons/postprocessing/FXAAPass.js';
import { gsap } from 'gsap';
import fontJson from './font.json';

const $ = id => document.getElementById(id);
const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const C = h => new THREE.Color(h);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// Полночь 1 января 2027 по UTC+5. ?test в адресе: проверка, полночь через 12 секунд
const q = new URLSearchParams(location.search);
const TARGET = q.has('test') ? Date.now() + (+q.get('test') || 12) * 1000 : Date.parse('2027-01-01T00:00:00+05:00');

/* ---------- рендер ---------- */
const canvas = $('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { location.replace('2d.html' + location.search); throw e; }
// если 3D на устройстве сломано, показываем плоскую версию
const flat = () => { if (!flat.done) { flat.done = true; location.replace('2d.html' + location.search); } };
renderer.debug.onShaderError = (gl, prog, vs, fs) => { console.error('shader', gl.getProgramInfoLog(prog), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)); flat(); };
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); flat(); });
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x39407f, 60, 190);
const FOV = 32, TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const camera = new THREE.PerspectiveCamera(FOV, 1, .5, 600);
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .12;

const composer = new EffectComposer(renderer, /* без MSAA: он роняет контекст на старых Intel */ new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 }));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .34, .5, .95);
composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(new FXAAPass());
let useBloom = true, dpr = Math.min(devicePixelRatio || 1, 2);

scene.add(new THREE.HemisphereLight(0x93a8ff, 0x3a3f7c, .62));
const moonLight = new THREE.DirectionalLight(0xa9beff, .85);
moonLight.castShadow = true; moonLight.shadow.mapSize.set(1024, 1024); moonLight.shadow.bias = -.002;
scene.add(moonLight, moonLight.target);
const windowGlow = new THREE.PointLight(0xffb45e, 0, 0, 1.4); scene.add(windowGlow);
const boomLight = new THREE.PointLight(0xffffff, 0, 0, 1.1); scene.add(boomLight);

/* ---------- текстуры ---------- */
function tex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const dot = tex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.35, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const fireTex = tex(256, 32, (g) => { for (let x = 0; x < 256; x++) { const a = Math.pow(x / 255, .8); g.fillStyle = `rgba(255,${90 + 130 * a | 0},${40 + 90 * a * a | 0},${a})`; const h = 10 + 20 * a - Math.random() * 9; g.fillRect(x, 16 - h / 2, 1, h); } });
const winTex = tex(64, 80, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, 'rgba(120,70,40,0)'); r.addColorStop(1, 'rgba(120,70,40,.28)'); g.fillStyle = r; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(60,40,70,.6)'; g.fillRect(30, 0, 4, h); g.fillRect(34, 24, 30, 3); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, 8, h); });
const plateTex = tex(1024, 240, (g, w, h) => {
  g.fillStyle = '#f3f6ff'; g.beginPath(); g.roundRect(0, 0, w, h, 34); g.fill();
  g.fillStyle = '#1c3fa8'; g.beginPath(); g.roundRect(12, 12, w - 24, h - 24, 26); g.fill();
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = '700 66px "Trebuchet MS",Arial,sans-serif';
  g.fillText('3-я улица Строителей', 46, h / 2 + 4, 700); g.font = '700 150px "Trebuchet MS",Arial,sans-serif'; g.textAlign = 'right'; g.fillText('25', w - 46, h / 2 + 8);
});
const moonTex = tex(512, 256, (g, w, h) => { g.fillStyle = '#f4ecd2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(170,160,150,${R(.08, .3)})`; g.beginPath(); g.arc(R(0, w), R(0, h), R(4, 26), 0, 7); g.fill(); } });
const starTex = tex(1024, 512, (g, w, h) => {
  g.fillStyle = '#a9b2c6'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${pick(['60,70,95', '225,230,245'])},${R(.1, .32)})`; g.fillRect(R(0, w), R(0, h), R(4, 34), R(2, 9)); }
  g.fillStyle = '#4a546e'; g.fillRect(0, h * .485, w, h * .035);
  const x = w * .3, y = h * .31, r = g.createRadialGradient(x - 8, y - 8, 4, x, y, 54); r.addColorStop(0, '#59627c'); r.addColorStop(.8, '#8d97ae'); r.addColorStop(1, '#4c566f'); g.fillStyle = r; g.beginPath(); g.ellipse(x, y, 58, 50, 0, 0, 7); g.fill();
  g.fillStyle = '#c8ffd0'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill();
});
const farTex = tex(256, 256, (g) => { g.fillStyle = '#2b3772'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { g.fillStyle = Math.random() < .24 ? pick(['#e8b769', '#d99c58', '#f0cf8d']) : '#1c2658'; g.fillRect(x * 16 + 4, y * 16 + 4, 8, 9); } });

/* ---------- небо, звёзды, снег ---------- */
const skyU = { uRise: { value: 0 } };
const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, fog: false, uniforms: skyU,
  vertexShader: 'varying float y;void main(){y=uv.y;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader: `varying float y;uniform float uRise;void main(){float t=clamp(y*.85+uRise*.42,0.,1.3);
    vec3 a=vec3(.17,.12,.34),b=vec3(.018,.035,.15),c=vec3(.004,.008,.045);
    vec3 k=mix(a,b,smoothstep(.12,.62,t));k=mix(k,c,smoothstep(.6,1.2,t));gl_FragColor=vec4(k,1.);
    #include <colorspace_fragment>
  }` }));
sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

function cloud(n, box, size, frag, extra) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), k = new Float32Array(n);
  for (let i = 0; i < n; i++) { p[i * 3] = R(0, 1); p[i * 3 + 1] = R(0, 1); p[i * 3 + 2] = R(0, 1); k[i] = Math.random(); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 1));
  const u = { uT: { value: 0 }, uBox: { value: box }, uCam: { value: camera.position }, uPx: { value: 1 }, uS: { value: size } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, fragmentShader: frag, vertexShader: `attribute float k;uniform float uT,uPx,uS;uniform vec3 uBox,uCam;varying float vk;varying float vt;void main(){vk=k;vt=uT;${extra}}` }));
  m.frustumCulled = false; scene.add(m); return m;
}
const stars = cloud(420, new THREE.Vector3(1, 1, 1), 1, 'varying float vk,vt;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.96,.9,smoothstep(.5,.1,d)*(.45+.4*sin(vt*1.6+vk*40.)));}',
  'gl_Position=vec4(position.x*2.-1.,position.y*2.4-1.2+.0*uS,1.,1.);gl_Position.y=mod(position.y*2.4-uCam.y*.012,2.4)-1.2;gl_PointSize=(1.2+k*k*2.6)*uPx;');
stars.material.depthTest = false; stars.renderOrder = -9;
const snow = cloud(calm ? 300 : 1500, new THREE.Vector3(60, 60, 60), 1, 'varying float vk,vt;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.95,.97,1.,smoothstep(.5,.12,d)*.85);}',
  `vec3 p=position*uBox;p.y-=uT*(1.6+k*2.2);p.x+=sin(uT*.5+k*30.)*1.4+uT*.4;vec3 o=uCam-vec3(0.,0.,uBox.z*.5+4.);p=mod(p-o+uBox*.5,uBox)-uBox*.5+o;
   vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uPx*uS*(5.+k*7.)*22./-mv.z;`);
snow.renderOrder = 5;

/* ---------- луна ---------- */
const moon = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.MeshBasicMaterial({ map: moonTex, color: 0xd8d4cc, fog: false }));
const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0x9fb0ff, transparent: true, opacity: .4, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
moonHalo.scale.setScalar(4.6); moon.add(moonHalo); scene.add(moon);

/* ---------- двор: собирается под размер экрана ---------- */
const DIG = { 0: '01110 10001 10001 10001 10001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00110 01000 10000 11111', 3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110', 6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00010 01100', ':': '0 0 1 0 1 0 0' };
const LAMP = ['#ffc65c', '#ffbd4f', '#ffd488', '#ffb457', '#ffdc98'].map(C), PARTY = ['#ff4f78', '#ffc64f', '#4fe0b5', '#6f9fff', '#ff8a3d', '#c77dff'].map(C);
const OFF = C('#1c2a63'), GREEN = C('#4dff88');
let CH = 1.22; const box = new THREE.BoxGeometry(1, 1, 1);
const mat = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .9, ...o });
const M = { wall: mat('#4c5ba6'), rib: mat('#6474be'), snow: mat('#cdd9ff', { roughness: 1 }), dark: mat('#39294d'), warm: new THREE.MeshBasicMaterial({ color: 0xffc070 }), metal: mat('#4c5a94', { metalness: .4 }) };
const dummy = new THREE.Object3D();
let L = null, yard = null, cells = [], wins, halos, shown = '', matrixT = -9;
let W, H, asp;

function inst(geo, m, list, shadow) {
  const im = new THREE.InstancedMesh(geo, m, list.length);
  list.forEach(([x, y, z, sx = 1, sy = 1, sz = 1], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); });
  im.castShadow = !!shadow; im.receiveShadow = true; im.frustumCulled = false; return im;
}
const mesh = (g, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o; };
const hits = [];   // невидимые области для нажатия
const hit = (parent, name, g, x, y, z) => { const o = mesh(g, M.dark, x, y, z); o.visible = false; o.userData.film = name; parent.add(o); hits.push(o); return o; };

function buildYard(tall) {
  if (yard) { scene.remove(yard); yard.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); for (let i = hits.length; i--;) if (hits[i].userData.film !== 'moon' && hits[i].userData.film !== 'tree' && hits[i].userData.film !== 'car' && hits[i].userData.film !== 'cans') hits.splice(i, 1); }
  yard = new THREE.Group(); scene.add(yard);
  CH = tall ? .97 : 1.22; const cols = tall ? 15 : 43, rows = tall ? 25 : 11, gh = tall ? 2.9 : 2.3, bw = cols + 1, bh = gh + rows * CH + .5, dp = 9;
  L = { tall, cols, rows, gh, bw, bh };
  const front = mesh(box, M.wall, 0, bh / 2, -dp / 2, bw, bh, dp); front.receiveShadow = true; yard.add(front);
  const pos = (i) => [(i % cols) - cols / 2 + .5, gh + (rows - 1 - (i / cols | 0)) * CH + CH / 2];
  const n = cols * rows, wl = [], hl = [], sl = [];
  for (let i = 0; i < n; i++) { const [x, y] = pos(i); wl.push([x, y, .03, .72, CH * .69, 1]); hl.push([x, y, .12, 1.8, CH * 1.65, 1]); sl.push([x, y - CH * .385, .1, .82, .07, .22]); }
  wins = inst(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: winTex }), wl);
  halos = inst(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), hl);
  for (let i = 0; i < n; i++) { wins.setColorAt(i, OFF); halos.setColorAt(i, C(0)); }
  yard.add(wins, halos, inst(box, M.snow, sl));
  cells = Array.from({ length: n }, () => ({ v: 0, to: 0, d: 0, c: pick(LAMP), p: pick(PARTY), s: R(0, 9), tv: Math.random() > .97 }));
  // рёбра панелей и межэтажные швы дают объём при движении камеры
  const ribs = []; for (let c = 0; c <= cols; c += 2) ribs.push([c - cols / 2 + (c === 0 ? -.3 : 0) + (c >= cols - 1 ? .3 : 0) * 0, bh / 2, .06, .12, bh, .34]);
  for (let r = 0; r <= rows; r++) ribs.push([0, gh + r * CH, .02, bw, .07, .16]);
  yard.add(inst(box, M.rib, ribs));
  // крыша
  const rs = []; for (let x = 0; x < bw * 2; x++) rs.push([-bw / 2 + x * .5 + .25, bh + .16 + .12 * Math.sin(x * .8) + .06 * Math.sin(x * 2.1), -dp / 2 + .1, .52, .62 + .2 * Math.sin(x * .8), dp + .7]);
  yard.add(inst(box, M.snow, rs, true));
  const an = []; for (const [f, h] of [[-.33, 3], [-.28, 2], [.3, 2.6]]) { const x = bw * f; an.push([x, bh + h / 2, -3, .1, h, .1], [x, bh + h - .4, -3, 1.6, .09, .09], [x, bh + h - .9, -3, 1.1, .09, .09]); }
  yard.add(inst(box, M.metal, an));
  // подъезды
  const dz = [], dd = [], ds = []; const doors = tall ? [4.2] : [-14, -2, 8, 16];
  for (const x of doors) { dz.push([x, .95, .06, 1.6, 1.9, .1]); dd.push([x, .85, .1, 1.1, 1.7, .12]); ds.push([x, 2.05, .8, 2.3, .22, 1.7]); }
  yard.add(inst(box, M.warm, dz), inst(box, M.dark, dd), inst(box, M.snow, ds, true));
  // табличка с адресом
  const pw = tall ? 8.6 : 7.4, px = tall ? -2.6 : -8;
  yard.add(mesh(new THREE.PlaneGeometry(pw, pw * .234), new THREE.MeshBasicMaterial({ map: plateTex }), px, tall ? 1.5 : 1.25, .3));
  hit(yard, 'plate', box, px, 1.4, .3).scale.set(pw + .6, 2.4, .5);
  hit(yard, 'windows', box, 0, gh + rows * CH / 2, 0).scale.set(bw, rows * CH, .3);
  // такие же дома вокруг
  const far = new THREE.MeshBasicMaterial({ map: farTex });
  for (const [x, z, w, h] of [[-44, -48, 34, 21], [40, -56, 36, 20], [-14, -80, 30, 24], [26, -92, 26, 31], [-70, -70, 30, 26], [74, -66, 32, 24], [4, -110, 40, 30]]) yard.add(mesh(box, far, x, h / 2 - 1, z, w, h, 8), mesh(box, M.snow, x, h - .8, z, w + .6, .7, 8.6));
  // сугробы
  const gg = new THREE.PlaneGeometry(260, 200, 90, 70); gg.rotateX(-Math.PI / 2); const gp = gg.attributes.position;
  for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i) - 30; gp.setZ(i, z); gp.setY(i, z < 2 && z > -12 ? -.05 : .28 * Math.sin(x * .21 + z * .13) + .2 * Math.sin(x * .47 - z * .31) - .15); }
  gg.computeVertexNormals(); const ground = new THREE.Mesh(gg, M.snow); ground.receiveShadow = true; yard.add(ground);
  shown = '';
}

/* ---------- ёлка (Гринч) ---------- */
const tree = new THREE.Group(), bulbs = []; scene.add(tree);
{
  const green = mat('#1f7358', { flatShading: true });
  tree.add(mesh(new THREE.CylinderGeometry(.28, .36, 1.2, 8), M.dark, 0, .5, 0));
  for (let i = 0; i < 4; i++) { const r = 2.3 - i * .47, h = 2.3 - i * .2, y = 1.9 + i * 1.18; const c = mesh(new THREE.ConeGeometry(r, h, 11), green, 0, y, 0), s = mesh(new THREE.ConeGeometry(r * .62, h * .6, 11), M.snow, 0, y + h * .225, 0); c.rotation.y = s.rotation.y = i * .5; c.castShadow = true; tree.add(c, s); }
  const bg = new THREE.SphereGeometry(.15, 10, 8);
  for (let i = 0; i < 46; i++) { const t = i / 46, a = t * 27, lev = Math.min(3, t * 4 | 0), r = 2.3 - lev * .47, h = 2.3 - lev * .2, f = (t * 4) % 1 * .55; const b = mesh(bg, new THREE.MeshBasicMaterial({ color: PARTY[i % 6] }), Math.cos(a) * r * (1 - f) * 1.02, 1.9 + lev * 1.18 - h / 2 + h * f + .1, Math.sin(a) * r * (1 - f) * 1.02); b.userData.c = PARTY[i % 6]; bulbs.push(b); tree.add(b); }
  const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .28 : .66; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const st = mesh(new THREE.ExtrudeGeometry(sh, { depth: .16, bevelSize: .04, bevelThickness: .04 }), new THREE.MeshBasicMaterial({ color: 0xffd35c }), 0, 6.9, -.08); tree.add(st); tree.userData.star = st;
  hit(tree, 'tree', box, 0, 3.6, 0).scale.set(4.6, 7.6, 4);
}

/* ---------- фонарь и банки с краской (Один дома) ---------- */
const lamp = new THREE.Group(), cans = []; scene.add(lamp);
{
  const pole = mesh(new THREE.CylinderGeometry(.11, .17, 6.6, 8), M.metal, 0, 3.3, 0); pole.castShadow = true;
  lamp.add(pole, mesh(box, M.metal, 1.5, 6.5, 0, 3.2, .14, .14), mesh(box, M.snow, 1.5, 6.63, 0, 3.2, .12, .26), mesh(new THREE.ConeGeometry(.55, .4, 14), M.metal, 3, 6.35, 0), mesh(new THREE.SphereGeometry(.26, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffe0a0 }), 3, 6.12, 0));
  const hl = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xffb760, transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending })); hl.position.set(3, 6.1, .2); hl.scale.setScalar(4.4); lamp.add(hl);
  const pl = new THREE.PointLight(0xffb260, 34, 30, 1.8); pl.position.set(3, 5.8, .8); lamp.add(pl);
  const can = new THREE.CylinderGeometry(.48, .48, 1.05, 18), rim = new THREE.TorusGeometry(.48, .05, 6, 20); rim.rotateX(Math.PI / 2);
  [['#d6284b', .85, 3.1], ['#2f8f6d', 1.95, 2.5]].forEach(([c, x, l]) => {
    const p = new THREE.Group(); p.position.set(x, 6.45, 0); const steel = mat('#b9c3dd', { metalness: .7, roughness: .3 });
    p.add(mesh(new THREE.CylinderGeometry(.028, .028, l, 5), M.dark, 0, -l / 2, 0), mesh(can, steel, 0, -l - .5, 0), mesh(new THREE.CylinderGeometry(.49, .49, .6, 18), mat(c), 0, -l - .55, 0), mesh(rim, steel, 0, -l + .02, 0));
    p.children.forEach(o => o.castShadow = true); lamp.add(p); cans.push({ p, a: 0, k: 0 });
  });
  hit(lamp, 'cans', box, 1.4, 3.6, 0).scale.set(3.4, 5.2, 2);
}

/* ---------- машина времени (Назад в будущее) ---------- */
const car = new THREE.Group(), wheels = []; scene.add(car);
let carTrail;
{
  // профиль сбоку, нос смотрит влево (-x)
  const steel = mat('#d3daea', { metalness: .45, roughness: .36, emissive: 0x2a3252 }), glass = mat('#111a38', { metalness: .3, roughness: .12 });
  const ex = (pts, d, m) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y)); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }); g.translate(0, 0, -d / 2); const o = new THREE.Mesh(g, m); o.castShadow = true; return o; };
  car.add(ex([[-2.6, .5], [-2.62, .86], [-1.1, 1.16], [1.9, 1.24], [2.5, 1.2], [2.56, .55], [2.2, .42], [-2.3, .42]], 2, steel));
  car.add(ex([[-1.15, 1.14], [-.05, 1.8], [.95, 1.82], [2.05, 1.26]], 1.6, glass), ex([[-.12, 1.78], [-.02, 1.86], [.98, 1.88], [1.1, 1.78]], 1.62, steel));
  car.add(mesh(box, mat('#8f99b3', { metalness: .6, roughness: .4 }), .42, 1.5, 0, .12, .74, 1.72));   // стойка
  car.add(mesh(box, M.dark, 0, .72, 0, 5.1, .1, 2.14));
  for (const z of [-.55, .55]) { const v = ex([[1.5, 1.2], [1.75, 1.75], [2.5, 1.72], [2.62, 1.2]], .5, M.metal); v.position.z = z; car.add(v); }   // сопла
  car.add(mesh(new THREE.CylinderGeometry(.16, .22, .55, 12), mat('#f2f5ff'), 1.9, 2, 0));             // мистер Фьюжн
  const blue = new THREE.MeshBasicMaterial({ color: 0x69c8ff });
  for (const z of [-1.08, 1.08]) car.add(mesh(box, blue, .1, .56, z, 4, .05, .05));
  for (const z of [-.72, .72]) car.add(mesh(box, new THREE.MeshBasicMaterial({ color: 0xfff3c8 }), -2.66, .76, z, .08, .16, .42), mesh(box, new THREE.MeshBasicMaterial({ color: 0xff3148 }), 2.62, .86, z, .08, .2, .5));
  const tyre = new THREE.CylinderGeometry(.46, .46, .3, 20), hub = new THREE.CylinderGeometry(.26, .26, .32, 10); tyre.rotateX(Math.PI / 2); hub.rotateX(Math.PI / 2);
  for (const x of [-1.65, 1.65]) for (const z of [-.98, .98]) { const w = new THREE.Group(); w.position.set(x, .46, z); w.add(mesh(tyre, mat('#141a33')), mesh(hub, steel)); wheels.push(w); car.add(w); }
  const tm = new THREE.MeshBasicMaterial({ map: fireTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false });
  carTrail = new THREE.Group(); for (const z of [-.7, .7]) { const g = new THREE.PlaneGeometry(1, .9); g.rotateZ(Math.PI); g.translate(.5, 0, 0); carTrail.add(mesh(g, tm, 2.6, .8, z)); } car.add(carTrail); carTrail.scale.x = .001; carTrail.visible = false;
  hit(car, 'car', box, 0, 1, 0).scale.set(6.2, 3, 3);
}
const tracks = new THREE.Group(); scene.add(tracks);
const trackMat = new THREE.MeshBasicMaterial({ map: fireTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
for (const z of [-.9, .9]) { const g = new THREE.PlaneGeometry(1, 1.5); g.rotateZ(Math.PI); g.translate(-.5, 0, 0); tracks.add(mesh(g, trackMat, 0, .55, z)); const f = new THREE.PlaneGeometry(1, 1.1); f.rotateX(-Math.PI / 2); f.rotateY(Math.PI); f.translate(-.5, 0, 0); tracks.add(mesh(f, trackMat, 0, .45, z)); }

/* ---------- буквы ---------- */
const font = new Font(fontJson), head = new THREE.Group(), letters = []; scene.add(head);
{
  const face = new THREE.MeshStandardMaterial({ color: 0xffd98a, metalness: .25, roughness: .3, emissive: 0xffa63d, emissiveIntensity: .68, envMapIntensity: 2.2, fog: false }), side = new THREE.MeshStandardMaterial({ color: 0xd62f5b, metalness: .2, roughness: .4, emissive: 0x7c1238, emissiveIntensity: .6, fog: false });
  for (const [w, word] of ['С', 'Новым', 'годом!'].entries()) for (const ch of word) {
    const g = new TextGeometry(ch, { font, size: 1, depth: .26, curveSegments: 7, bevelEnabled: true, bevelThickness: .045, bevelSize: .022, bevelSegments: 3 });
    const adv = font.data.glyphs[ch].ha / font.data.resolution; g.translate(-adv / 2, -.35, -.13);
    const o = new THREE.Mesh(g, [face, side]); o.userData = { adv, w }; letters.push(o); head.add(o);
  }
  head.visible = false;
}
function layoutHead() {
  const lines = asp < .95 ? [[0, 1], [2]] : [[0, 1, 2]], sp = .34, ws = [];
  lines.forEach((ln, li) => { let x = 0; ln.forEach((w, k) => { if (k) x += sp; letters.filter(l => l.userData.w === w).forEach(l => { l.userData.x = x + l.userData.adv / 2; l.userData.y = -li * 1.22; x += l.userData.adv; }); }); ws[li] = x; ln.forEach(w => letters.filter(l => l.userData.w === w).forEach(l => l.userData.x -= x / 2)); });
  const vw = L.S * asp, k = Math.min(vw * .86 / Math.max(...ws), L.S * (lines.length > 1 ? .115 : .15) / .85);
  head.scale.setScalar(k); L.headK = k;
  L.headY = L.S * (H < 500 ? .3 : .335) - (lines.length > 1 ? 0 : k * .1);
  const bottom = L.headY - (lines.length - 1) * 1.22 * k - k * .85;     // ниже начинается текст
  $('msg').style.top = Math.round(H * (.5 - bottom / L.S)) + 'px';
  if (phase === 'show') letters.forEach(l => { gsap.killTweensOf([l.position, l.rotation, l.scale]); l.position.set(l.userData.x, l.userData.y, 0); l.rotation.set(0, 0, 0); l.scale.setScalar(1); });
}

/* ---------- салют ---------- */
const N = 100, TR = 7, fw = [];
{
  const g = new THREE.BufferGeometry(), d = new Float32Array(N * TR * 3), k = new Float32Array(N * TR), r = new Float32Array(N * TR);
  for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + .5) / N, a = i * 2.39996, s = Math.sqrt(1 - y * y), v = R(.82, 1.05), m = Math.random(); for (let j = 0; j < TR; j++) { const n = i * TR + j; d.set([Math.cos(a) * s * v, y * v, Math.sin(a) * s * v], n * 3); k[n] = j / TR; r[n] = m; } }
  g.setAttribute('position', new THREE.BufferAttribute(d, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 1)); g.setAttribute('r', new THREE.BufferAttribute(r, 1));
  for (let i = 0; i < 9; i++) {
    const u = { uT: { value: 0 }, uA: { value: C(0) }, uB: { value: C(0) }, uV: { value: 1 }, uPx: { value: 1 }, uDim: { value: 1 } };
    const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u,
      vertexShader: 'attribute float k,r;uniform float uT,uV,uPx;varying float a,m;void main(){float t=max(0.,uT-k*.22);float e=(1.-exp(-2.3*t))/2.3;vec3 p=position*uV*e*2.3+vec3(0.,-uV*.13*t*t,0.);a=(1.-smoothstep(1.,2.2+r*.5,uT))*(1.-k*.85);a*=uT>1.1?.65+.35*sin(uT*34.+r*80.):1.;m=r;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uPx*(1.-k*.6)*uV*18./-mv.z*3.2;}',
      fragmentShader: 'uniform vec3 uA,uB;uniform float uDim;varying float a,m;void main(){float d=length(gl_PointCoord-.5);float s=smoothstep(.5,.05,d);gl_FragColor=vec4(mix(uA,uB,step(.7,m))*1.5+smoothstep(.25,0.,d)*.5,a*s*uDim);}' }));
    p.visible = false; p.frustumCulled = false;
    const roc = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color: 0xffe2a8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); roc.visible = false; roc.scale.set(.5, 2.4, 1);
    scene.add(p, roc); fw.push({ p, u, roc, busy: false });
  }
}
function salute(tx) {
  const f = fw.find(f => !f.busy); if (!f) return; f.busy = true;
  const up = rig.rise > .5, vw = L.S * asp, x = tx ?? R(-.46, .46) * vw, z = up ? -L.S * .3 : -13;
  const y1 = up ? camY() + R(-.12, .44) * L.S : L.bh + R(.02, .2) * L.S, y0 = up ? camY() - L.S * .7 : L.bh * .6;
  f.roc.position.set(x, y0, z); f.roc.visible = !calm; f.u.uA.value.copy(pick(PARTY)); f.u.uB.value.copy(pick(PARTY)); f.u.uV.value = L.S * R(.15, .24); f.u.uDim.value = up ? .75 : 1; f.u.uT.value = 0;
  gsap.timeline({ onComplete() { f.p.visible = false; f.busy = false; } })
    .to(f.roc.position, { y: y1, duration: calm ? .01 : R(.7, 1), ease: 'power2.out' })
    .add(() => { f.roc.visible = false; f.p.position.set(x, y1, z); f.p.visible = true; boomLight.color.copy(f.u.uA.value); boomLight.position.set(x, y1, 14); gsap.fromTo(boomLight, { intensity: 22 }, { intensity: 0, duration: 1.1, ease: 'power2.out', overwrite: true }); })
    .to(f.u.uT, { value: 2.7, duration: 2.7, ease: 'none' });
}

/* ---------- кадр под экран ---------- */
const rig = { rise: 0, intro: calm ? 0 : 1, px: 0, py: 0 }, ptr = { x: 0, y: 0 };
const camY = () => L.S * L.gf + rig.rise * (L.bh + L.S * .43 - L.S * L.gf);
const place = {};
function resize() {
  W = innerWidth; H = innerHeight; asp = W / H;
  const tall = asp < .95; if (!L || L.tall !== tall) buildYard(tall);
  const low = H < 500, gnd = tall ? .27 : low ? .27 : .25, top = low ? .15 : .19;
  L.S = Math.max(L.bh / (1 - gnd - top), L.bw / (.9 * asp)); L.gf = .5 - gnd; L.dist = L.S / 2 / TAN;
  const u = L.S / 27, half = z => (L.dist - z) * TAN * asp;
  const zt = L.S * .26, zc = L.S * .36, zl = L.S * .2;
  place.k = u * (tall ? .7 : 1);
  tree.position.set(half(zt) * (tall ? .8 : .83), 0, zt); tree.scale.setScalar(place.k * (tall ? .84 : .86));
  place.car = { x: half(zc) * (tall ? .02 : .34), z: zc, k: place.k * (tall ? .8 : .72) }; if (phase !== 'show') { car.position.set(place.car.x, 0, zc); car.rotation.set(0, .24, 0); } car.scale.setScalar(place.car.k);
  lamp.position.set(-half(zl) * (tall ? .93 : .9), 0, zl); lamp.scale.setScalar(place.k * (tall ? .95 : .86));
  tracks.position.set(place.car.x, 0, zc); tracks.scale.set(1, place.car.k, place.car.k);
  scene.fog.near = L.dist * 1.05; scene.fog.far = L.dist + 150;
  moonLight.position.set(-L.S * .5, L.S * .9, L.S * .9); moonLight.target.position.set(0, 0, L.S * .2);
  const sc = moonLight.shadow.camera; sc.left = sc.bottom = -L.S; sc.right = sc.top = L.S; sc.far = L.S * 4; sc.updateProjectionMatrix();
  windowGlow.position.set(0, L.bh * .45, L.S * .2);
  camera.aspect = asp; camera.updateProjectionMatrix(); applySize(); layoutHead();
  const b = snow.material.uniforms.uBox.value; b.set(Math.max(50, L.S * asp * 1.5), L.S * 1.4, L.dist * 1.1); snow.material.uniforms.uS.value = L.S / 27;
}
function applySize() {
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); composer.setPixelRatio(dpr); composer.setSize(W, H);
  const px = dpr * H / 768; snow.material.uniforms.uPx.value = px * .55; stars.material.uniforms.uPx.value = dpr; fw.forEach(f => f.u.uPx.value = px);
}

/* ---------- окна ---------- */
function show(text) {
  const key = text.join('|'); if (key === shown) return; shown = key;
  const on = new Set(), hgt = text.length * 8 - 1, gap = L.tall ? 2 : 1; let r0 = Math.floor((L.rows - hgt) / 2);
  for (const line of text) { let w = -gap; for (const ch of line) w += (ch === ':' ? 1 : 5) + gap; let c0 = Math.floor((L.cols - w) / 2);
    for (const ch of line) { const m = DIG[ch].split(' '); m.forEach((s, r) => [...s].forEach((b, c) => { if (b === '1') on.add((r0 + r) * L.cols + c0 + c); })); c0 += m[0].length + gap; } r0 += 8; }
  cells.forEach((c, i) => { const t = on.has(i) ? 1 : 0; if (t !== c.to) { c.to = t; c.d = T + R(0, calm ? 0 : .17); } });
}
const cA = C(0), cB = C(0);
function paintWindows(dt) {
  const mt = T - matrixT, raining = mt < 1.7;
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i]; if (T > c.d) c.v += (c.to - c.v) * Math.min(1, dt * 15);
    let v = c.v; cA.copy(phase === 'wait' && !early ? c.c : c.p);
    if (raining) { const col = i % L.cols, row = i / L.cols | 0, sp = 9 + (col * 7 % 5) * 2.4, hd = mt * sp * (L.rows / 14) - (col * 13 % 9) * .6, k = hd - row; const len = L.rows * .45; const g = k >= 0 && k < len ? 1 - k / len : 0; v = Math.max(g, v * Math.max(0, (mt - 1.2) * 2)); if (g > .02) { cA.copy(GREEN); if (k < 1) cA.set(0xe8fff0); } }
    if (v < .02 && c.tv) { v = .22 + .1 * Math.sin(T * 6 + c.s) * Math.sin(T * 2.3); cA.set(0x7fa6ff); }
    wins.setColorAt(i, cB.copy(OFF).lerp(cA, v).multiplyScalar(1 + v * .45)); halos.setColorAt(i, cB.copy(cA).multiplyScalar(v * .42));
  }
  wins.instanceColor.needsUpdate = halos.instanceColor.needsUpdate = true;
}

/* ---------- отсылки ---------- */
const FILMS = {
  plate: ['«Ирония судьбы»', 'Дом 25 есть в каждом городе. Проверь, твой ли это.'],
  cans: ['«Один дома»', 'Банки с краской. Под фонарём лучше пригнуться.'],
  moon: ['«Звёздные войны»', 'Кажется, это всё-таки не луна.'],
  tree: ['«Гринч»', 'Огоньки украдены. Сейчас он передумает.'],
  car: ['«Назад в будущее»', 'Она приедет в 2027-й раньше всех.'],
  windows: ['«Матрица»', 'Весь этот дом состоит из кода.'],
};
const found = new Set(); let toastT, deathStar = false;
function film(name) {
  found.add(name); const [t, d] = FILMS[name], all = found.size === 6;
  $('film').textContent = t; $('fact').textContent = d; $('toast').classList.add('on');
  $('count').textContent = all ? 'Все шесть фильмов найдены!' : `Найдено фильмов: ${found.size} из 6`;
  clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 4200);
  if (all && !film.done) { film.done = true; for (let i = 0; i < 6; i++) gsap.delayedCall(.6 + i * .25, salute); }
  if (name === 'cans') cans.forEach((c, i) => gsap.delayedCall(i * .14, () => c.k += 3.4));
  if (name === 'windows') matrixT = T;
  if (name === 'moon') { deathStar = !deathStar; gsap.timeline().to(moon.rotation, { y: '+=' + Math.PI, duration: calm ? 0 : .45, ease: 'power2.in' }).add(() => { moon.material.map = deathStar ? starTex : moonTex; moon.rotation.y = -1.9 - Math.PI; }).to(moon.rotation, { y: -1.9, duration: calm ? 0 : .8, ease: 'power3.out' }); }
  if (name === 'tree') { gsap.killTweensOf(bulbs.map(b => b.scale)); const s = [...bulbs, tree.userData.star].map(b => b.scale); gsap.timeline().to(s, { x: .01, y: .01, z: .01, duration: .16, stagger: .014, ease: 'power2.out' }).to(s, { x: 1, y: 1, z: 1, duration: .45, stagger: { each: .012, from: 'end' }, ease: 'back.out(2.5)' }, '+=1'); }
  if (name === 'car' && !hop?.isActive()) hop = gsap.timeline().to(wheels.map(w => w.rotation), { x: i => (i % 2 ? -1 : 1) * Math.PI / 2, duration: .4, ease: 'power3.inOut' }).to(car.position, { y: 2.2 * place.car.k, duration: .7, ease: 'power3.out' }, .12).to(car.rotation, { z: -.12, duration: .5, ease: 'power2.out' }, .12).to(car.position, { y: 0, duration: .8, ease: 'power2.inOut' }, 1.5).to(car.rotation, { z: 0, duration: .8, ease: 'power2.inOut' }, 1.5).to(wheels.map(w => w.rotation), { x: 0, duration: .4, ease: 'power3.inOut' }, 1.8);
}
let hop;
hit(moon, 'moon', new THREE.SphereGeometry(1.25, 12, 8), 0, 0, 0);
const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(); let down = null;
const probe = e => { v2.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(v2, camera); return ray.intersectObjects(hits, false)[0]?.object.userData.film; };
canvas.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
canvas.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 14) return; if (phase === 'show') { if (rig.rise > .9) salute((e.clientX / W - .5) * L.S * asp * 1.2); return; } const f = probe(e); if (f) film(f); });
addEventListener('pointermove', e => { ptr.x = e.clientX / W * 2 - 1; ptr.y = e.clientY / H * 2 - 1; if (e.pointerType === 'mouse' && e.target === canvas) canvas.style.cursor = phase !== 'show' && probe(e) ? 'pointer' : ''; });

/* ---------- сценарий ---------- */
let phase = 'wait', early = false, T = 0, tl = null, nextShot = 0, said = '';
const reached = () => Date.now() >= TARGET;
const setText = (t, s) => { if ($('title').textContent !== t) $('title').textContent = t; if ($('sub').textContent !== s) $('sub').textContent = s; };

function tick() {
  if (phase === 'wait' && reached()) midnight();
  if (phase !== 'wait' ) { if (phase === 'party' || early) show(L.tall ? ['20', '27'] : ['2027']); else if (!reached()) clock(); return; }
  const s = clock();
  if (s <= 60) setText('Загадывай желание', 'Осталось меньше минуты');
  else if (s <= 300) setText('Осталось пять минут', 'Как в «Карнавальной ночи»');
  else setText('До Нового года', 'Полночь по UTC+5');
}
function clock() {
  const s = Math.max(0, Math.ceil((TARGET - Date.now()) / 1000)), p = n => String(n).padStart(2, '0'), a = [p(Math.min(99, s / 3600 | 0)), p((s / 60 | 0) % 60), p(s % 60)];
  show(L.tall ? a : [a.join(':')]); const m = a[0] + a[1]; if (m !== said) { said = m; $('live').textContent = `До Нового года ${+a[0]} ч ${+a[1]} мин`; } return s;
}
function midnight() {
  phase = 'party'; matrixT = T; setText('Наступил 2027-й', 'Для тебя есть поздравление'); $('live').textContent = 'Новый год наступил';
  $('openLabel').textContent = 'Открыть поздравление'; $('open').classList.add('ready');
  for (let i = 0; i < 5; i++) gsap.delayedCall(1.2 + i * .22, salute); nextShot = T + 3;
}
const ui = ['#top', '#bottom'];
function open() {
  if (phase === 'show') return;
  early = false; const wasParty = phase === 'party'; phase = 'show'; hop?.kill(); $('toast').classList.remove('on'); $('open').blur();
  wheels.forEach(w => w.rotation.x = 0); car.position.set(place.car.x, 0, place.car.z); car.rotation.set(0, .24, 0);
  const lines = $('msg').children, b = place.car, out = -L.S * asp * .85, back = letters.map(() => [R(-6, 6), R(-5, 3), R(-14, 9)]);
  letters.forEach((l, i) => { l.position.set(...back[i]); l.rotation.set(R(-3, 3), R(-4, 4), R(-2, 2)); l.scale.setScalar(.01); });
  gsap.set('#msg', { visibility: 'visible' }); gsap.set(lines, { autoAlpha: 0 });
  tl?.kill(); tl = gsap.timeline({ defaults: { ease: 'power3.out' }, onComplete: skyPass });
  tl.to(ui, { autoAlpha: 0, duration: .25 }, 0);
  if (calm) {
    tl.to('#flash', { opacity: 1, duration: .3 }).add(() => { early = true; rig.rise = 1; head.visible = true; letters.forEach(l => { l.position.set(l.userData.x, l.userData.y, 0); l.rotation.set(0, 0, 0); l.scale.setScalar(1); }); }).to('#flash', { opacity: 0, duration: .5 }).to(lines, { autoAlpha: 1, duration: .4, stagger: .15 });
    return;
  }
  // разгон: машина вздрагивает, уходит влево и оставляет огненный след
  tl.to(car.rotation, { y: 0, duration: .35, ease: 'power2.inOut' }, 0)
    .to(car.position, { x: '+=' + .5 * b.k, duration: .4, ease: 'power2.inOut' }, 0)
    .to(car.position, { x: out, duration: .95, ease: 'power3.in' }, .45)
    .to(car.rotation, { z: -.05, duration: .3 }, .45)
    .set(trackMat, { opacity: 1 }, .8).fromTo(tracks.scale, { x: .01 }, { x: b.x - out, duration: .6, ease: 'power3.in' }, .8)
    .to('#flash', { opacity: 1, duration: .07, ease: 'none' }, 1.36).to('#flash', { opacity: 0, duration: .6, ease: 'power2.out' }, 1.44)
    .set(car, { visible: false }, 1.42).to(trackMat, { opacity: 0, duration: 1.7, ease: 'power1.in' }, 2);
  let up = 2;
  if (!wasParty) { tl.add(() => { matrixT = T; early = true; }, 1.5); for (let i = 0; i < 5; i++) tl.add(() => salute(), 2.7 + i * .2); up = 4.4; }
  else tl.add(() => { early = true; }, 1.4);
  tl.addLabel('up', up).to(rig, { rise: 1, duration: 2.1, ease: 'power3.inOut' }, 'up').set(head, { visible: true }, 'up+=.7');
  letters.forEach((l, i) => { const at = `up+=${(.85 + i * .07).toFixed(2)}`; tl.to(l.scale, { x: 1, y: 1, z: 1, duration: .7 }, at).to(l.position, { x: l.userData.x, y: l.userData.y, z: 0, duration: 1.5, ease: 'expo.out' }, at).to(l.rotation, { x: 0, y: 0, z: 0, duration: 1.7, ease: 'back.out(1.3)' }, at); });
  tl.fromTo(lines, { y: 18, filter: 'blur(6px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: .8, stagger: .28 }, 'up+=2.5');
  tl.add(() => { $('greet').focus({ preventScroll: true }); for (let i = 0; i < 3; i++) gsap.delayedCall(i * .3, salute); }, 'up+=2.4');
}
// в небе машина время от времени пролетает за буквами
let pass;
function skyPass() {
  if (phase !== 'show' || calm) return; pass?.kill(); const vw = L.S * asp, dir = Math.random() < .5 ? 1 : -1, k = place.car.k * .8, z = -L.S * .16, y = camY() + L.S * R(-.33, -.24);
  wheels.forEach((w, i) => w.rotation.x = (i % 2 ? -1 : 1) * Math.PI / 2);
  pass = gsap.timeline({ delay: 1.2, repeat: -1, repeatDelay: 7, onStart: () => { car.visible = true; carTrail.visible = true; } })
    .set(car.rotation, { y: dir > 0 ? Math.PI : 0, x: 0, z: .1 }, 0).set(carTrail.scale, { x: 9 }, 0)
    .fromTo(car.position, { x: -dir * vw * 1.1, y, z }, { x: dir * vw * 1.5, duration: 3.4, ease: 'power1.inOut' }, 0)
    .fromTo(car.position, { y }, { y: y + L.S * .13, duration: 3.4, ease: 'sine.inOut' }, 0);
}
function home() {
  if (phase !== 'show') return; tl?.kill(); pass?.kill(); tracks.scale.x = .01; trackMat.opacity = 0; $('flash').style.opacity = 0;
  carTrail.visible = false; wheels.forEach(w => w.rotation.x = 0); const b = place.car;
  tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.to($('msg').children, { autoAlpha: 0, duration: .2 }, 0).set('#msg', { visibility: 'hidden' })
    .to(letters.map(l => l.scale), { x: .01, y: .01, z: .01, duration: .3, stagger: .015, ease: 'power2.in' }, 0).set(head, { visible: false })
    .to(rig, { rise: 0, duration: calm ? 0 : 1.5, ease: 'power3.inOut' }, .1)
    .add(() => { early = false; phase = 'wait'; car.visible = true; car.rotation.set(0, .24, 0); if (!reached()) $('openLabel').textContent = 'Открыть ещё раз'; }, calm ? .1 : .8)
    .fromTo(car.position, { x: L.S * asp, y: 0, z: b.z }, { x: b.x, duration: calm ? 0 : 1.3 }, calm ? .1 : .82)
    .to(ui, { autoAlpha: 1, duration: .3 }, calm ? .1 : 1.3).add(() => $('open').focus({ preventScroll: true }));
}
$('open').onclick = open; $('home').onclick = home;
$('salute').onclick = () => { for (let i = 0; i < 5; i++) gsap.delayedCall(i * .14, salute); };

/* ---------- цикл ---------- */
const timer = new THREE.Timer(); timer.connect(document);
const mv = new THREE.Vector3(); let acc = 0, frames = 0, step = 0;
function loop() {
  timer.update(); const raw = timer.getDelta(), dt = Math.min(raw, .05); T += dt;
  // слабое устройство: сперва убираем свечение, потом плотность пикселей
  if (T > 2 && step < 3 && raw < .5) { acc += raw; if (++frames === 50) { if (acc / 50 > .026) { step++; if (step === 1) useBloom = false; else if (step === 2) { dpr = Math.min(dpr, 1.25); applySize(); } else { dpr = 1; renderer.shadowMap.autoUpdate = false; applySize(); } } acc = frames = 0; } }
  tick(); paintWindows(dt);
  const s = calm ? 0 : 1, e = 1 - Math.exp(-dt * 3.2);
  rig.px += (ptr.x - rig.px) * e; rig.py += (ptr.y - rig.py) * e;
  const cy = camY(), sway = Math.sin(T * .22) * .035 * s, yaw = (.13 * (1 - rig.rise) + sway + rig.px * .05 * s) + rig.intro * .5, d = L.dist * (1 + rig.intro * .28);
  camera.position.set(Math.sin(yaw) * d, cy + (-rig.py * .025 * s + Math.sin(T * .17) * .006 * s) * L.S + rig.intro * L.S * .22, Math.cos(yaw) * d); camera.lookAt(0, cy, 0);
  camera.updateMatrixWorld();
  // луна держится у края крыши, в небе уходит вниз за угол
  const mr = L.S * (L.tall ? .052 : .066), md = L.dist + 60;
  const nx = THREE.MathUtils.lerp(L.tall ? .7 : .74, .8, rig.rise), ny = THREE.MathUtils.lerp(L.tall ? .62 : H < 500 ? .72 : .7, -.52, rig.rise);
  mv.set(nx, ny, .5).unproject(camera).sub(camera.position).normalize().multiplyScalar(md); moon.position.copy(camera.position).add(mv); moon.scale.setScalar(mr * md / L.dist * (1 + rig.rise * .25));
  if (!gsap.isTweening(moon.rotation)) moon.rotation.y = deathStar ? -1.9 + Math.sin(T * .2) * .1 : T * .03;
  for (const c of cans) { c.k += (-c.a * 9 - c.k * .32) * dt; c.a += c.k * dt; c.p.rotation.z = c.a * .55 + Math.sin(T * 1.3 + c.p.position.x) * .035 * s; }
  bulbs.forEach((b, i) => b.material.color.copy(b.userData.c).multiplyScalar(.75 + .55 * Math.sin(T * 2.6 + i * 1.7)));
  tree.userData.star.rotation.y = T * .8 * s;
  windowGlow.intensity = 5 * L.S / 27; windowGlow.color.set(phase === 'wait' ? 0xffb45e : 0xff9fb0);
  if (carTrail.visible) carTrail.children.forEach((c, i) => c.scale.y = .8 + .35 * Math.sin(T * 40 + i * 2));
  if (head.visible) { head.position.set(0, cy + L.headY, 0); head.rotation.set(rig.py * .1 * s, rig.px * .22 * s + Math.sin(T * .6) * .06 * s, 0); if (phase === 'show' && !tl?.isActive() && !calm) letters.forEach((l, i) => l.position.y = l.userData.y + Math.sin(T * 1.7 - i * .45) * .035); }
  if ((phase === 'party' || (phase === 'show' && rig.rise > .95)) && T > nextShot) { salute(); nextShot = T + (calm ? 4 : phase === 'party' ? R(.5, 1.2) : R(1.2, 2.4)); }
  skyU.uRise.value = rig.rise; snow.material.uniforms.uT.value = stars.material.uniforms.uT.value = calm ? T * .3 : T;
  if (useBloom) composer.render(); else renderer.render(scene, camera);
}
addEventListener('resize', resize); resize();
window.__card = { film, get info() { const xy = o => { o.getWorldPosition(mv).project(camera); return [(mv.x + 1) / 2 * W | 0, (1 - mv.y) / 2 * H | 0]; }; return { at: Object.fromEntries(hits.map(h => [h.userData.film, xy(h)])), calls: renderer.info.render.calls, step, useBloom, phase, found: [...found] }; } };
if (!calm) { gsap.to(rig, { intro: 0, duration: 2.4, ease: 'power3.out' }); }
gsap.from(ui, { autoAlpha: 0, y: i => i ? 14 : -14, duration: .7, delay: calm ? 0 : .9, stagger: .12, ease: 'power3.out' });
gsap.to('#veil', { opacity: 0, duration: .7, ease: 'power2.out', onComplete: () => $('veil').remove() });
renderer.setAnimationLoop(loop);
