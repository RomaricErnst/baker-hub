// Round 103: an accepted plan stays put. With a baker-entered yeast amount the plan's shape (how the room time and the
// fridge share the hours: `PlanShape`) was re-derived from the wall clock on every load, so a reload or the passing of
// time changed a plan the baker had accepted. The shape the plan was accepted with is saved with the entry (its knead
// and shape, nothing else) and read back while the plan's inputs and its knead are the ones it was saved for. A changed
// input, or a time recorded off plan, no longer matches and the plan is derived afresh by the one builder (`entryPlan`).
import { ROOM_PLAN_MAX_H, type PlanShape } from '../utils';
import { recordedOnPlan } from './bakeExecution';

export interface AcceptedEntry {
  /** The plan inputs the shape was found for (`acceptedEntryKey`); the clock is not one of them. */
  key: string;
  /** The knead of the accepted plan. */
  mix: number;
  /** `buildSchedule`'s shape argument for it; absent: the engine's own plan. */
  shape?: PlanShape;
}

/** One string for the inputs of an entered amount's plan. Busy times by their edges only (covers are the plan's own). */
export function acceptedEntryKey(inputs: Record<string, unknown> & { blocks: { from: Date | number; to: Date | number; label?: string }[] }): string {
  const { blocks, ...rest } = inputs;
  const names = Object.keys(rest).sort();
  return JSON.stringify([names.map(name => [name, rest[name] ?? null]), blocks.map(b => [+b.from, +b.to, b.label ?? ''])]);
}

/** Whether the saved shape is this plan's: same inputs, and the same knead, or the knead the baker recorded on plan
 * (within `RECORDED_ON_PLAN_MS` of the accepted one: the plan's own step, round 11). */
export function acceptedEntryHolds(saved: AcceptedEntry | null | undefined, key: string | null, mix: number, recordedMixAt?: number): saved is AcceptedEntry {
  if (!saved || key === null || saved.key !== key) return false;
  if (saved.mix === mix) return true;
  return recordedMixAt !== undefined && recordedMixAt === mix && recordedOnPlan(mix, saved.mix);
}

/** No room-temperature plan beyond the cap (`ROOM_PLAN_MAX_H`): a room shape is never applied to a longer window. */
export function shapeWithinRoomCap(shape: PlanShape | undefined, mix: number, bake: number, fallback: PlanShape | undefined): PlanShape | undefined {
  if (shape && typeof shape === 'object' && shape.room && (bake - mix) / 3600000 > ROOM_PLAN_MAX_H + 1e-9) return fallback;
  return shape;
}

/** The shape a plan is built with: the accepted one while it holds, else derived now. */
export function resolveEntryShape(saved: AcceptedEntry | null | undefined, key: string | null, mix: number, bake: number, derive: () => PlanShape | undefined,
  o: { recordedMixAt?: number; fallback?: PlanShape } = {}): { shape: PlanShape | undefined; kept: boolean } {
  if (acceptedEntryHolds(saved, key, mix, o.recordedMixAt)) return { shape: saved.shape, kept: true };
  return { shape: shapeWithinRoomCap(derive(), mix, bake, o.fallback), kept: false };
}

/** A saved entry read back from a session, else null. */
export function normalizeAcceptedEntry(value: unknown): AcceptedEntry | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as { key?: unknown; mix?: unknown; shape?: unknown };
  if (typeof v.key !== 'string' || typeof v.mix !== 'number' || !Number.isFinite(v.mix)) return null;
  const s = v.shape as { rtScale?: unknown; room?: unknown; proof?: unknown; oneTrip?: unknown } | number | undefined | null;
  let shape: PlanShape | undefined;
  if (typeof s === 'number' && Number.isFinite(s)) shape = s;
  else if (s && typeof s === 'object' && typeof s.rtScale === 'number' && Number.isFinite(s.rtScale))
    shape = { rtScale: s.rtScale, ...(s.room === true ? { room: true } : {}), ...(s.proof === true ? { proof: true } : {}), ...(s.oneTrip === true ? { oneTrip: true } : {}) };
  else if (s !== undefined && s !== null) return null;
  return { key: v.key, mix: v.mix, ...(shape !== undefined ? { shape } : {}) };
}

export const sameShape = (a: PlanShape | undefined, b: PlanShape | undefined) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
