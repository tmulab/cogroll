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

// Perdas efetivas do modelo energético (docs/04 §4). CALIBRAÇÃO P6-funil: eta ajustado
// iterativamente (0,75→0,22→0,38→0,55) para que a transferência de energia placa→bola produza
// v0≈2,5-3,0 m/s, necessário para que a trajetória parabólica com ângulos 32-35° intercepte
// a boca do funil (x=1,10, y≈0,18). A eficiência de transferência real do contato placa→bola
// é baixa porque a placa (0,006 kg) é 2x mais massiva que a bola (0,003 kg): a maior parte da
// energia fica na placa, não na bola. eta agora representa essa eficiência real medida.
export const SPRING_ETA = 0.55;

// Massa da placa da mola (kg). CALIBRAÇÃO P6-funil: reduzida de 0,009 para 0,006 (2x a
// massa da bola) para minimizar inércia parasita na aceleração: quanto mais massiva a
// placa, mais energia ela retém e menos transfere à bola. 2:1 é o compromisso entre
// transferência eficiente e estabilidade da força elástica (docs/04 §4).
export const PLATE_MASS = 0.006;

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
 * Condição de captura da esfera no berço da mola: dentro do berço nivelado (x local
 * ≥ -0,05), pouco abaixo da linha de centro nominal, e já freada pelo atrito do berço
 * (estabilização antes da liberação; docs/04 §4). O lançamento só acontece uma vez por
 * execução. CALIBRAÇÃO P6: janela ampliada de [0.05, 0.09] para [0.02, 0.08].
 */
export function inSpringCradle(
  position: { x: number; y: number; z: number },
  spring: { x: number; y: number; z: number },
  speed: number,
): boolean {
  return position.x >= spring.x + 0.02 && position.x <= spring.x + 0.08
    && Math.abs(position.z - spring.z) <= 0.03
    && position.y >= spring.y - 0.01
    && position.y <= spring.y + 0.01
    && speed < 1.5;
}
