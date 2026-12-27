// The house style: solid, vivid shapes, two clean steps of shade, and one steady ink line around every object.
// Everything on screen goes through here, so anything the toolkit adds matches automatically.
import * as THREE from "three";

export const INK = {
  ink: 0x1d1030, cream: 0xffe9b0, chilli: 0xec2f22, turmeric: 0xffb01f, teal: 0x0fa08f, pink: 0xff8f96,
  sky: 0x5cc6e8, leaf: 0x5fae35, brown: 0xa9592a, skinA: 0xc67a43, skinB: 0x98552f, skinC: 0xe6a268, steel: 0xc9d8dc, white: 0xfffaf0, navy: 0x2b5fb8, plum: 0x7d3f9e,
};
export const uniforms = { dot: { value: 6 } }; // kept for anything that wants comic dots of the right size

// light, half tone, shade: hard steps, painted on the object itself, so nothing crawls when the camera moves
const shading = /* glsl */ `
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
  float d = dot( normal, lightDirection );
  return vec3( 0.86 * smoothstep( 0.0, 0.03, d ) + 0.14 * smoothstep( 0.62, 0.66, d ) );
}`;

const cache = new Map();
/** One flat ink. Same colour, same material, so a whole room costs very few materials. */
export function ink(color, extra = {}) {
  const hex = typeof color === "string" ? INK[color] : color;
  const key = `${hex}|${extra.key ?? ""}|${extra.side ?? ""}`;
  if (cache.has(key)) return cache.get(key);
  const { key: _k, ...props } = extra;
  const mat = new THREE.MeshToonMaterial({ color: hex, ...props });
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

/** Give every shape under root one smooth outward direction per corner, so its ink line never splits at an edge. */
export function outline(root) {
  root.traverse((o) => {
    if (!o.isMesh || o.geometry.attributes.soft || o.geometry.userData.moves) return;
    const { position: p, normal: n } = o.geometry.attributes, sums = new Map(), keys = [];
    if (!n) return;
    for (let i = 0; i < p.count; i++) {
      const k = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`;
      const v = sums.get(k) ?? [0, 0, 0];
      v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i);
      sums.set(k, v); keys.push(k);
    }
    const soft = new Float32Array(p.count * 3);
    keys.forEach((k, i) => { const v = sums.get(k), l = Math.hypot(...v) || 1; soft.set([v[0] / l, v[1] / l, v[2] / l], i * 3); });
    o.geometry.setAttribute("soft", new THREE.BufferAttribute(soft, 3));
  });
}

/** Draws the scene solid, then the same shapes again, slightly swollen and inside out, in ink. */
export function createPress(renderer) {
  const size = new THREE.Vector2();
  const color = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const line = { px: { value: new THREE.Vector2() }, width: { value: 2 }, ink: { value: new THREE.Color(INK.ink) } };
  const hull = new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: line,
    vertexShader: /* glsl */ `
      attribute vec3 soft; uniform vec2 px; uniform float width;
      void main() {
        vec3 n = normalize( normalMatrix * ( dot( soft, soft ) > 0.01 ? soft : normal ) );
        vec4 view = modelViewMatrix * vec4( position, 1.0 );
        gl_Position = projectionMatrix * view;
        vec2 dir = ( projectionMatrix * vec4( n, 0.0 ) ).xy / px;
        // thicker up close, never thinner than a clear line far away
        float w = width * clamp( 9.0 / -view.z, 0.8, 1.9 );
        gl_Position.xy += normalize( dir + vec2( 1e-5 ) ) * px * w * 2.0 * gl_Position.w;
        gl_Position.z += 0.0009 * gl_Position.w;
      }`,
    fragmentShader: "uniform vec3 ink; void main() { gl_FragColor = vec4( ink, 1.0 ); }",
  });
  renderer.setClearColor(0x000000, 0);
  const mat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tColor: { value: color.texture }, px: { value: new THREE.Vector2() }, dot: uniforms.dot,
      ink: { value: new THREE.Color(INK.ink) }, rayA: { value: new THREE.Color(INK.chilli) }, rayB: { value: new THREE.Color(0xb91f1c) }, aspect: { value: 1 },
      night: { value: 0 }, iris: { value: 9 }, irisAt: { value: new THREE.Vector2(0.5, 0.5) },
    },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }",
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform sampler2D tColor; uniform vec2 px, irisAt; uniform float dot, aspect, night, iris; uniform vec3 ink, rayA, rayB;
      void main() {
        vec4 s = texture2D( tColor, vUv );
        // the page behind the set: comic rays, with printed dots growing towards the edges. It never moves.
        vec2 q = ( vUv - vec2( 0.5, 0.62 ) ) * vec2( aspect, 1.0 );
        vec3 page = mix( rayA, rayB, step( 0.0, sin( atan( q.y, q.x ) * 18.0 ) ) );
        vec2 g = mat2( 0.7071, -0.7071, 0.7071, 0.7071 ) * ( vUv / px ) / ( dot * 3.2 );
        float r = length( fract( g ) - 0.5 ), want = clamp( length( q ) * 0.62 - 0.12, 0.0, 0.46 );
        page = mix( page, page * 0.72, 1.0 - smoothstep( want - 0.05, want + 0.05, r ) );
        vec3 c = s.rgb + ( 1.0 - min( s.a, 1.0 ) ) * page;
        c = max( mix( vec3( c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722 ), c, 1.14 ), 0.0 );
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
  return {
    /** night, iris, irisAt and the two sky inks (rayA, rayB) can be set from outside. */
    look: mat.uniforms,
    resize() {
      renderer.getDrawingBufferSize(size);
      color.setSize(size.x, size.y);
      mat.uniforms.px.value.set(1 / size.x, 1 / size.y);
      line.px.value.copy(mat.uniforms.px.value);
      mat.uniforms.aspect.value = size.x / size.y;
      const unit = Math.max(0.8, Math.min(size.x, size.y) / 720);
      line.width.value = 1.75 * unit;
      uniforms.dot.value = 5.2 * unit;
    },
    print(scene, camera) {
      renderer.setRenderTarget(color);
      renderer.render(scene, camera);
      const shadows = renderer.shadowMap.autoUpdate, seen = camera.layers.mask;
      renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
      camera.layers.disable(1); // layer 1 is for glows and markers: coloured, but never given an ink line
      scene.overrideMaterial = hull;
      renderer.render(scene, camera);
      scene.overrideMaterial = null;
      camera.layers.mask = seen;
      renderer.shadowMap.autoUpdate = shadows; renderer.autoClear = true;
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
