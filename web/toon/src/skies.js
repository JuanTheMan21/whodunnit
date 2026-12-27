// What lies beyond the walls. Every place has its own: open sea, pines, a city, the stars. Always night, always still.
// kind: what stands on the horizon. top and low: the sky. far: the horizon. moon: a moon, or null.
export const KINDS = ["rays", "sea", "hills", "pines", "city", "space", "snow", "dunes", "water", "rock"];
const s = (kind, top, low, far, moon = 0xffe9b0) => ({ kind, top, low, far, moon });

const SKIES = {
  church: s("snow", 0x23356f, 0x5b7fc0, 0xe8f3f7, null), ferry: s("sea", 0x3f6f86, 0x9cc4c4, 0x1f5a70), jungle: s("pines", 0x0f4a44, 0x3f9a6a, 0x0b3a2c),
  space: s("space", 0x130b2e, 0x3a1f63, 0xd8572a, null), mansion: s("hills", 0x3a1f58, 0xa8527f, 0x24123c), river: s("water", 0x274f73, 0x7fb7b0, 0x1f4b45),
  flat: s("city", 0x3b1d62, 0xe0697a, 0x241340), train: s("snow", 0x29406e, 0x86a9d6, 0xdfeaf2), museum: s("city", 0x173a5e, 0x4f93a8, 0x0f2540),
  beach: s("sea", 0x4a2a73, 0xff9a6b, 0x1d7a86), theatre: s("city", 0x4a1430, 0xc5404a, 0x2a0b1e), airship: s("space", 0x1d3f7a, 0x86b9dc, 0xf3f6fa),
  arcade: s("city", 0x2a0f55, 0xd23c9a, 0x180833), bakery: s("city", 0x4d2b1f, 0xe89a4c, 0x2e1812), carnival: s("hills", 0x3d1560, 0xf0763f, 0x241040),
  castle: s("hills", 0x2b3350, 0x7c88a8, 0x1a2036), circus: s("hills", 0x5a1d3e, 0xf2a03d, 0x33102a), farm: s("hills", 0x2c3f6b, 0xd9a35a, 0x2f4f2a),
  greenhouse: s("pines", 0x1c4d4a, 0x8cc58a, 0x15382c), harbour: s("sea", 0x24446b, 0x7aa6b8, 0x17384f), hospital: s("city", 0x1f5560, 0x9fd0c4, 0x143a42),
  icebase: s("snow", 0x123b5c, 0x5fd0c0, 0xeaf7fa), library: s("city", 0x33265c, 0xb58a5a, 0x1f1739), lighthouse: s("sea", 0x26324f, 0x5f7f92, 0x142a3c),
  market: s("dunes", 0x43206a, 0xf08a4a, 0x8a3f2a), mine: s("rock", 0x2c211c, 0x5b4030, 0x1b1310, null), newspaper: s("city", 0x3a3f4a, 0xa39a86, 0x20242c),
  oasis: s("dunes", 0x2a2a68, 0xf2a65a, 0xb5683a), observatory: s("hills", 0x0f1a4a, 0x4a5fb0, 0x0a1130), palace: s("dunes", 0x5a2a5e, 0xf7b06a, 0x7a3a4a),
  pirate: s("sea", 0x173a4a, 0x4fa08a, 0x0f3340), radio: s("city", 0x15333f, 0xd9704a, 0x0d2029), school: s("hills", 0x35507a, 0xa7c0b0, 0x27473a),
  skilodge: s("snow", 0x34306e, 0xe08aa0, 0xf4eef5), spa: s("water", 0x3a5a7a, 0xf0b5a5, 0x2f6a5a), studio: s("city", 0x5a2a20, 0xf6b45a, 0x331812),
  submarine: s("rock", 0x06303f, 0x138a92, 0x04202c, null), teahouse: s("water", 0x5a2f55, 0xf5a39a, 0x3a4a3f), toyshop: s("snow", 0x3f2a70, 0xf08fb0, 0xf6e9f0),
  vineyard: s("hills", 0x47244f, 0xe8975f, 0x3f2a3a), zoo: s("pines", 0x274a35, 0xc9b85a, 0x173324),
};
export const skyFor = (C) => SKIES[C.world ?? C.set] ?? SKIES.mansion;
export const hasSky = (world) => world in SKIES;

