// Loads the baked kitchen and Emran, and builds their browser materials and live lights.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

export async function loadStage(renderer, base, onProgress) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x020304);
  const manager = new THREE.LoadingManager();
  manager.onProgress = (_url, done, total) => onProgress(done / total);
  const images = new THREE.TextureLoader(manager);
  const models = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const tex = async (file, srgb = true) => {
    const t = await images.loadAsync(base + file);
    t.flipY = false;
    t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  // phones get half-size room textures: a quarter of the graphics memory
  const asked = new URLSearchParams(location.search).get("textures"); // ?textures=small or full, for testing
  const small = asked ? asked === "small" : matchMedia("(pointer: coarse)").matches || renderer.capabilities.maxTextureSize < 8192;
  const size = (name) => (small && (name === "ROOM" || name === "PROPS") ? "_small" : "");

  const [kitchen, emran, env, scales] = await Promise.all([
    models.loadAsync(`${base}kitchen.glb`),
    models.loadAsync(`${base}emran.glb`),
    new HDRLoader(manager).loadAsync(`${base}env.hdr`),
    fetch(`${base}light.json`).then((r) => r.json()),
  ]);
  env.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(env).texture;

  const exhibits = {};
  const jobs = [];
  kitchen.scene.traverse((o) => {
    if (!o.isMesh) return;
    const name = o.material.name;
    const low = name.toLowerCase();
    if (["ROOM", "COUNTER", "PROPS", "COOKER", "PIN", "SHEET"].includes(name)) {
      const lit = name in scales;
      jobs.push(Promise.all([tex(`${low}_albedo${size(name)}.webp`), tex(`${low}_orm${size(name)}.webp`, false), lit ? tex(`${low}_light${size(name)}.webp`) : null]).then(([map, orm, light]) => {
        o.material = new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, envMapIntensity: lit ? 0.75 : 1 });
        if (light) {
          o.material.lightMap = light;
          o.material.lightMapIntensity = scales[name] * Math.PI; // the bake stores radiance for a white surface
          // baked light already holds the room's bounce, so the reflection map must not add it again
          o.material.onBeforeCompile = (s) => {
            s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_maps>", THREE.ShaderChunk.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );", ""));
          };
        }
      }));
      o.receiveShadow = true;
      o.castShadow = name !== "ROOM";
      if (!lit) exhibits[name] = o;
    } else if (name === "sign_glow") {
      o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(5.2, 2.5, 0.75) });
    } else {
      o.material = new THREE.MeshBasicMaterial({ color: 0x020304 });
    }
  });

  jobs.push(dress(emran.scene, tex));
  await Promise.all(jobs);
  scene.add(kitchen.scene, emran.scene);

  // the pendant lamp over the counter
  const key = new THREE.SpotLight(new THREE.Color(1, 0.66, 0.36), 7.2, 7, THREE.MathUtils.degToRad(56), 0.6, 2);
  key.position.set(0, 2.12, 0.62);
  key.target.position.set(0, 0.9, 0.52);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.015;
  key.shadow.camera.near = 0.1;
  key.shadow.radius = 4;

  // the player's torch
  const torch = new THREE.SpotLight(0xfff1dc, 0, 12, THREE.MathUtils.degToRad(17), 0.75, 1.6);
  torch.castShadow = true;
  torch.shadow.mapSize.set(1024, 1024);
  torch.shadow.bias = -0.0008;
  torch.shadow.normalBias = 0.02;
  torch.shadow.radius = 3;
  torch.shadow.camera.near = 0.15;
  scene.add(key, key.target, torch, torch.target);

  return { scene, exhibits, emran: emran.scene, key, torch };
}

async function dress(root, tex) {
  const [skin, skinN, shirt, shirtN, polka, eye, lash, teeth, tongue] = await Promise.all([
    tex("skin.webp"), tex("skin_nor.webp", false), tex("shirt.webp"), tex("shirt_nor.webp", false),
    tex("polka.webp"), tex("eye.png"), tex("lashes.png"), tex("teeth.webp"), tex("tongue.webp"),
  ]);
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const mats = {
    body: std({ map: skin, normalMap: skinN, roughness: 0.52, envMapIntensity: 1.1 }),
    shirt: std({ map: shirt, normalMap: shirtN, color: 0xd8d2c6, roughness: 0.9 }),
    apron: std({ color: new THREE.Color(0.012, 0.05, 0.055), roughness: 0.85, side: THREE.DoubleSide }),
    bandana: std({ map: polka, roughness: 0.8, side: THREE.DoubleSide }),
    strap_l: std({ color: new THREE.Color(0.16, 0.07, 0.03), roughness: 0.6, side: THREE.DoubleSide }),
    brows: std({ color: 0x080504, roughness: 0.8, side: THREE.DoubleSide }),
    lashes: std({ map: lash, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9 }),
    eyes: std({ map: eye, roughness: 0.08, envMapIntensity: 1.6, transparent: true, alphaTest: 0.02 }),
    teeth: std({ map: teeth, color: 0x9c8f80, roughness: 0.45, envMapIntensity: 0.3 }),
    tongue: std({ map: tongue, color: 0x8a6a66, roughness: 0.5, envMapIntensity: 0.3 }),
  };
  mats.strap_r = mats.strap_l;
  for (const name of ["body", "shirt", "apron", "bandana"]) rim(mats[name], name === "body" ? 0.55 : 0.4);
  root.traverse((o) => {
    if (!o.isMesh) return;
    const part = o.material.name.replace(/[._]?\d+$/, ""); // Blender adds .001 when a name is taken
    o.material = mats[part] ?? o.material;
    o.castShadow = !["lashes", "brows", "eyes", "teeth", "tongue"].includes(part);
    o.receiveShadow = true;
    o.frustumCulled = false;
  });
}

/* The set's blue back light is baked into the room; this gives people the matching edge. */
function rim(mat, strength) {
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float edge = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
       float fromBack = saturate(dot(inverseTransformDirection(normal, viewMatrix), normalize(vec3(0.85, 0.45, -0.35))));
       outgoingLight += diffuseColor.rgb * vec3(0.45, 0.68, 1.0) * (edge * 1.5 + 0.35) * fromBack * ${strength.toFixed(2)};
       #include <opaque_fragment>`,
    );
  };
}
