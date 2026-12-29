// Controlador físico determinístico dos mecanismos ativos do Pack 2 (120 Hz):
// conveyor_belt, trampoline, side_puncher, pinball_bumper e boost_pad.
// Todos os parâmetros são clampeados e deterministicamente derivados de piece.params + locks.
import type RAPIER from '@dimforge/rapier3d-compat';
import { cellCenter, heightStep, rotatePlanar } from '../domain/catalog.ts';
import type { Piece } from '../domain/scene.ts';
import { DT } from '../physics/world.ts';

export const BELT_SPEED_RANGE: readonly [number, number] = [-3.0, 3.0];
export const DEFAULT_BELT_SPEED = 1.4;

export const TRAMPOLINE_SPEED_RANGE: readonly [number, number] = [1.2, 3.6];
export const DEFAULT_TRAMPOLINE_SPEED = 2.1;
export const TRAMPOLINE_TILT_RANGE: readonly [number, number] = [0, 25];
export const DEFAULT_TRAMPOLINE_TILT = 12;

export const PUNCH_SPEED_RANGE: readonly [number, number] = [1.2, 3.5];
export const DEFAULT_PUNCH_SPEED = 2.0;

export const BUMPER_SPEED_RANGE: readonly [number, number] = [1.2, 3.2];
export const DEFAULT_BUMPER_SPEED = 2.1;

export const BOOST_SPEED_RANGE: readonly [number, number] = [1.5, 4.0];
export const DEFAULT_BOOST_SPEED = 2.6;

function clamp(v: number, [lo, hi]: readonly [number, number], fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.min(hi, Math.max(lo, v));
}

function mergeParams(piece: Piece, locks?: Record<string, Record<string, unknown>>): Record<string, unknown> {
  return { ...(locks?.[piece.assetId] ?? {}), ...piece.params };
}

export function conveyorParams(piece: Piece, locks?: Record<string, Record<string, unknown>>) {
  const m = mergeParams(piece, locks);
  return { beltSpeed: clamp(m.beltSpeed as number, BELT_SPEED_RANGE, DEFAULT_BELT_SPEED) };
}

export function trampolineParams(piece: Piece, locks?: Record<string, Record<string, unknown>>) {
  const m = mergeParams(piece, locks);
  return {
    bounceSpeed: clamp(m.bounceSpeed as number, TRAMPOLINE_SPEED_RANGE, DEFAULT_TRAMPOLINE_SPEED),
    tiltDeg: clamp(m.tiltDeg as number, TRAMPOLINE_TILT_RANGE, DEFAULT_TRAMPOLINE_TILT),
  };
}

export function sidePuncherParams(piece: Piece, locks?: Record<string, Record<string, unknown>>) {
  const m = mergeParams(piece, locks);
  return { punchSpeed: clamp(m.punchSpeed as number, PUNCH_SPEED_RANGE, DEFAULT_PUNCH_SPEED) };
}

export function pinballBumperParams(piece: Piece, locks?: Record<string, Record<string, unknown>>) {
  const m = mergeParams(piece, locks);
  return { bumperSpeed: clamp(m.bumperSpeed as number, BUMPER_SPEED_RANGE, DEFAULT_BUMPER_SPEED) };
}

export function boostPadParams(piece: Piece, locks?: Record<string, Record<string, unknown>>) {
  const m = mergeParams(piece, locks);
  return { boostSpeed: clamp(m.boostSpeed as number, BOOST_SPEED_RANGE, DEFAULT_BOOST_SPEED) };
}

export type Pack2VisualState = {
  pieceId: string;
  assetId: string;
  beltSpeed?: number;
  boostSpeed?: number;
  pulse: number; // 0..1 decaimento visual após impacto/acionamento
};

type ActiveEntry = {
  piece: Piece;
  cx: number;
  cz: number;
  rootY: number;
  dirX: [number, number];
  dirZ: [number, number];
  beltSpeed: number;
  bounceSpeed: number;
  tiltDeg: number;
  punchSpeed: number;
  bumperSpeed: number;
  boostSpeed: number;
  cooldown: number;
  lastHitTick: number;
};

function toLocal(e: ActiveEntry, wx: number, wz: number): [number, number] {
  const dx = wx - e.cx;
  const dz = wz - e.cz;
  return [
    dx * e.dirX[0] + dz * e.dirX[1],
    dx * e.dirZ[0] + dz * e.dirZ[1],
  ];
}

