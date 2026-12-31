import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { bridge, native, settingsWindow } from './bridge';
import { type Prefs, type Snapshot, comboTitle, defaultPrefs, emptyDay } from './domain';
import { Fish } from './Fish';
import { unlockAudio } from './sound';
import { useMalletFeedback } from './useMalletFeedback';
import './style.css';

const initial: Snapshot={prefs:defaultPrefs,total:0,today:emptyDay(),week:[],bestCombo:0,combo:0,keyboard:false,error:null,revision:-1};
const fmt=(n:number)=>n.toLocaleString('zh-CN');
function App() {
  const [state,setState]=useState(initial);
  const {motion,pulse,gain,hit,reset}=useMalletFeedback(state.prefs.reducedMotion);
  const [settings,setSettings]=useState(settingsWindow);
  const [notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[mutedPreview,setMutedPreview]=useState(false);
  const stateRef=useRef(initial);
  const isSettingsWindow = settingsWindow;
  function apply(next:Snapshot){if(next.revision>=stateRef.current.revision){stateRef.current=next;setState(next);}}
  useEffect(()=>{
    let alive=true;let dispose:undefined|(()=>void);
    void bridge.on(event=>{
      if(!alive)return;
      if(event.state.revision<stateRef.current.revision)return;
      apply(event.state);
      if(event.hits>0&&!isSettingsWindow){
        hit(event.state,event.hits);
      }
    }).then(unlisten=>{if(alive){dispose=unlisten;void bridge.get().then(apply).catch(err=>setNotice(String(err)));}else unlisten();}).catch(err=>setNotice(String(err)));
    const interval=setInterval(()=>{void bridge.get().then(apply).catch(()=>{});},15000);
    return()=>{alive=false;dispose?.();clearInterval(interval);};
  },[isSettingsWindow,hit]);
  useEffect(()=>{if(settings||mutedPreview)reset();},[settings,mutedPreview,reset]);
  const knock=useCallback((keyboard=false)=>{
    unlockAudio();void bridge.knock(keyboard).then(apply).catch(err=>setNotice(String(err)));
  },[]);
  useEffect(()=>{
    const handle=(event:KeyboardEvent)=>{
      if(settings||event.repeat||event.altKey||event.ctrlKey||event.metaKey||event.target instanceof HTMLInputElement)return;
      // Let focused buttons handle their own native activation without counting twice.
      if(event.target instanceof HTMLButtonElement&&(event.code==='Space'||event.code==='Enter'))return;
      if(!native&&stateRef.current.keyboard)knock(true);
      else if(!stateRef.current.keyboard&&event.code==='Space'){event.preventDefault();knock();}
    };
    window.addEventListener('keydown',handle);return()=>window.removeEventListener('keydown',handle);
  },[knock,settings]);
  async function mode(enabled:boolean){
    setBusy(true);setNotice('');unlockAudio();
    try{apply(await bridge.keyboard(enabled));}catch(e){setNotice(String(e));}finally{setBusy(false);}
  }
  async function save(part:Partial<Prefs>){
    setBusy(true);setNotice('');
    try{apply(await bridge.prefs({...stateRef.current.prefs,...part}));}catch(e){setNotice(String(e));}finally{setBusy(false);}
  }
  function open(){unlockAudio();if(native)void bridge.openSettings().catch(e=>setNotice(String(e)));else setSettings(true);}
  function close(){if(native)void bridge.closeSettings();else setSettings(false);}
  function hide(){if(native)void bridge.hide().catch(e=>setNotice(String(e)));else{void mode(false);setMutedPreview(true);}}
  if(settings) return <main className="settings">
    <header className="settings-head"><div><span className="eyebrow">MUYU / 一念</span><h1>给自己一点宁静</h1><p>只记次数，不记录输入内容。</p></div><button className="icon" title="返回" onClick={close}>×</button></header>
    <section className="stat-grid"><div><span>今日功德</span><strong>{fmt(state.today.total)}</strong><small>键盘 {fmt(state.today.keyboard)} · 手动 {fmt(state.today.manual)}</small></div><div><span>历史最高连击</span><strong>{fmt(state.bestCombo)}</strong><small>累计 {fmt(state.total)} 次</small></div></section>
    <section className="panel"><h2>近七日 <span>次</span></h2><div className="chart">{state.week.map(day=><div className="chart-col" key={day.date}><span>{fmt(day.total)}</span><div className="bar-track"><div style={{height:Math.max(3,Math.round(day.total/Math.max(1,...state.week.map(d=>d.total))*100))+'%'}}/></div><small>{day.date.slice(5)}</small></div>)}</div></section>
    <section className="panel"><h2>敲击模式</h2><label className="setting-line"><div><b>全局键盘模式</b><small>{native?'开启后，其他应用中的每次按键也会自动敲击。':'浏览器预览仅响应本页面聚焦时的输入。'}</small></div><input type="checkbox" checked={state.keyboard} disabled={busy} onChange={e=>void mode(e.target.checked)}/></label><p className="privacy">默认关闭。只读取键按下的通知，不读取键值、输入文字或剪贴板；隐藏木鱼时关闭监听。按键长按的系统重复事件也计数。</p></section>
    <section className="panel"><h2>体验偏好</h2><label className="setting-line"><b>木鱼音效</b><input type="checkbox" checked={state.prefs.sound} disabled={busy} onChange={e=>void save({sound:e.target.checked})}/></label><label className="setting-line"><b>音量 {state.prefs.volume}%</b><input type="range" min="0" max="100" value={state.prefs.volume} disabled={busy} onChange={e=>void save({volume:Number(e.target.value)})}/></label><label className="setting-line"><b>窗口置顶</b><input type="checkbox" checked={state.prefs.alwaysOnTop} disabled={busy} onChange={e=>void save({alwaysOnTop:e.target.checked})}/></label><label className="setting-line"><b>减少动画</b><input type="checkbox" checked={state.prefs.reducedMotion} disabled={busy} onChange={e=>void save({reducedMotion:e.target.checked})}/></label></section>
    {(notice||state.error)&&<div className="error" role="alert">{notice||state.error}</div>}<button className="primary" onClick={()=>{if(native)void bridge.show();else{setMutedPreview(false);close();}}}>显示木鱼</button><p className="foot">所有统计保存在本机 · 无账号 · 无网络上传</p>
  </main>;
  return <main className={'pet '+(state.prefs.reducedMotion?'reduce ':'')+(!native?'preview ':'')+(mutedPreview?'hidden-preview':'')}>
    {mutedPreview?<button className="primary" onClick={()=>setMutedPreview(false)}>显示木鱼</button>:<>
      <div className="pet-top"><span className="brand" data-tauri-drag-region onPointerDown={e=>{if(e.button===0)void bridge.drag();}}>⠿ 一念</span><button className={'mode-pill '+(state.keyboard?'active':'')} aria-pressed={state.keyboard} disabled={busy||state.revision<0} onClick={()=>void mode(!state.keyboard)}><i/>{state.keyboard?'键盘模式':'手动模式'}</button><button className="icon more" aria-label="设置" onClick={open}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.64 5.64l1.41 1.41m9.9 9.9 1.41 1.41M18.36 5.64l-1.41 1.41m-9.9 9.9-1.41 1.41"/><circle cx="12" cy="12" r="6.8"/></svg></button><button className="icon hide" aria-label="隐藏" onClick={hide}>−</button></div>
      <div className="counter"><span>今日功德</span><strong>{fmt(state.today.total)}</strong></div>
      <div className="play-area"><button className="fish-button" aria-label="敲击木鱼" onClick={()=>knock()} disabled={state.revision<0}><Fish motion={motion}/></button>
        {gain>0&&<div className="gain" key={pulse}>功德 +{gain}</div>}
        {state.combo>=3&&<div className="combo" aria-live="polite"><span>COMBO × {fmt(state.combo)}</span><small>{comboTitle(state.combo)}</small></div>}
      </div>
      <div className="hint">{state.keyboard?'开始打字 · 每一下都是回应':'点击木鱼 / 空格 · 静心一刻'}</div>
      {(notice||state.error)&&<div className="pet-error" role="alert">{notice||state.error}<button onClick={()=>setNotice('')}>知道了</button></div>}
      {!native&&<div className="preview-label">浏览器预览 · 本地键盘</div>}
    </>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App/></React.StrictMode>);
