export const CABLE_LENGTH_CM = 180;

export function cableTourFrame(value: number) {
  const progress = Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
  const travel = Math.min(progress / 82, 1);
  const reveal = Math.max(0, (progress - 82) / 18);
  const eased = reveal * reveal * (3 - 2 * reveal);
  return { progress, centimeters: Math.round(travel * CABLE_LENGTH_CM), scale: 4 - 3 * eased, origin: travel * 100, complete: progress === 100 };
}