export function createPack2Controller(
  pieces: Piece[],
  locks?: Record<string, Record<string, unknown>>,
) {
  const entries: ActiveEntry[] = [];
  for (const piece of pieces) {
    if (
      piece.assetId !== 'conveyor_belt' &&
      piece.assetId !== 'trampoline' &&
      piece.assetId !== 'side_puncher' &&
      piece.assetId !== 'pinball_bumper' &&
      piece.assetId !== 'boost_pad'
    ) continue;
    const { x: cx, z: cz } = cellCenter(piece.cell.c, piece.cell.r);
    const cp = conveyorParams(piece, locks);
    const tp = trampolineParams(piece, locks);
    const sp = sidePuncherParams(piece, locks);
    const bp = pinballBumperParams(piece, locks);
    const xp = boostPadParams(piece, locks);
    entries.push({
      piece,
      cx,
      cz,
      rootY: piece.anchorHeightSteps * heightStep,
      dirX: rotatePlanar(1, 0, piece.yawQuarterTurns),
      dirZ: rotatePlanar(0, 1, piece.yawQuarterTurns),
      beltSpeed: cp.beltSpeed,
      bounceSpeed: tp.bounceSpeed,
      tiltDeg: tp.tiltDeg,
      punchSpeed: sp.punchSpeed,
      bumperSpeed: bp.bumperSpeed,
      boostSpeed: xp.boostSpeed,
      cooldown: 0,
      lastHitTick: -999,
    });
  }

  function step(ball: RAPIER.RigidBody, tick: number) {
    if (entries.length === 0) return;
    const pos = ball.translation();
    const vel = ball.linvel();
    let vx = vel.x;
    let vy = vel.y;
    let vz = vel.z;
    let changed = false;

    for (const e of entries) {
      if (e.cooldown > 0) e.cooldown--;
      const [lx, lz] = toLocal(e, pos.x, pos.z);
      const ly = pos.y - e.rootY;

      switch (e.piece.assetId) {
        case 'conveyor_belt': {
          if (Math.abs(lx) <= 0.105 && Math.abs(lz) <= 0.038 && ly >= 0.032 && ly <= 0.072) {
            const vAlong = vx * e.dirX[0] + vz * e.dirX[1];
            const dv = Math.max(-14 * DT, Math.min(14 * DT, e.beltSpeed - vAlong));
            vx += e.dirX[0] * dv;
            vz += e.dirX[1] * dv;
            changed = true;
          }
          break;
        }
        case 'boost_pad': {
          if (Math.abs(lx) <= 0.105 && Math.abs(lz) <= 0.038 && ly >= 0.032 && ly <= 0.072) {
            const vAlong = vx * e.dirX[0] + vz * e.dirX[1];
            if (vAlong < e.boostSpeed) {
              const next = Math.min(e.boostSpeed, vAlong + 24 * DT);
              const dv = next - vAlong;
              vx += e.dirX[0] * dv;
              vz += e.dirX[1] * dv;
              e.lastHitTick = tick;
              changed = true;
            }
          }
          break;
        }
        case 'trampoline': {
          if (e.cooldown === 0 && Math.hypot(lx, lz) <= 0.074 && ly >= 0.024 && ly <= 0.062 && vy <= 0.35) {
            const tiltRad = e.tiltDeg * Math.PI / 180;
            const vHoriz = e.bounceSpeed * Math.sin(tiltRad);
            const vUp = e.bounceSpeed * Math.cos(tiltRad);
            vx = vx * 0.45 + e.dirX[0] * vHoriz;
            vz = vz * 0.45 + e.dirX[1] * vHoriz;
            vy = vUp;
            e.cooldown = 18;
            e.lastHitTick = tick;
            changed = true;
          }
          break;
        }
        case 'side_puncher': {
          if (e.cooldown === 0 && Math.abs(lx) <= 0.045 && lz >= -0.040 && lz <= 0.045 && ly >= 0.032 && ly <= 0.088) {
            vx = e.dirZ[0] * e.punchSpeed;
            vz = e.dirZ[1] * e.punchSpeed;
            vy = Math.max(vy, 0.08);
            e.cooldown = 30;
            e.lastHitTick = tick;
            changed = true;
          }
          break;
        }
        case 'pinball_bumper': {
          const r = Math.hypot(lx, lz);
          if (e.cooldown === 0 && r > 0.002 && r <= 0.080 && ly >= 0.032 && ly <= 0.088) {
            const lnx = lx / r;
            const lnz = lz / r;
            const wnx = lnx * e.dirX[0] + lnz * e.dirZ[0];
            const wnz = lnx * e.dirX[1] + lnz * e.dirZ[1];
            vx = wnx * e.bumperSpeed;
            vz = wnz * e.bumperSpeed;
            vy = Math.max(vy, 0.06);
            e.cooldown = 18;
            e.lastHitTick = tick;
            changed = true;
          }
          break;
        }
      }
    }

    if (changed) {
      ball.setLinvel({ x: vx, y: vy, z: vz }, true);
      if (entries.some(e => e.lastHitTick === tick && (e.piece.assetId === 'pinball_bumper' || e.piece.assetId === 'side_puncher'))) {
        // Match rolling spin lightly so contact friction doesn't immediately brake a sharp reversal
        ball.setAngvel({ x: -vz / 0.02, y: 0, z: vx / 0.02 }, true);
      }
      ball.wakeUp();
    }
  }

  function reset() {
    for (const e of entries) {
      e.cooldown = 0;
      e.lastHitTick = -999;
    }
  }

  function snapshot(tick: number): Pack2VisualState[] {
    return entries.map(e => {
      const elapsed = tick - e.lastHitTick;
      const pulse = elapsed >= 0 && elapsed < 28 ? Math.max(0, 1 - elapsed / 28) : 0;
      return {
        pieceId: e.piece.id,
        assetId: e.piece.assetId,
        beltSpeed: e.piece.assetId === 'conveyor_belt' ? e.beltSpeed : undefined,
        boostSpeed: e.piece.assetId === 'boost_pad' ? e.boostSpeed : undefined,
        pulse,
      };
    });
  }

  return { step, reset, snapshot };
}
