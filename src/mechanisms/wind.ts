// Física do vento (docs/04 §5): campo local de velocidade do ar com origem, direção, raio
// e decaimento; modelo de arrasto aproximado (não simulação CFD). O soprador não bloqueia
// fisicamente a bola: o campo é uma aproximação sem oclusão enquanto não existir teste
// simplificado de obstrução (docs/04 §5). Força aplicada por substep via API de força correta.
import { ballMass, ballRadius } from '../domain/catalog.ts';

// Parâmetros nominais do ar (docs/04 §5): densidade e coeficiente de arrasto de esfera.
export const AIR_DENSITY = 1.2; // kg/m³
export const AIR_CD = 0.47;

// Faixa inicial da interface (specs/asset_catalog.json): velocidade de ar 0–8 m/s.
export const AIR_SPEED_RANGE: [number, number] = [0, 8];

// Zona proposta no catálogo: comprimento 0,8 m / raio 0,07 m (CALIBRAÇÃO P6: aumentado de 0.4→0.8
// para que o jato cubra a distância até a região de captura do goal, que começa em x=1.22).
export const NOZZLE_LENGTH = 0.8;
export const NOZZLE_RADIUS = 0.07;

// Decaimento linear do campo ao longo do comprimento do jato (aproximação declarada).
// Fator de queda: ao final do comprimento, o campo vale (1 - DECAY) da intensidade no bocal.
export const JET_DECAY = 0.5;

// Parâmetros de referência do soprador lateral (specs/asset_catalog.json).
export const DEFAULT_AIR_SPEED = 4;
export const DEFAULT_NOZZLE_YAW_OFFSET_DEG = 0;
export const NOZZLE_YAW_OFFSET_RANGE: [number, number] = [-45, 45];

// Marcador nozzle_origin do catálogo (specs/asset_catalog.json): local [0.04, 0.05, 0].
export const NOZZLE_ORIGIN_LOCAL: [number, number, number] = [0.04, 0.05, 0];

// Origem do jato no mundo a partir de uma peça fan (root + marcador local rotacionado).
// Usa a mesma convenção de rotação das portas (yaw de jogo leva +X para +Z).
export function nozzleWorld(
  piece: { cell: { c: number; r: number }; anchorHeightSteps: number; yawQuarterTurns: number },
  tile: number,
  heightStep: number,
  rotate: (x: number, z: number, yaw: number) => [number, number],
): { x: number; y: number; z: number } {
  const cx = (piece.cell.c + 0.5) * tile;
  const cz = (piece.cell.r + 0.5) * tile;
  const rootY = piece.anchorHeightSteps * heightStep;
  const [lx, lz] = rotate(NOZZLE_ORIGIN_LOCAL[0], NOZZLE_ORIGIN_LOCAL[2], piece.yawQuarterTurns);
  return { x: cx + lx, y: rootY + NOZZLE_ORIGIN_LOCAL[1], z: cz + lz };
}

/** Vetor de arrasto (N) sobre a esfera: F = 1/2 rho Cd A |v_air - v_ball| (v_air - v_ball). */
export function dragForce(
  vAir: { x: number; y: number; z: number },
  vBall: { x: number; y: number; z: number },
  mass = ballMass,
): { x: number; y: number; z: number } {
  void mass; // a força de arrasto independe da massa (é uma força de contato com o fluido)
  const dx = vAir.x - vBall.x;
  const dy = vAir.y - vBall.y;
  const dz = vAir.z - vBall.z;
  const rel = Math.hypot(dx, dy, dz);
  if (rel === 0) return { x: 0, y: 0, z: 0 };
  const area = Math.PI * ballRadius * ballRadius;
  const k = 0.5 * AIR_DENSITY * AIR_CD * area * rel;
  return { x: k * dx, y: k * dy, z: k * dz };
}

/**
 * Campo de velocidade do ar (m/s) em um ponto, ou zero fora da região de atuação.
 * Região: dentro do comprimento do jato (projeção na direção) E dentro do raio (perpendicular).
 * Decaimento linear ao longo do comprimento: intensidade vale no bocal e cai linearmente
 * até (1 - JET_DECAY) no fim do comprimento.
 */
export function airVelocityAt(
  point: { x: number; y: number; z: number },
  origin: { x: number; y: number; z: number },
  dir: { x: number; y: number; z: number },
  speed: number,
): { x: number; y: number; z: number } {
  if (speed <= 0) return { x: 0, y: 0, z: 0 };
  const rx = point.x - origin.x;
  const ry = point.y - origin.y;
  const rz = point.z - origin.z;
  const along = rx * dir.x + ry * dir.y + rz * dir.z;
  if (along < 0 || along > NOZZLE_LENGTH) return { x: 0, y: 0, z: 0 };
  const px = rx - along * dir.x;
  const py = ry - along * dir.y;
  const pz = rz - along * dir.z;
  const perp = Math.hypot(px, py, pz);
  if (perp > NOZZLE_RADIUS) return { x: 0, y: 0, z: 0 };
  const falloff = 1 - JET_DECAY * (along / NOZZLE_LENGTH);
  return { x: dir.x * speed * falloff, y: dir.y * speed * falloff, z: dir.z * speed * falloff };
}

/**
 * Força de vento resultante sobre a esfera (N), zero fora da região de atuação.
 * A força é aplicada por substep via addForce (docs/04 §5: não somar F e F*dt duas vezes).
 */
export function windForceOnBall(
  ballPos: { x: number; y: number; z: number },
  ballVel: { x: number; y: number; z: number },
  origin: { x: number; y: number; z: number },
  dir: { x: number; y: number; z: number },
  speed: number,
): { x: number; y: number; z: number } {
  const vAir = airVelocityAt(ballPos, origin, dir, speed);
  if (vAir.x === 0 && vAir.y === 0 && vAir.z === 0) return { x: 0, y: 0, z: 0 };
  return dragForce(vAir, ballVel);
}

/** Parâmetros efetivos de uma peça fan (com bloqueio do nível). */
export function fanParams(
  piece: { params: Record<string, unknown> },
  locks?: Record<string, unknown>,
) {
  const merged = { ...locks, ...piece.params };
  const num = (value: unknown, fallback: number) =>
    typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return {
    airSpeed: num(merged.airSpeed, DEFAULT_AIR_SPEED),
    nozzleYawOffsetDeg: num(merged.nozzleYawOffsetDeg, DEFAULT_NOZZLE_YAW_OFFSET_DEG),
  };
}

/**
 * Direção do jato em mundo: +X rotacionado pelo yaw da peça, com deslocamento opcional
 * nozzleYawOffsetDeg (graus, +/-45°) somado ao yaw. Convenção docs/04: yaw de jogo leva
 * +X para +Z; o offset é aplicado no mesmo sentido.
 */
export function jetDirection(yawQuarterTurns: number, nozzleYawOffsetDeg: number): { x: number; y: number; z: number } {
  const yaw = yawQuarterTurns * Math.PI / 2 + (nozzleYawOffsetDeg * Math.PI) / 180;
  return { x: Math.cos(yaw), y: 0, z: Math.sin(yaw) };
}