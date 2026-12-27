// The house style: solid, vivid shapes, two clean steps of shade, and one steady ink line around every object.
// Everything on screen goes through here, so anything the toolkit adds matches automatically.
import * as THREE from "three";
import { beyond, KINDS } from "./skies.js";

export const INK = {
  ink: 0x1d1030, cream: 0xffe9b0, chilli: 0xec2f22, turmeric: 0xffb01f, teal: 0x0fa08f, pink: 0xff8f96,
  sky: 0x5cc6e8, leaf: 0x5fae35, brown: 0xa9592a, skinA: 0xc67a43, skinB: 0x98552f, skinC: 0xe6a268, steel: 0xc9d8dc, white: 0xfffaf0, navy: 0x2b5fb8, plum: 0x7d3f9e,
};
export const uniforms = { dot: { value: 6 } }; // kept for anything that wants comic dots of the right size

// light and shade: one hard step, painted on the object itself, so nothing crawls when the camera moves
const shading = /* glsl */ `
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float d = dot( normal, lightDirection );
  return vec3( smoothstep( 0.0, 0.02, d ) );
}`;

const cache = new Map();
/** One flat ink. Same colour, same material, so a whole room costs very few materials. */
export function ink(color, extra = {}) {
  const hex = typeof color === "string" ? INK[color] : color;
  const key = `${hex}|${extra.key ?? ""}|${extra.side ?? ""}`;
  if (cache.has(key)) return cache.get(key);
  const { key: _k, ...props } = extra;
  // both sides are always drawn: a shape made inside out, or left open, must never be a hole you can see through
  const mat = new THREE.MeshToonMaterial({ color: hex, side: THREE.DoubleSide, shadowSide: THREE.BackSide, ...props });
  mat.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <gradientmap_pars_fragment>", shading); };
  mat.customProgramCacheKey = () => "solid";
  cache.set(key, mat);
  return mat;
}

export function lights(scene, half = 9) {
  scene.add(new THREE.AmbientLight(new THREE.Color(0.5, 0.45, 0.66), Math.PI));
  const sun = new THREE.DirectionalLight(new THREE.Color(0.62, 0.62, 0.4), Math.PI);
  sun.position.set(-5, 9, 7);
  sun.target.position.set(0, 0, -0.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: 7, bottom: -7, near: 1, far: 24 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
}

/* Lines. Every object has a number. The scene is drawn a second time with the numbers for colours, and wherever two
   numbers meet, the page is inked. So a line has no gaps, keeps one width, and stays put when the camera moves. */
let last = 0;
/** Number the shapes under root. Joined: shapes of one ink on one part (the fingers of a glove) count as one object. */
export function outline(root, joined = false) {
  const same = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.userData.part) return;
    const key = joined ? `${o.parent.uuid}|${o.material.uuid}` : o.uuid;
    if (!same.has(key)) same.set(key, ++last);
    o.userData.part = same.get(key);
  });
}

