// The illustrated skyline ends at the far kerb. Keep it in world space so
// the pavement, hedges, shadows and camera shake meet it without a seam.
import { THREE, canvasTex, mulberry } from '../kit.js';
import { PAVE_H } from '../ground.js';

const SKY = 512;
const WIDTH = 1536;

function sky(c, image, top, seed) {
  // Add headroom on portrait screens without stretching buildings into the HUD.
  c.drawImage(image, 0, SKY);
  const edge = c.getImageData(0, SKY, WIDTH, 1).data;
  const tone = Array.from(edge.slice(4 * 725, 4 * 725 + 3)).join(',');
  const g = c.createLinearGradient(0, 0, 0, SKY);
  g.addColorStop(0, top);
  g.addColorStop(1, 'rgb(' + tone + ')');
  c.fillStyle = g;
  c.fillRect(0, 0, WIDTH, SKY);
  const rand = mulberry(seed);
  for (let i = 0; i < 14; i++) {
    const x = rand() * WIDTH,
      y = SKY - 50 - rand() * 340;
    for (let k = 0; k < 9; k++) {
      c.save();
      c.translate(x + rand() * 140 - 70, y - rand() * 14);
      c.scale(1, 0.27);
      const r = 32 + rand() * 50;
      const mist = c.createRadialGradient(0, 0, 0, 0, 0, r);
      mist.addColorStop(0, '#fffef532');
      mist.addColorStop(1, '#fffef500');
      c.fillStyle = mist;
      c.fillRect(-r, -r, 2 * r, 2 * r);
      c.restore();
    }
  }
  // Suppress hard vertical streaks above the tips of spires and clouds.
  const fade = c.createLinearGradient(0, SKY, 0, SKY + 11);
  fade.addColorStop(0, 'rgb(' + tone + ')');
  fade.addColorStop(1, 'rgba(' + tone + ',0)');
  c.fillStyle = fade;
  c.fillRect(0, SKY, WIDTH, 11);
}

// One small local texture per destination. A missing asset leaves the
// procedural city model available, just as it is for the free camera.
export async function skyline(id, zenith, portraitWidth, animate) {
  const image = new Image();
  image.src = new URL('../../../assets/skylines/' + id + '.webp', import.meta.url).href;
  try {
    await image.decode();
  } catch {
    return null;
  }
  return ({ city }) => {
    const h = image.naturalHeight,
      height = h + SKY;
    const map = canvasTex(WIDTH, height, (c) => sky(c, image, zenith, city.seed));
    map.wrapS = THREE.MirroredRepeatWrapping;
    map.repeat.x = 5;
    const object = new THREE.Group();
    const backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(WIDTH * 5, height),
      new THREE.MeshBasicMaterial({ map, toneMapped: false, fog: false })
    );
    backdrop.position.y = height / 2;
    object.add(backdrop);
    object.position.set(6.5, PAVE_H - 0.01, -0.015);
    const update = animate?.(object, h);
    return {
      object,
      update,
      fit(camera, width, screenHeight, top) {
        const p = object.position.clone().project(camera);
        const band = ((1 - p.y) * screenHeight) / 2;
        const worldWidth = new THREE.Vector3(1, p.y, p.z).unproject(camera).x - object.position.x;
        const units = (worldWidth * 2) / width;
        // Centred crop on phones, with extra sky. Wide displays can extend
        // the street at its outer ends, keeping the towers in the frame.
        const maxH = band - Math.max(6, top * 0.72);
        const span = Math.min(width * portraitWidth, ((maxH * WIDTH) / h) * 1.035);
        const w = Math.min(Math.max(width, span), ((band * WIDTH) / h) * 1.16);
        const artH = Math.min(maxH, Math.max((w * h) / WIDTH, Math.min(band * 0.7, ((w * h) / WIDTH) * 1.14)));
        object.quaternion.copy(camera.quaternion);
        object.scale.set((units * w) / WIDTH, (units * artH) / h, (units * w) / WIDTH);
      },
    };
  };
}
