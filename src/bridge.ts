import { invoke, isTauri } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { applyHit, defaultPrefs, emptyDay, localDate, nextCombo, weekDates, type Day, type Prefs, type Snapshot, type Update } from './domain';
export const native = isTauri();
export const settingsWindow = native ? getCurrentWindow().label === "settings" : new URLSearchParams(location.search).get("view") === "settings";
const listeners = new Set<(event: Update) => void>();
const key = 'muyu-preview-v1';
type Demo = { prefs: Prefs; total: number; bestCombo: number; days: Record<string, Day> };
let demo: Demo = { prefs: defaultPrefs, total: 0, bestCombo: 0, days: {} };
try { const data=localStorage.getItem(key); if(data) demo=JSON.parse(data); } catch { /* preview storage may be disabled */ }
let combo = 0, last = -Infinity, rev = 0, demoKeyboard = false;
let timer: ReturnType<typeof setTimeout> | undefined;
function snapshot(): Snapshot { return { prefs:demo.prefs,total:demo.total,today:demo.days[localDate()]??emptyDay(),week:weekDates().map(date=>({date,...(demo.days[date]??emptyDay())})),bestCombo:demo.bestCombo,combo,keyboard:demoKeyboard,error:null,revision:rev }; }
function notify(hits=0,keyboardHit=false){rev++;try{localStorage.setItem(key,JSON.stringify(demo));}catch{/* no persistent storage */}const state=snapshot();for(const listener of listeners) listener({state,hits,keyboardHit});return state;}
function previewHit(keyboard=false){combo=nextCombo(combo,last,performance.now()); last=performance.now(); const d=localDate();demo.days[d]=applyHit(demo.days[d]??emptyDay(),1,keyboard,combo);demo.total++;demo.bestCombo=Math.max(demo.bestCombo,combo);clearTimeout(timer);timer=setTimeout(()=>{combo=0;notify();},900);return notify(1,keyboard);}
export const bridge = {
  get: () => native ? invoke<Snapshot>('get_state') : Promise.resolve(snapshot()),
  on: async (fn:(event:Update)=>void) => {
    if(native) return listen<Update>('muyu:update', e=>fn(e.payload));
    listeners.add(fn);return ()=>{listeners.delete(fn);};
  },
  knock: (keyboard=false) => native ? invoke<Snapshot>('knock') : Promise.resolve(previewHit(keyboard)),
  keyboard: (enabled:boolean) => native ? invoke<Snapshot>('set_keyboard',{enabled}) : Promise.resolve((()=>{demoKeyboard=enabled;combo=0;return notify();})()),
  prefs: (prefs:Prefs) => native ? invoke<Snapshot>('save_prefs',{prefs}) : Promise.resolve((()=>{demo.prefs=prefs;return notify();})()),
  drag: () => native ? getCurrentWindow().startDragging() : Promise.resolve(),
  openSettings: () => native ? invoke<void>('open_settings') : Promise.resolve(),
  closeSettings: () => native ? invoke<void>('close_settings') : Promise.resolve(),
  hide: () => native ? invoke<void>('hide_pet') : Promise.resolve(),
  show: () => native ? invoke<void>('show_pet') : Promise.resolve(),
};