/** GLSL: vec3 beyond( vec2 uv ), the picture behind the set. Flat inks and hard edges, like everything else. */
export const beyond = /* glsl */ `
  uniform int kind; uniform vec3 skyTop, skyLow, far, moon; uniform float hasMoon;
  float pick( float n ) { return fract( sin( n * 91.345 ) * 4751.5453 ); }
  float ridge( float x ) {
    if ( kind == 1 || kind == 8 ) return 0.40;
    if ( kind == 3 ) { float c = x * 13.0, i = floor( c ), f = abs( fract( c ) - 0.5 ) * 2.0; float tall = 0.10 + 0.13 * pick( i ); return 0.36 + tall * ( 1.0 - f ) - 0.02 * step( 0.5, fract( ( 1.0 - f ) * 3.0 ) ); }
    if ( kind == 4 ) { float i = floor( x * 9.0 ); return 0.38 + 0.26 * pick( i + 3.0 ) * step( 0.06, fract( x * 9.0 ) ); }
    if ( kind == 5 ) return -1.0;
    if ( kind == 7 ) return 0.40 + 0.07 * abs( sin( x * 2.6 + 0.6 ) );
    if ( kind == 9 ) return 0.30 + 0.11 * pick( floor( x * 7.0 ) ) + 0.05 * abs( fract( x * 7.0 ) - 0.5 );
    return 0.42 + 0.08 * sin( x * 3.1 + 1.0 ) + 0.035 * sin( x * 7.3 );
  }
  vec3 beyond( vec2 uv, float aspect ) {
    float x = uv.x * aspect, y = uv.y;
    vec3 c = mix( skyLow, skyTop, floor( clamp( ( y - 0.36 ) / 0.6, 0.0, 1.0 ) * 6.0 ) / 6.0 );
    vec2 m = vec2( x - aspect * 0.84, y - 0.86 );
    if ( hasMoon > 0.5 ) { c = mix( c, mix( c, moon, 0.28 ), step( length( m ), 0.115 ) ); c = mix( c, moon, step( length( m ), 0.075 ) ); }
    if ( kind == 5 || kind == 2 || kind == 6 || kind == 7 || kind == 4 ) {
      vec2 g = vec2( x, y ) * 17.0, i = floor( g ); float n = pick( i.x + i.y * 57.0 );
      vec2 d = abs( fract( g ) - 0.5 - ( vec2( pick( n * 7.0 ), pick( n * 13.0 ) ) - 0.5 ) * 0.6 );
      float star = step( d.x + d.y, 0.035 + 0.05 * pick( n * 3.0 ) ) * step( 0.72, n ) * step( kind == 5 ? 0.0 : 0.62, y );
      c = mix( c, vec3( 1.0, 0.95, 0.78 ), star );
    }
    if ( kind == 5 ) { float r = length( vec2( x - aspect * 0.16, y - 0.08 ) ); c = mix( c, far, step( r, 0.42 ) ); c = mix( c, far * 0.72, step( r, 0.42 ) * step( 0.31, length( vec2( x - aspect * 0.16 + 0.10, y - 0.17 ) ) ) ); }
    float back = ridge( x * 0.8 + 3.7 ) + 0.05, front = ridge( x );
    if ( kind != 1 && kind != 8 && kind != 5 ) c = mix( c, mix( far, skyLow, 0.45 ), step( y, back ) );
    if ( kind == 4 && y < front ) { vec2 w = fract( vec2( x * 36.0, y * 30.0 ) ); float lit = step( 0.62, pick( floor( x * 36.0 ) + floor( y * 30.0 ) * 31.0 ) ) * step( 0.25, w.x ) * step( w.x, 0.7 ) * step( 0.3, w.y ) * step( w.y, 0.75 ); return mix( far, moon * 0.9, lit * step( 0.12, fract( x * 9.0 ) ) ); }
    if ( y < front ) {
      c = far;
      if ( kind == 1 || kind == 8 ) { float row = ( front - y ) * 14.0, i = floor( row ); c = mix( far, skyLow, 0.38 * step( 0.82, fract( row + 0.24 * sin( x * 9.0 + i * 2.4 ) ) ) * step( 0.35, pick( i + floor( x * 3.0 ) ) ) ); }
      else c = mix( far, far * 0.8, step( 0.08, front - y ) );
    }
    return c;
  }`;
