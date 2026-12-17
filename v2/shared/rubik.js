// The site's glass Rubik's cube (real GLB model, same material and light as the
// community page). Starts when the element scrolls near the viewport and pauses
// when it leaves it, so it costs nothing while out of sight.
import * as THREE from "/v2/shared/vendor/three/three.module.js";
import { GLTFLoader } from "/v2/shared/vendor/three/examples/jsm/loaders/GLTFLoader.js";

const MODEL_URL = "/v2/community/media/3d/the_impossible_rubiks_cube.glb";

export async function initRubik(host, canvas) {
  if (!host || !canvas) return;

  const modelBuffer = fetch(MODEL_URL).then(res => res.arrayBuffer());

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  scene.add(new THREE.AmbientLight(0xffffff, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, 3.2); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfe8ff, 2.4); rim.position.set(-4, -2, -3); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffffff, 1.1); fill.position.set(-3, 2, 4); scene.add(fill);

  const envCanvas = document.createElement("canvas");
  envCanvas.width = 256; envCanvas.height = 128;
  const ctx = envCanvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 0, 128);
  gradient.addColorStop(0, "#0a0a0a"); gradient.addColorStop(0.28, "#d8d8d8"); gradient.addColorStop(0.5, "#1a1a1a");
  gradient.addColorStop(0.74, "#c2c2c2"); gradient.addColorStop(1, "#050505");
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = "rgba(255,255,255,0.65)"; ctx.fillRect(20, 10, 70, 8); ctx.fillRect(170, 78, 70, 8);
  const env = new THREE.CanvasTexture(envCanvas);
  env.colorSpace = THREE.SRGBColorSpace;
  env.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = env;

  const material = new THREE.MeshPhysicalMaterial({
    color: 0x060606, metalness: 0.88, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.14, reflectivity: 1, envMapIntensity: 1.9,
  });

  const spin = new THREE.Group();
  scene.add(spin);
  let mixer = null;

  const gltf = await new Promise(async (resolve, reject) => {
    try { new GLTFLoader().parse(await modelBuffer, "", resolve, reject); } catch (error) { reject(error); }
  }).catch(() => null);
  if (!gltf) return;

  const model = gltf.scene;
  const radius = 1.85;
  const sphere = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
  const scale = radius / (sphere.radius || 1);
  model.scale.setScalar(scale);
  model.position.sub(sphere.center.clone().multiplyScalar(scale));
  model.traverse(node => { if (node.isMesh) node.material = material; });
  spin.add(model);
  if (gltf.animations && gltf.animations.length) {
    mixer = new THREE.AnimationMixer(model);
    gltf.animations.forEach(clip => mixer.clipAction(clip).play());
  }
  camera.position.set(0, 0, (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov) / 2)) * 1.2);

  let width = 0, height = 0;
  function resize() {
    const rect = host.getBoundingClientRect();
    const w = Math.max(1, Math.floor(rect.width)), h = Math.max(1, Math.floor(rect.height));
    if (w === width && h === height) return;
    width = w; height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const clock = new THREE.Clock();
  let frame = 0, visible = true;

  function render() {
    resize();
    const delta = Math.min(clock.getDelta(), 0.1);
    if (!reduce.matches) {
      if (mixer) mixer.update(delta);
      spin.rotation.x += delta * 0.242;
      spin.rotation.y += delta * 0.483;
      spin.rotation.z += delta * 0.242;
    }
    renderer.render(scene, camera);
    canvas.classList.add("is-ready");
    frame = (!reduce.matches && visible) ? requestAnimationFrame(render) : 0;
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible && !frame) { clock.getDelta(); frame = requestAnimationFrame(render); }
    }).observe(host);
  }
  window.addEventListener("resize", resize, { passive: true });
  render();
}
