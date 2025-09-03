import * as THREE from "three";

// Scene + Camera + Renderer
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  2000
);
camera.position.z = 900;

const renderer = new THREE.WebGLRenderer({
  canvas: document.getElementById("bg"),
  alpha: false,
  antialias: true,
});
renderer.setClearColor(0x000000);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);

// Mouse tracking
let mouseX = 0, mouseY = 0;
document.addEventListener("mousemove", (e) => {
  mouseX = (e.clientX / window.innerWidth) * 2 - 1;
  mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
});

// 🔹 Purple Starfield
function createStarfield() {
  const starCount = 100000;
  const positions = [];

  const minDistance = 200; // keep stars away from camera
  const maxDistance = 4000;

  for (let i = 0; i < starCount; i++) {
    let x, y, z, dist;
    do {
      x = (Math.random() - 0.5) * maxDistance * 2;
      y = (Math.random() - 0.5) * maxDistance * 2;
      z = (Math.random() - 0.5) * maxDistance * 2;
      dist = Math.sqrt(x * x + y * y + z * z);
    } while (dist < minDistance);

    positions.push(x, y, z);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    color: 0xaa00ff, // purple
    size: 1,
    transparent: true,
    opacity: 1,
  });

  const stars = new THREE.Points(geometry, material);
  scene.add(stars);
  return stars;
}
const starfield = createStarfield();

// 🔹 Logo particles
const loader = new THREE.TextureLoader();
loader.load("/your-logo.png", (texture) => {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = texture.image.width;
  canvas.height = texture.image.height;
  ctx.drawImage(texture.image, 0, 0);

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const finalPositions = [];
  const startPositions = [];

  const spacing = 10;
  const depthLayers = 5;

  for (let y = 0; y < canvas.height; y += spacing) {
    for (let x = 0; x < canvas.width; x += spacing) {
      if ((x / spacing + y / spacing) % 2 === 0) {
        const alpha = imageData.data[(y * canvas.width + x) * 4 + 3];
        if (alpha > 128) {
          for (let zLayer = 0; zLayer < depthLayers; zLayer++) {
            const z = (zLayer - 1) * 5;
            finalPositions.push(x - canvas.width / 2, -y + canvas.height / 2, z);

            // start from random scattered positions
            startPositions.push(
              (Math.random() - 0.5) * 2000,
              (Math.random() - 0.5) * 2000,
              (Math.random() - 0.5) * 2000
            );
          }
        }
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(startPositions);
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    size: 3.5,
    color: 0xaa00ff,
    transparent: true,
    opacity: 1.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const points = new THREE.Points(geometry, material);
  scene.add(points);

  let animationProgress = 0;
  const animationDuration = 250;

  // 🔹 Animate
  function animate(time) {
    requestAnimationFrame(animate);

    const posAttr = points.geometry.attributes.position;

    if (animationProgress < 1) {
      animationProgress += 1 / animationDuration;
      for (let i = 0; i < posAttr.count; i++) {
        const ix = i * 3;
        posAttr.array[ix] = THREE.MathUtils.lerp(
          startPositions[ix],
          finalPositions[ix],
          animationProgress
        );
        posAttr.array[ix + 1] = THREE.MathUtils.lerp(
          startPositions[ix + 1],
          finalPositions[ix + 1],
          animationProgress
        );
        posAttr.array[ix + 2] = THREE.MathUtils.lerp(
          startPositions[ix + 2],
          finalPositions[ix + 2],
          animationProgress
        );
      }
      posAttr.needsUpdate = true;
    } else {
      for (let i = 0; i < posAttr.count; i++) {
        const baseZ = finalPositions[i * 3 + 2];
        posAttr.array[i * 3 + 2] =
          baseZ + Math.sin(time * 0.002 + i * 0.1) * 8;
      }
      posAttr.needsUpdate = true;
    }

    // Cursor interaction
    points.rotation.y += (mouseX * 0.1 - points.rotation.y) * 0.05;
    points.rotation.x += (mouseY * 0.1 - points.rotation.x) * 0.05;

    // Starfield drift
    starfield.position.x = Math.sin(time * 0.0001) * 50;

    renderer.render(scene, camera);
  }
  animate();
});

// 🔹 Handle resize (fullscreen fix)
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
});
