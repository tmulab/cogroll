// Física da mola (docs/04 §4): placa dinâmica com força elástica F = -kx (Lei de Hooke).
// A energia elástica U = 1/2 kx² é transferida via contato placa→bola, sem impulso artificial.
// A placa tem curso limitado e trava; ao liberar, a força da mola acelera a placa, que
// transfere energia à bola. Proibido ajustar v para acertar o funil (docs/04).
import { ballMass } from '../domain/catalog.ts';

// Faixas da interface inicial (docs/04 §4): k 5–45 N/m, compressão 0,01–0,04 m, ângulo 15–60°.
export const SPRING_K_RANGE: [number, number] = [5, 45];
export const COMPRESSION_RANGE: [number, number] = [0.01, 0.04];
export const ANGLE_RANGE: [number, number] = [15, 60];

// Parâmetros de referência do desafio 1 (docs/04 §4 e levels/level_001_draft.json).
export const CHALLENGE_SPRING_K = 20;
export const CHALLENGE_ANGLE_DEG = 30;
export const CHALLENGE_COMPRESSION = 0.025;

// Perdas efetivas do modelo energético (docs/04 §4). Com PLATE_MASS = 0,001 kg e massa da
// bola = 0,003 kg, a fração teórica m_bola / (m_bola + m_placa) = 0,75 = SPRING_ETA.
export const SPRING_ETA = 0.75;

// Massa da placa da mola (kg). Com 0,001 kg (1/3 da massa da bola), a placa transfere
// ~75% da energia elástica U = 1/2 kx² para a bola via contato físico na junta prismática.
export const PLATE_MASS = 0.001;

// Curso máximo da placa (m). Limitado pela compressão máxima da interface.
export const PLATE_TRAVEL = 0.04;

/** Energia elástica ideal U = 1/2 k x² (J), com k em N/m e x em m. */
export function springEnergy(k: number, compression: number): number {
  return 0.5 * k * compression * compression;
}

/** Força elástica F = k·x (N), com k em N/m e deslocamento x em m. */
export function springForce(k: number, displacement: number): number {
  return k * Math.abs(displacement);
}

/** Velocidade de lançamento v ≈ sqrt(2·eta·U/m) (m/s), com massa efetiva em kg. */
export function launchSpeed(k: number, compression: number, eta = SPRING_ETA, mass = ballMass): number {
  return Math.sqrt(2 * eta * springEnergy(k, compression) / mass);
}

/** Parâmetros efetivos de uma peça spring_launcher (com bloqueio do nível). */
export function springParams(piece: { params: Record<string, unknown> }, locks?: Record<string, unknown>) {
  const merged = { ...locks, ...piece.params };
  const num = (value: unknown, fallback: number) =>
    typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return {
    k: num(merged.springK, CHALLENGE_SPRING_K),
    compression: num(merged.compression, CHALLENGE_COMPRESSION),
    angleDeg: num(merged.angleDeg, CHALLENGE_ANGLE_DEG),
    eta: num(merged.eta, SPRING_ETA),
  };
}

/**
 * Condição de captura da esfera no assento do berço da mola: janela invariante ao yaw
 * centrada no assento (`seat`) com a esfera já freada pela trava frontal (docs/04 §4).
 */
export function inSpringCradle(
  position: { x: number; y: number; z: number },
  seat: { x: number; y: number; z: number },
  speed: number,
): boolean {
  return Math.abs(position.x - seat.x) <= 0.025
    && Math.abs(position.z - seat.z) <= 0.025
    && Math.abs(position.y - seat.y) <= 0.025
    && speed < 0.25;
}
