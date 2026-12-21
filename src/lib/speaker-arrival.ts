export const SPEAKER_ARRIVAL_AT = "2026-12-26T19:35:00Z";

export function speakerArrivalRemaining(now: number) {
  const seconds = Math.max(0, Math.ceil((Date.parse(SPEAKER_ARRIVAL_AT) - now) / 1000));
  return { d: Math.floor(seconds / 86400), h: Math.floor((seconds % 86400) / 3600), m: Math.floor((seconds % 3600) / 60), s: seconds % 60, ended: seconds === 0 };
}