export type Prefs = { sound: boolean; volume: number; alwaysOnTop: boolean; reducedMotion: boolean };
export type Day = { total: number; keyboard: number; manual: number; bestCombo: number };
export type Snapshot = { prefs: Prefs; total: number; today: Day; week: Array<Day & { date: string }>; bestCombo: number; combo: number; keyboard: boolean; error: string | null; revision: number };
export type Update = { state: Snapshot; hits: number; keyboardHit: boolean };
export const COMBO_GAP = 900;
export const defaultPrefs: Prefs = { sound: true, volume: 55, alwaysOnTop: true, reducedMotion: false };
export const emptyDay = (): Day => ({ total: 0, keyboard: 0, manual: 0, bestCombo: 0 });
export function localDate(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}
export function weekDates(now = new Date()) {
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setDate(d.getDate() - (6 - i)); return localDate(d); });
}
export function nextCombo(previous: number, last: number, now: number, hits = 1) {
  return (now - last >= COMBO_GAP || now < last ? 0 : previous) + hits;
}
export function comboTitle(combo: number) { return combo >= 50 ? '入定' : combo >= 25 ? '心流' : combo >= 10 ? '渐入佳境' : '连击'; }
export function applyHit(day: Day, count: number, keyboard: boolean, combo: number): Day {
  return { total: day.total + count, keyboard: day.keyboard + (keyboard ? count : 0), manual: day.manual + (keyboard ? 0 : count), bestCombo: Math.max(day.bestCombo, combo) };
}
