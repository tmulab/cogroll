// Auditoria automatizada de alinhamento visual (GLB) vs. física (Rapier):
// garante que a superfície de rolagem de cada GLB coincida com as portas do catálogo
// dentro de <= 3 mm, evitando bola atravessando trilhos ou passando por baixo da rampa.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';

function loadGlbScene(id: string): THREE.Group {
  const buf = fs.readFileSync(`public/assets/glb/${id}.glb`);
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const bin = buf.subarray(20 + jsonLen + 8);
  const root = new THREE.Group();
  const buildNode = (idx: number): THREE.Group => {
    const n = gltf.nodes[idx];
    const obj = new THREE.Group();
    if (n.matrix) obj.applyMatrix4(new THREE.Matrix4().fromArray(n.matrix));
    else {
      if (n.translation) obj.position.fromArray(n.translation);
      if (n.rotation) obj.quaternion.fromArray(n.rotation);
      if (n.scale) obj.scale.fromArray(n.scale);
    }
    if (n.mesh !== undefined) {
      for (const p of gltf.meshes[n.mesh].primitives) {
        const geo = new THREE.BufferGeometry();
        const pa = gltf.accessors[p.attributes.POSITION];
        const pbv = gltf.bufferViews[pa.bufferView];
        const poff = (pbv.byteOffset || 0) + (pa.byteOffset || 0);
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bin.buffer, bin.byteOffset + poff, pa.count * 3), 3));
        if (p.indices !== undefined) {
          const ia = gltf.accessors[p.indices];
          const ibv = gltf.bufferViews[ia.bufferView];
          const ioff = (ibv.byteOffset || 0) + (ia.byteOffset || 0);
          const Ctor = ia.componentType === 5125 ? Uint32Array : Uint16Array;
          geo.setIndex(new THREE.BufferAttribute(new Ctor(bin.buffer, bin.byteOffset + ioff, ia.count), 1));
        }
        obj.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
      }
    }
    for (const c of n.children || []) obj.add(buildNode(c));
    return obj;
  };
  for (const r of gltf.scenes[gltf.scene || 0].nodes) root.add(buildNode(r));
  root.updateMatrixWorld(true);
  return root;
}

const ray = new THREE.Raycaster();
function hitY(sc: THREE.Group, x: number, z: number, fromY = 0.25): number[] {
  ray.set(new THREE.Vector3(x, fromY, z), new THREE.Vector3(0, -1, 0));
  return ray.intersectObject(sc, true).map(h => h.point.y);
}
function assertNearFloor(id: string, x: number, z: number, expectedY: number, fromY = 0.25) {
  const hits = hitY(loadGlbScene(id), x, z, fromY);
  const ok = hits.some(y => Math.abs(y - expectedY) <= 0.003);
  assert.ok(ok, `${id} @(${x},${z}) esperado piso=${expectedY.toFixed(3)} m (±3 mm), hits=${hits.map(v => v.toFixed(4)).join(',')}`);
}

test('A-01: superfícies GLB alinham com a física Rapier (±3 mm)', () => {
  assertNearFloor('straight_track', -0.09, 0, 0.030);
  assertNearFloor('straight_track', 0.00, 0, 0.030);
  assertNearFloor('straight_track', 0.09, 0, 0.030);

  assertNearFloor('slope_track', -0.08, 0, 0.075);
  assertNearFloor('slope_track', 0.00, 0, 0.055);
  assertNearFloor('slope_track', 0.08, 0, 0.035);

  assertNearFloor('ball_start', -0.06, 0, 0.070);
  assertNearFloor('ball_start', 0.08, 0, 0.035);

  assertNearFloor('curved_track', -0.09, 0, 0.030);
  assertNearFloor('curved_track', 0.00, 0.09, 0.030);

  assertNearFloor('bridge', -0.08, 0, 0.030);
  assertNearFloor('bridge', 0.10, 0, 0.030);
  assertNearFloor('bridge', 0.28, 0, 0.030);

  // Inside transparent tube: raycast starting below ceiling (fromY=0.065) hits bed at 0.030
  assertNearFloor('transparent_tube', -0.08, 0, 0.030, 0.065);
  assertNearFloor('transparent_tube', 0.08, 0, 0.030, 0.065);

  assertNearFloor('spring_launcher', -0.08, 0, 0.030);
  assertNearFloor('spring_launcher', 0.00, 0.020, 0.030);

  assertNearFloor('funnel', 0.08, 0, 0.034);
  assertNearFloor('goal', 0.00, 0, 0.006);

  // Pack 2 (8 novos GLBs)
  assertNearFloor('conveyor_belt', -0.07, 0, 0.030);
  assertNearFloor('conveyor_belt', 0.00, 0, 0.030);
  assertNearFloor('conveyor_belt', 0.07, 0, 0.030);
  assertNearFloor('trampoline', 0.00, 0, 0.026);
  assertNearFloor('side_puncher', 0.00, 0.02, 0.030);
  assertNearFloor('bumper_prism', -0.06, 0.06, 0.030);
  assertNearFloor('jump_ramp', -0.09, 0, 0.030);
  assertNearFloor('jump_ramp', 0.09, 0, 0.071);
  assertNearFloor('cross_track', 0.00, 0, 0.030);
  assertNearFloor('pinball_bumper', 0.07, 0, 0.030);
  assertNearFloor('boost_pad', 0.00, 0, 0.030);
});

test('A-01: bridge cobre [-0,10, +0,30] e funil/goal/pack2 tocam o tabuleiro y=0', () => {
  const bridge = new THREE.Box3().setFromObject(loadGlbScene('bridge'));
  assert.ok(Math.abs(bridge.min.x - (-0.1)) <= 0.005, `bridge min.x=${bridge.min.x}`);
  assert.ok(Math.abs(bridge.max.x - 0.3) <= 0.005, `bridge max.x=${bridge.max.x}`);

  for (const id of [
    'funnel', 'goal', 'conveyor_belt', 'trampoline', 'side_puncher',
    'bumper_prism', 'jump_ramp', 'cross_track', 'pinball_bumper', 'boost_pad',
  ]) {
    const box = new THREE.Box3().setFromObject(loadGlbScene(id));
    assert.ok(Math.abs(box.min.y) <= 0.003, `${id} min.y=${box.min.y}`);
  }
});
