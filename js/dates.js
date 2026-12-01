// Calendar time. Everything uses the device's local time (Helena's phone = Europe/Berlin).
// Dev params (harmless for normal use):
//   ?date=2026-12-05        pretend "now" is that local date at 09:00 (the clock keeps ticking from there)
//   ?date=2026-12-05T23:59  optional explicit time
//   ?preview=1              every door unlocked

export const YEAR = 2026;
const DAY_MS = 86400000;

const params = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');

// offset (ms) between the pretend clock and the real clock
const offset = (() => {
  const raw = params.get('date');
  if (!raw) return 0;
  const m = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (!m) return 0;
  const [, y, mo, d, hh = '9', mm = '0', ss = '0'] = m;
  const target = new Date(+y, +mo - 1, +d, +hh, +mm, +ss);
  return Number.isNaN(target.getTime()) ? 0 : target.getTime() - Date.now();
})();

/** Current Date; honors ?date= */
export function now() {
  return new Date(Date.now() + offset);
}

/** ?preview=1 unlocks every door */
export function isPreview() {
  return params.get('preview') === '1';
}

/** Local midnight at which door `day` opens. */
export function unlockDate(day) {
  return new Date(YEAR, 11, day, 0, 0, 0);
}

export function isUnlocked(day) {
  return isPreview() || now() >= unlockDate(day);
}

/** 0 before Dec 1 of YEAR; 1..24 during Dec 1–24; 25 after Dec 24 (or in later years). */
export function todayDay() {
  const n = now();
  if (n < unlockDate(1)) return 0;
  if (n.getFullYear() === YEAR && n.getMonth() === 11 && n.getDate() <= 24) return n.getDate();
  return 25;
}

/** Milliseconds until door `day` unlocks (0 if already open). */
export function msUntilUnlock(day) {
  if (isPreview()) return 0;
  return Math.max(0, unlockDate(day).getTime() - now().getTime());
}

/** Calendar days from today until door `day` unlocks (1 = tomorrow, 0 = today or past). */
export function daysUntil(day) {
  const n = now();
  const startOfToday = new Date(n.getFullYear(), n.getMonth(), n.getDate());
  return Math.max(0, Math.round((unlockDate(day).getTime() - startOfToday.getTime()) / DAY_MS));
}

/** Split a duration into { d, h, m, s }. */
export function splitDuration(ms) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return {
    d: Math.floor(total / 86400),
    h: Math.floor((total % 86400) / 3600),
    m: Math.floor((total % 3600) / 60),
    s: total % 60,
  };
}
