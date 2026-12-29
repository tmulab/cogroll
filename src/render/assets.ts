// Carregamento assíncrono dos 12 GLBs finais com cache e fallback transparente para graybox.
// Nunca altera a física autoritativa (Rapier); apenas provê a camada visual dos módulos.
import { Color, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, type Object3D } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { boardWidth, cellCenter, heightStep } from '../domain/catalog.ts';
import type { Piece } from '../domain/scene.ts';

export const ASSET_IDS = [
  'grid_board', 'marble', 'ball_start', 'straight_track', 'slope_track', 'curved_track',
  'bridge', 'transparent_tube', 'spring_launcher', 'funnel', 'fan', 'goal',
  'conveyor_belt', 'trampoline', 'side_puncher', 'bumper_prism',
  'jump_ramp', 'cross_track', 'pinball_bumper', 'boost_pad',
] as const;

const SELECTED_EMISSIVE = new Color('#ffd27a');

function tagShared(root: Object3D, selected: boolean) {
  root.traverse(node => {
    if (!(node instanceof Mesh)) return;
    node.castShadow = true;
    node.receiveShadow = true;
    node.userData.sharedAsset = true;
    if (selected && node.material instanceof MeshStandardMaterial) {
      const mat = node.material.clone();
      mat.emissive.copy(SELECTED_EMISSIVE);
      mat.emissiveIntensity = 0.45;
      node.material = mat;
      node.userData.ownedMaterial = true;
    }
  });
}

export function createAssetLibrary(onLoaded: () => void) {
  const loader = new GLTFLoader();
  const templates = new Map<string, Group>();
  let disposed = false;

  void Promise.allSettled(
    ASSET_IDS.map(async id => {
      const gltf = await loader.loadAsync(`/assets/glb/${id}.glb`);
      if (disposed) return;
      gltf.scene.traverse(node => {
        if (node instanceof Mesh) {
          node.castShadow = true;
          node.receiveShadow = true;
        }
      });
      templates.set(id, gltf.scene);
    }),
  ).then(() => {
    if (!disposed) onLoaded();
  });

  return {
    has(id: string): boolean { return templates.has(id); },
    loadedIds(): string[] { return [...templates.keys()]; },
    clonePiece(piece: Piece, selected: boolean): Object3D | null {
      const tpl = templates.get(piece.assetId);
      if (!tpl) return null;
      const clone = tpl.clone(true);
      const { x, z } = cellCenter(piece.cell.c, piece.cell.r);
      clone.position.set(x, piece.anchorHeightSteps * heightStep, z);
      clone.rotation.y = -piece.yawQuarterTurns * Math.PI / 2;
      tagShared(clone, selected);
      return clone;
    },
    cloneBoard(): Object3D | null {
      const tpl = templates.get('grid_board');
      if (!tpl) return null;
      const clone = tpl.clone(true);
      clone.position.set(boardWidth / 2, -0.05, boardWidth / 2);
      tagShared(clone, false);
      return clone;
    },
    cloneMarble(): Object3D | null {
      const tpl = templates.get('marble');
      if (!tpl) return null;
      const wrapper = new Group();
      const clone = tpl.clone(true);
      clone.position.y = -0.02;
      clone.traverse(node => {
        if (!(node instanceof Mesh)) return;
        node.material = new MeshPhysicalMaterial({
          color: '#f26f14',
          roughness: 0.08,
          metalness: 0.04,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
        });
        node.userData.ownedMaterial = true;
        node.castShadow = true;
        node.receiveShadow = true;
      });
      tagShared(clone, false);
      wrapper.add(clone);
      return wrapper;
    },
    dispose() { disposed = true; },
  };
}
