// Parâmetros ajustáveis por peça (P8): a UI edita o que os mecanismos já consomem.
// springParams/fanParams fazem merge { ...locks, ...piece.params } — esta ordem é a
// mesma usada aqui para o valor efetivo. As faixas vêm dos próprios mecanismos
// (spring.ts/wind.ts); nada de números soltos em outro lugar.
import {
  SPRING_K_RANGE, COMPRESSION_RANGE, ANGLE_RANGE,
  CHALLENGE_SPRING_K, CHALLENGE_COMPRESSION, CHALLENGE_ANGLE_DEG,
} from '../mechanisms/spring.ts';
import {
  AIR_SPEED_RANGE, NOZZLE_YAW_OFFSET_RANGE, DEFAULT_AIR_SPEED, DEFAULT_NOZZLE_YAW_OFFSET_DEG,
} from '../mechanisms/wind.ts';
import {
  BELT_SPEED_RANGE, DEFAULT_BELT_SPEED,
  TRAMPOLINE_SPEED_RANGE, DEFAULT_TRAMPOLINE_SPEED,
  TRAMPOLINE_TILT_RANGE, DEFAULT_TRAMPOLINE_TILT,
  PUNCH_SPEED_RANGE, DEFAULT_PUNCH_SPEED,
  BUMPER_SPEED_RANGE, DEFAULT_BUMPER_SPEED,
  BOOST_SPEED_RANGE, DEFAULT_BOOST_SPEED,
} from '../mechanisms/pack2.ts';

export type ParamSpec = {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  // Valor usado quando nem piece.params nem locks trazem o campo (mesmos defaults
  // que springParams/fanParams).
  fallback: number;
};

export const PARAM_SPECS: Record<string, ParamSpec[]> = {
  spring_launcher: [
    { key: 'springK', label: 'Constante k', min: SPRING_K_RANGE[0], max: SPRING_K_RANGE[1], step: 1, unit: 'N/m', fallback: CHALLENGE_SPRING_K },
    { key: 'compression', label: 'Compressão', min: COMPRESSION_RANGE[0], max: COMPRESSION_RANGE[1], step: 0.001, unit: 'm', fallback: CHALLENGE_COMPRESSION },
    { key: 'angleDeg', label: 'Ângulo', min: ANGLE_RANGE[0], max: ANGLE_RANGE[1], step: 1, unit: '°', fallback: CHALLENGE_ANGLE_DEG },
  ],
  fan: [
    { key: 'airSpeed', label: 'Velocidade do ar', min: AIR_SPEED_RANGE[0], max: AIR_SPEED_RANGE[1], step: 0.5, unit: 'm/s', fallback: DEFAULT_AIR_SPEED },
    { key: 'nozzleYawOffsetDeg', label: 'Offset do bico', min: NOZZLE_YAW_OFFSET_RANGE[0], max: NOZZLE_YAW_OFFSET_RANGE[1], step: 1, unit: '°', fallback: DEFAULT_NOZZLE_YAW_OFFSET_DEG },
  ],
  conveyor_belt: [
    { key: 'beltSpeed', label: 'Velocidade da esteira', min: BELT_SPEED_RANGE[0], max: BELT_SPEED_RANGE[1], step: 0.2, unit: 'm/s', fallback: DEFAULT_BELT_SPEED },
  ],
  trampoline: [
    { key: 'bounceSpeed', label: 'Impulso do salto', min: TRAMPOLINE_SPEED_RANGE[0], max: TRAMPOLINE_SPEED_RANGE[1], step: 0.1, unit: 'm/s', fallback: DEFAULT_TRAMPOLINE_SPEED },
    { key: 'tiltDeg', label: 'Inclinação', min: TRAMPOLINE_TILT_RANGE[0], max: TRAMPOLINE_TILT_RANGE[1], step: 1, unit: '°', fallback: DEFAULT_TRAMPOLINE_TILT },
  ],
  side_puncher: [
    { key: 'punchSpeed', label: 'Força do soco', min: PUNCH_SPEED_RANGE[0], max: PUNCH_SPEED_RANGE[1], step: 0.1, unit: 'm/s', fallback: DEFAULT_PUNCH_SPEED },
  ],
  pinball_bumper: [
    { key: 'bumperSpeed', label: 'Rebote', min: BUMPER_SPEED_RANGE[0], max: BUMPER_SPEED_RANGE[1], step: 0.1, unit: 'm/s', fallback: DEFAULT_BUMPER_SPEED },
  ],
  boost_pad: [
    { key: 'boostSpeed', label: 'Velocidade turbo', min: BOOST_SPEED_RANGE[0], max: BOOST_SPEED_RANGE[1], step: 0.1, unit: 'm/s', fallback: DEFAULT_BOOST_SPEED },
  ],
};

export function paramSpecs(assetId: string): ParamSpec[] {
  return PARAM_SPECS[assetId] ?? [];
}

// Valor efetivo: piece.params > locks > fallback (mesma ordem de springParams/fanParams).
export function effectiveParam(
  assetId: string,
  key: string,
  params: Record<string, unknown>,
  locks?: Record<string, unknown>,
): number {
  const merged: Record<string, unknown> = { ...(locks ?? {}), ...params };
  const value = merged[key];
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return paramSpecs(assetId).find(spec => spec.key === key)?.fallback ?? 0;
}

export function clampParam(spec: ParamSpec, value: number): number {
  if (!Number.isFinite(value)) return spec.fallback;
  return Math.min(spec.max, Math.max(spec.min, value));
}