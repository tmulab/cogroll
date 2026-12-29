// Props decorativos coloridos da bancada (D:\glb_database + mezanino arcade-lab + autorama),
// todos posicionados estritamente dentro do tampo [-0.64..2.04] × [-0.31..1.67], fora da grade 7×7.
import {
  Box3, CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, SRGBColorSpace, Vector3,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const DESK_Y = -0.068;

type PropSpec = {
  file: string;
  targetSize: number;
  fitAxis?: 'y' | 'horiz';
  maxHoriz?: number;
  position: [number, number, number];
  rotY: number;
  restyleLamp?: boolean;
  arcadeScreen?: boolean;
  rawPlacement?: boolean;
};

function makeArcadeScreenTexture(): CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 160;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#0b1230';
  ctx.fillRect(0, 0, 256, 160);

  ctx.strokeStyle = '#38d9a9';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 246, 150);

  ctx.fillStyle = '#ff6b1a';
  ctx.fillRect(16, 16, 224, 34);
  ctx.fillStyle = '#ffd43b';
  ctx.font = 'bold 26px ui-monospace, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('COGROLL', 128, 34);

  ctx.fillStyle = '#2589ff';
  ctx.fillRect(24, 96, 108, 12);
  ctx.fillStyle = '#ff4d8d';
  ctx.fillRect(126, 78, 92, 12);
  ctx.fillStyle = '#34d058';
  ctx.fillRect(184, 108, 44, 18);

  ctx.fillStyle = 'rgba(255, 169, 77, 0.45)';
  ctx.beginPath(); ctx.arc(82, 82, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath(); ctx.arc(102, 76, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff6b1a';
  ctx.beginPath(); ctx.arc(124, 68, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3bf';
  ctx.beginPath(); ctx.arc(120, 64, 3.5, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#74f0ff';
  ctx.font = 'bold 18px ui-monospace, Consolas, monospace';
  ctx.fillText('1P  READY!', 104, 134);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  for (let y = 0; y < 160; y += 4) ctx.fillRect(0, y, 256, 1);

  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

function boostMaterialColor(mat: MeshStandardMaterial) {
  const hsl = { h: 0, s: 0, l: 0 };
  mat.color.getHSL(hsl);
  if (hsl.s > 0.06) {
    mat.color.setHSL(hsl.h, Math.min(1, hsl.s * 1.18 + 0.05), Math.max(0.08, hsl.l * 0.96));
  }
  if (mat.roughness > 0.72) mat.roughness = 0.62;
}

export function loadWorkbenchProps(mid: number, onLoaded?: () => void) {
  const group = new Group();
  const loader = new GLTFLoader();
  let disposed = false;
  let screenTex: CanvasTexture | null = null;
  let screenMat: MeshBasicMaterial | null = null;

  const specs: PropSpec[] = [
    // Ferramentas penduradas no painel perfurado (face frontal em z = -0.284)
    {
      file: '/assets/props/pegboard_tools.glb',
      targetSize: 1,
      position: [mid, DESK_Y + 0.34, -0.284],
      rotY: 0,
      rawPlacement: true,
    },
    // Esquerda da bancada (x ∈ [-0.54, -0.14])
    {
      file: '/assets/props/desk_lamp.glb',
      targetSize: 0.48,
      position: [-0.46, DESK_Y, -0.06],
      rotY: 0.68,
      restyleLamp: true,
    },
    {
      file: '/assets/props/tool_mug.glb',
      targetSize: 0.19,
      position: [-0.26, DESK_Y, 0.16],
      rotY: 0.35,
    },
    {
      file: '/assets/props/autorama_transformer.glb',
      targetSize: 0.24,
      fitAxis: 'horiz',
      position: [-0.40, DESK_Y, 0.66],
      rotY: 0.28,
    },
    {
      file: '/assets/props/polish_kit.glb',
      targetSize: 0.28,
      fitAxis: 'horiz',
      position: [-0.36, DESK_Y, 1.06],
      rotY: 0.25,
    },
    {
      file: '/assets/props/coffee_cup.glb',
      targetSize: 0.13,
      position: [-0.26, DESK_Y, 1.38],
      rotY: -0.4,
    },
    // Direita da bancada (x ∈ [1.54, 1.94])
    {
      file: '/assets/props/plant_white_pot.glb',
      targetSize: 0.42,
      position: [1.84, DESK_Y, -0.06],
      rotY: -0.45,
    },
    {
      file: '/assets/props/prize_wheel.glb',
      targetSize: 0.22,
      position: [1.58, DESK_Y, 0.08],
      rotY: -0.42,
    },
    {
      file: '/assets/props/autorama_ferrari.glb',
      targetSize: 0.30,
      fitAxis: 'horiz',
      position: [1.74, DESK_Y, 0.48],
      rotY: -0.75,
    },
    {
      file: '/assets/props/autorama_copersucar.glb',
      targetSize: 0.30,
      fitAxis: 'horiz',
      position: [1.74, DESK_Y, 0.84],
      rotY: -1.05,
    },
    {
      file: '/assets/props/mini_arcade.glb',
      targetSize: 0.34,
      position: [1.82, DESK_Y, 1.26],
      rotY: -0.62,
      arcadeScreen: true,
    },
    {
      file: '/assets/props/rubiks_cube.glb',
      targetSize: 0.10,
      position: [1.58, DESK_Y, 1.44],
      rotY: 0.42,
    },
  ];

  for (const spec of specs) {
    loader.load(
      spec.file,
      gltf => {
        if (disposed) return;
        const model = gltf.scene;
        const pivot = new Group();
        pivot.add(model);

        model.traverse(node => {
          if (!(node instanceof Mesh)) return;
          node.castShadow = true;
          node.receiveShadow = true;
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          const cloned = mats.map(m => {
            if (!(m instanceof MeshStandardMaterial)) return m;
            const c = m.clone();
            if (spec.restyleLamp) {
              const hsl = { h: 0, s: 0, l: 0 };
              c.color.getHSL(hsl);
              if (hsl.l > 0.7) {
                c.color.set('#ffe9a8');
                c.emissive = new Color('#ffcf6e');
                c.emissiveIntensity = 1.4;
              } else {
                c.color.set('#1e3f73');
                c.roughness = 0.28;
                c.metalness = 0.42;
              }
            } else {
              boostMaterialColor(c);
            }
            return c;
          });
          node.material = Array.isArray(node.material) ? cloned : cloned[0]!;
        });

        if (spec.arcadeScreen) {
          screenTex = makeArcadeScreenTexture();
          screenMat = new MeshBasicMaterial({ map: screenTex });
          const screen = new Mesh(new PlaneGeometry(0.286, 0.172), screenMat);
          screen.position.set(0, 0.422, 0.0923);
          screen.rotation.x = -0.322;
          model.add(screen);
        }

        if (spec.rawPlacement) {
          pivot.position.set(spec.position[0], spec.position[1], spec.position[2]);
          pivot.rotation.y = spec.rotY;
          group.add(pivot);
          onLoaded?.();
          return;
        }

        model.updateMatrixWorld(true);
        const box = new Box3().setFromObject(model);
        const size = box.getSize(new Vector3());
        const axisSpan = spec.fitAxis === 'horiz' ? Math.max(size.x, size.z) : size.y;
        let scale = axisSpan > 1e-6 ? spec.targetSize / axisSpan : 1;
        if (spec.maxHoriz) {
          const maxXZ = Math.max(size.x, size.z);
          if (maxXZ * scale > spec.maxHoriz) scale = spec.maxHoriz / maxXZ;
        }
        model.scale.setScalar(scale);
        if (spec.rawPlacement) {
          pivot.position.set(spec.position[0], spec.position[1], spec.position[2]);
          pivot.rotation.y = spec.rotY;
          group.add(pivot);
          onLoaded?.();
          return;
        }

        model.updateMatrixWorld(true);

        const scaledBox = new Box3().setFromObject(model);
        const center = scaledBox.getCenter(new Vector3());
        model.position.set(-center.x, -scaledBox.min.y, -center.z);

        pivot.position.set(spec.position[0], spec.position[1], spec.position[2]);
        pivot.rotation.y = spec.rotY;
        group.add(pivot);
        onLoaded?.();
      },
      undefined,
      err => {
        console.warn(`[workbench-props] falha ao carregar ${spec.file}:`, err);
      },
    );
  }

  return {
    group,
    dispose() {
      disposed = true;
      screenMat?.dispose();
      screenTex?.dispose();
      group.traverse(child => {
        if (!(child instanceof Mesh)) return;
        child.geometry.dispose();
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const m of mats) {
          if (m instanceof MeshStandardMaterial) m.dispose();
        }
      });
      group.clear();
    },
  };
}