/** Draws the scene solid, then its lines on top. */
export function createPress(renderer) {
  const size = new THREE.Vector2();
  const color = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const parts = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false });
  // a mesh that bake() made of many objects carries their numbers itself, in "part"; any other mesh has one, in "own"
  const numbers = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { own: { value: 0 }, plain: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float part; uniform float own; flat varying float id;
      void main() {
        id = part + own;
        vec4 at = vec4( position, 1.0 );
        #ifdef USE_INSTANCING
          at = instanceMatrix * at;
        #endif
        gl_Position = projectionMatrix * modelViewMatrix * at;
      }`,
    fragmentShader: /* glsl */ `
      flat varying float id; uniform float plain;
      void main() { float n = floor( id + 0.5 ); gl_FragColor = vec4( mod( n, 256.0 ) / 255.0, floor( n / 256.0 ) / 255.0, plain, 1.0 ); }`,
  });
  const number = function (_r, _s, _c, _g, material) {
    if (material !== numbers) return;
    // layer 1 is for glows and markers: they hide lines, and never get one. What is black already needs none either
    const glow = this.layers.mask & 2, black = this.material.color?.getHex() === INK.ink;
    numbers.uniforms.own.value = this.userData.part ?? 0;
    numbers.uniforms.plain.value = glow ? 1 : black ? 0.4 : 0;
    numbers.uniformsNeedUpdate = true;
  };
  const see = (o) => {
    if (!o.isMesh || o.userData.seen) return;
    o.userData.seen = true;
    o.onBeforeRender = number;
    if (!o.geometry.attributes.part) o.userData.part ??= ++last;
    if (o.material.transparent) o.layers.set(2); // glass: painted, but it neither has lines nor hides them
  };
  renderer.setClearColor(0x000000, 0);
  const mat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tColor: { value: color.texture }, tParts: { value: parts.texture }, line: { value: 2 }, px: { value: new THREE.Vector2() }, dot: uniforms.dot,
      ink: { value: new THREE.Color(INK.ink) }, rayA: { value: new THREE.Color(INK.chilli) }, rayB: { value: new THREE.Color(0xb91f1c) }, aspect: { value: 1 },
      kind: { value: 0 }, skyTop: { value: new THREE.Color() }, skyLow: { value: new THREE.Color() }, far: { value: new THREE.Color() }, moon: { value: new THREE.Color() }, hasMoon: { value: 0 },
      night: { value: 0 }, iris: { value: 9 }, irisAt: { value: new THREE.Vector2(0.5, 0.5) },
    },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }",
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D tColor, tParts; uniform vec2 px, irisAt; uniform float line, dot, aspect, night, iris; uniform vec3 ink, rayA, rayB;
      ${beyond}
      /** How much ink here: the share of a small ring around this point that belongs to another object. */
      float inked() {
        vec3 me = texture2D( tParts, vUv ).rgb;
        if ( me.b > 0.5 ) return 0.0;
        float other = 0.0;
        for ( int i = 0; i < 16; i ++ ) {
          float a = float( i ) * 0.785398 + ( i < 8 ? 0.0 : 0.3927 );
          vec3 it = texture2D( tParts, vUv + vec2( cos( a ), sin( a ) ) * px * line * ( i < 8 ? 1.0 : 0.55 ) ).rgb;
          vec2 gap = abs( it.rg - me.rg );
          other += ( it.b < 0.2 && gap.x + gap.y > 0.002 ) ? 1.0 : 0.0;
        }
        return smoothstep( 0.5, 3.5, other );
      }
      void main() {
        vec4 s = texture2D( tColor, vUv );
        // the page behind the set: comic rays, with printed dots growing towards the edges. It never moves.
        vec2 q = ( vUv - vec2( 0.5, 0.62 ) ) * vec2( aspect, 1.0 );
        vec3 page = mix( rayA, rayB, step( 0.0, sin( atan( q.y, q.x ) * 18.0 ) ) );
        vec2 g = mat2( 0.7071, -0.7071, 0.7071, 0.7071 ) * ( vUv / px ) / ( dot * 3.2 );
        float r = length( fract( g ) - 0.5 ), want = clamp( length( q ) * 0.62 - 0.12, 0.0, 0.46 );
        if ( kind > 0 ) { page = beyond( vUv, aspect ); want *= 0.55; }
        page = mix( page, page * ( kind > 0 ? 0.88 : 0.72 ), 1.0 - smoothstep( want - 0.05, want + 0.05, r ) );
        vec3 c = s.rgb + ( 1.0 - min( s.a, 1.0 ) ) * page;
        c = max( mix( vec3( c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722 ), c, 1.14 ), 0.0 );
        c = mix( c, ink, inked() );
        c *= mix( vec3( 1.0 ), vec3( 0.07, 0.09, 0.22 ), night );
        float hole = length( ( vUv - irisAt ) * vec2( aspect, 1.0 ) );
        c = mix( c, ink * 0.55, smoothstep( iris, iris + px.y * 2.5, hole ) );
        gl_FragColor = vec4( c, 1.0 );
        #include <colorspace_fragment>
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const flat = new THREE.Scene().add(quad);
  const eye = new THREE.Camera();
  let width = 2;
  return {
    /** night, iris, irisAt and the two sky inks (rayA, rayB) can be set from outside. */
    look: mat.uniforms,
    /** What is seen beyond the set: a sky from skies.js, or null for the comic rays. */
    beyond(sky) {
      const u = mat.uniforms;
      u.kind.value = sky ? KINDS.indexOf(sky.kind) : 0;
      if (!sky) return;
      u.skyTop.value.set(sky.top); u.skyLow.value.set(sky.low); u.far.value.set(sky.far); u.hasMoon.value = sky.moon === null ? 0 : 1; u.moon.value.set(sky.moon ?? 0);
    },
    resize() {
      renderer.getDrawingBufferSize(size);
      color.setSize(size.x, size.y); const fine = renderer.getPixelRatio() < 1.5 ? 2 : 1; parts.setSize(size.x * fine, size.y * fine); // twice as fine on a coarse screen, or thin lines break up
      mat.uniforms.px.value.set(1 / size.x, 1 / size.y);
      mat.uniforms.aspect.value = size.x / size.y;
      const unit = Math.max(0.8, Math.min(size.x, size.y) / 720);
      width = Math.max(1.7 * unit, 1.45 * renderer.getPixelRatio()); // never thin on a sharp phone screen
      uniforms.dot.value = 5.2 * unit;
    },
    /** far: how many metres away the subject is. Lines are a little bolder in a close-up. */
    print(scene, camera, far = 11) {
      scene.traverse(see);
      camera.layers.enable(1); camera.layers.enable(2);
      renderer.setRenderTarget(color);
      renderer.render(scene, camera);
      const shadows = renderer.shadowMap.autoUpdate, wanted = renderer.shadowMap.needsUpdate;
      renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false;
      camera.layers.disable(2);
      scene.overrideMaterial = numbers;
      renderer.setRenderTarget(parts);
      renderer.render(scene, camera);
      scene.overrideMaterial = null;
      renderer.shadowMap.autoUpdate = shadows; renderer.shadowMap.needsUpdate = wanted;
      mat.uniforms.line.value = width * THREE.MathUtils.clamp(10 / far, 0.8, 1.7);
      renderer.setRenderTarget(null);
      renderer.render(flat, eye);
    },
  };
}

/** A shoe print, drawn the same way on the floor and on the player's card. */
export function drawSole(g, shape, s, color) {
  g.save();
  g.scale(s, s);
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(50, 34, 21, 28, 0, 0, 7);
  g.fill();
  g.beginPath();
  g.ellipse(50, 80, 15, 14, 0, 0, 7);
  g.fill();
  g.fillRect(40, 55, 20, 18);
  g.globalCompositeOperation = "destination-out";
  g.lineWidth = 4.5;
  g.beginPath();
  if (shape === "star") for (let i = 0; i < 10; i++) { const r = i % 2 ? 7 : 17, a = (i * Math.PI) / 5 - Math.PI / 2; g.lineTo(50 + r * Math.cos(a), 34 + r * Math.sin(a)); }
  if (shape === "heart") { g.moveTo(50, 50); g.bezierCurveTo(24, 34, 32, 12, 50, 25); g.bezierCurveTo(68, 12, 76, 34, 50, 50); }
  if (shape === "dots") for (const [x, y] of [[42, 20], [58, 20], [40, 34], [60, 34], [50, 27], [50, 42], [42, 50], [58, 50]]) { g.moveTo(x + 4, y); g.arc(x, y, 4, 0, 7); }
  if (["star", "heart", "dots"].includes(shape)) { g.closePath(); g.fill(); }
  if (shape === "stripes") for (let y = 14; y < 58; y += 10) { g.moveTo(24, y); g.lineTo(76, y); }
  if (shape === "waves") for (let y = 14; y < 58; y += 11) { g.moveTo(26, y); for (let x = 26; x <= 76; x += 2) g.lineTo(x, y + 4 * Math.sin(x / 3.4)); }
  if (shape === "checks") for (let i = -3; i < 6; i++) { g.moveTo(20 + i * 12, 2); g.lineTo(70 + i * 12, 62); g.moveTo(80 - i * 12, 2); g.lineTo(30 - i * 12, 62); }
  if (["stripes", "waves", "checks"].includes(shape)) g.stroke();
  g.restore();
}
