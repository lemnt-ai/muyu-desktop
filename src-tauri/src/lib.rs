mod keyboard;
mod model;
use chrono::{Duration as Days, Local};
use model::{Combo, Data, Day, Prefs};
use serde::Serialize;
use std::{
    path::PathBuf,
    sync::Mutex,
    thread,
    time::{Duration, Instant},
};
use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    AppHandle, Emitter, Manager, State, WindowEvent,
};

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct DayView {
    date: String,
    #[serde(flatten)]
    stats: Day,
}
#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct Snapshot {
    prefs: Prefs,
    total: u64,
    today: Day,
    week: Vec<DayView>,
    best_combo: u64,
    combo: u64,
    keyboard: bool,
    error: Option<String>,
    revision: u64,
}
#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct Update {
    state: Snapshot,
    hits: u32,
    keyboard_hit: bool,
}
struct Runtime {
    data: Data,
    path: PathBuf,
    combo: Combo,
    monitor: Option<keyboard::Monitor>,
    dirty: bool,
    last_save: Instant,
    error: Option<String>,
    blocked: bool,
    revision: u64,
}
type Shared = Mutex<Runtime>;
impl Runtime {
    fn advance(&mut self) {
        self.revision = self.revision.saturating_add(1);
    }
    fn snapshot(&self) -> Snapshot {
        let today = Local::now().date_naive();
        let week = (0..7)
            .rev()
            .map(|n| {
                let date = (today - Days::days(n)).format("%Y-%m-%d").to_string();
                let stats = self.data.days.get(&date).cloned().unwrap_or_default();
                DayView { date, stats }
            })
            .collect();
        Snapshot {
            prefs: self.data.prefs.clone(),
            total: self.data.total,
            today: self
                .data
                .days
                .get(&today.to_string())
                .cloned()
                .unwrap_or_default(),
            week,
            best_combo: self.data.best_combo,
            combo: if self.combo.active(Instant::now()) {
                self.combo.count
            } else {
                0
            },
            keyboard: self.monitor.is_some(),
            error: self.error.clone(),
            revision: self.revision,
        }
    }
    fn hits(&mut self, count: u32, keyboard: bool) {
        if count == 0 || self.blocked {
            return;
        }
        let combo = self.combo.hit(count.into(), Instant::now());
        self.data.hit(
            &Local::now().date_naive().to_string(),
            count.into(),
            keyboard,
            combo,
        );
        self.dirty = true;
        self.advance();
    }
    fn flush(&mut self) {
        if !self.dirty || self.blocked {
            return;
        }
        match self.data.save(&self.path) {
            Ok(()) => {
                self.dirty = false;
                self.error = None;
            }
            Err(e) => {
                self.error = Some(format!("保存失败：{e}"));
            }
        }
        self.last_save = Instant::now();
        self.advance();
    }
    fn stop_keyboard(&mut self) {
        if let Some(mut monitor) = self.monitor.take() {
            monitor.stop();
            let count = monitor.drain();
            self.hits(count, true);
        }
        self.combo.reset();
        self.advance();
    }
}
fn publish(app: &AppHandle, s: &Runtime, hits: u32, keyboard_hit: bool) -> Snapshot {
    let state = s.snapshot();
    let _ = app.emit(
        "muyu:update",
        Update {
            state: state.clone(),
            hits,
            keyboard_hit,
        },
    );
    state
}
fn lock(state: &Shared) -> Result<std::sync::MutexGuard<'_, Runtime>, String> {
    state.lock().map_err(|_| "应用状态不可用".into())
}
#[tauri::command]
fn get_state(state: State<'_, Shared>) -> Result<Snapshot, String> {
    Ok(lock(&state)?.snapshot())
}
#[tauri::command]
fn knock(app: AppHandle, state: State<'_, Shared>) -> Result<Snapshot, String> {
    let mut s = lock(&state)?;
    if s.blocked {
        return Err(s.error.clone().unwrap_or_default());
    }
    s.hits(1, false);
    Ok(publish(&app, &s, 1, false))
}
#[tauri::command]
fn set_keyboard(
    app: AppHandle,
    state: State<'_, Shared>,
    enabled: bool,
) -> Result<Snapshot, String> {
    let mut s = lock(&state)?;
    if enabled && s.monitor.is_none() {
        if s.blocked {
            return Err(s.error.clone().unwrap_or_default());
        }
        let pet = app.get_webview_window("pet").ok_or("木鱼窗口不可用")?;
        if !pet.is_visible().map_err(|e| e.to_string())? {
            return Err("请先显示木鱼窗口".into());
        }
        s.monitor = Some(keyboard::Monitor::start()?);
        s.combo.reset();
        s.advance();
    } else if !enabled {
        s.stop_keyboard();
        s.flush();
    }
    Ok(publish(&app, &s, 0, false))
}
#[tauri::command]
fn save_prefs(
    app: AppHandle,
    state: State<'_, Shared>,
    mut prefs: Prefs,
) -> Result<Snapshot, String> {
    prefs.volume = prefs.volume.min(100);
    let mut s = lock(&state)?;
    if s.blocked {
        return Err(s.error.clone().unwrap_or_default());
    }
    if let Some(pet) = app.get_webview_window("pet") {
        pet.set_always_on_top(prefs.always_on_top)
            .map_err(|e| e.to_string())?;
    }
    s.data.prefs = prefs;
    s.dirty = true;
    s.flush();
    Ok(publish(&app, &s, 0, false))
}
fn pause(app: &AppHandle) {
    if let Ok(mut s) = app.state::<Shared>().lock() {
        s.stop_keyboard();
        s.flush();
        publish(app, &s, 0, false);
    }
}
fn reveal(app: &AppHandle, label: &str) {
    if let Some(w) = app.get_webview_window(label) {
        let _ = w.show();
        let _ = w.set_focus();
    }
}
#[tauri::command]
fn open_settings(app: AppHandle) {
    reveal(&app, "settings");
}
#[tauri::command]
fn hide_pet(app: AppHandle) {
    pause(&app);
    if let Some(w) = app.get_webview_window("pet") {
        let _ = w.hide();
    }
}
#[tauri::command]
fn show_pet(app: AppHandle) {
    reveal(&app, "pet");
}
#[tauri::command]
fn close_settings(app: AppHandle) {
    if let Some(w) = app.get_webview_window("settings") {
        let _ = w.hide();
    }
}
fn worker(app: AppHandle) {
    thread::spawn(move || loop {
        thread::sleep(Duration::from_millis(35));
        let state = app.state::<Shared>();
        let Ok(mut s) = state.lock() else { break };
        let mut changed = false;
        let mut count = 0;
        if let Some(m) = s.monitor.as_ref() {
            count = m.drain();
            if m.finished() {
                s.monitor.take();
                s.error = Some("键盘模式已停止，请检查系统权限".into());
                s.advance();
                changed = true;
            }
        }
        if count > 0 {
            s.hits(count, true);
            changed = true;
        }
        if s.combo.count > 0 && !s.combo.active(Instant::now()) {
            s.combo.reset();
            s.advance();
            changed = true;
        }
        if s.dirty && s.last_save.elapsed() >= Duration::from_secs(1) {
            s.flush();
            changed = true;
        }
        if changed {
            publish(&app, &s, count, true);
        }
    });
}
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            reveal(app, "pet");
        }))
        .setup(|app| {
            let path = app.path().app_data_dir()?.join("stats.json");
            let (data, error, blocked) = match Data::load(&path) {
                Ok(data) => (data, None, false),
                Err(e) => (Data::default(), Some(e), true),
            };
            if let Some(pet) = app.get_webview_window("pet") {
                pet.set_always_on_top(data.prefs.always_on_top)?;
            }
            app.manage(Mutex::new(Runtime {
                data,
                path,
                combo: Combo::default(),
                monitor: None,
                dirty: false,
                last_save: Instant::now(),
                error,
                blocked,
                revision: 0,
            }));
            let show = MenuItem::with_id(app, "show", "显示木鱼", true, None::<&str>)?;
            let settings = MenuItem::with_id(app, "settings", "设置与统计", true, None::<&str>)?;
            let hide = MenuItem::with_id(app, "hide", "隐藏并暂停", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "退出", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show, &settings, &hide, &quit])?;
            let icon = app.default_window_icon().cloned().ok_or("缺少托盘图标")?;
            TrayIconBuilder::new()
                .icon(icon)
                .tooltip("一念木鱼")
                .menu(&menu)
                .on_menu_event(|app, event| match event.id.as_ref() {
                    "show" => reveal(app, "pet"),
                    "settings" => reveal(app, "settings"),
                    "hide" => hide_pet(app.clone()),
                    "quit" => {
                        pause(app);
                        app.exit(0);
                    }
                    _ => {}
                })
                .build(app)?;
            worker(app.handle().clone());
            Ok(())
        })
        .on_window_event(|w, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                if w.label() == "pet" {
                    pause(w.app_handle());
                }
                let _ = w.hide();
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_state,
            knock,
            set_keyboard,
            save_prefs,
            open_settings,
            hide_pet,
            show_pet,
            close_settings
        ])
        .build(tauri::generate_context!())
        .expect("unable to start desktop app");
    app.run(|app, event| {
        if matches!(
            event,
            tauri::RunEvent::ExitRequested { .. } | tauri::RunEvent::Exit
        ) {
            pause(app);
        }
    });
}
