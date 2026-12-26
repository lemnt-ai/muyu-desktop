// The native monitor receives only a count of key-down notifications.
// No key code, character, modifier, window title, clipboard, or input text is read.
use std::{
    sync::{
        atomic::{AtomicBool, AtomicU32, Ordering},
        mpsc, Arc,
    },
    thread::{self, JoinHandle},
    time::Duration,
};
static PENDING: AtomicU32 = AtomicU32::new(0);
#[cfg(target_os = "macos")]
static TAP_DISABLED: AtomicBool = AtomicBool::new(false);
fn hit() {
    let _ = PENDING.fetch_update(Ordering::Relaxed, Ordering::Relaxed, |n| {
        Some(n.saturating_add(1))
    });
}

pub struct Monitor {
    stop: Arc<AtomicBool>,
    thread: Option<JoinHandle<()>>,
}
impl Monitor {
    pub fn start() -> Result<Self, String> {
        platform::permission()?;
        PENDING.store(0, Ordering::Relaxed);
        let stop = Arc::new(AtomicBool::new(false));
        let worker_stop = stop.clone();
        let (tx, rx) = mpsc::sync_channel(1);
        let thread = thread::spawn(move || platform::run(worker_stop, tx));
        let mut monitor = Self {
            stop,
            thread: Some(thread),
        };
        match rx.recv_timeout(Duration::from_secs(4)) {
            Ok(Ok(())) => Ok(monitor),
            Ok(Err(err)) => {
                monitor.stop();
                Err(err)
            }
            Err(_) => {
                monitor.stop();
                Err("全局键盘模式启动超时".into())
            }
        }
    }
    pub fn drain(&self) -> u32 {
        PENDING.swap(0, Ordering::Relaxed)
    }
    pub fn finished(&self) -> bool {
        self.thread.as_ref().is_some_and(|t| t.is_finished())
    }
    pub fn stop(&mut self) {
        self.stop.store(true, Ordering::Release);
        if let Some(thread) = self.thread.take() {
            let _ = thread.join();
        }
    }
}
impl Drop for Monitor {
    fn drop(&mut self) {
        self.stop();
    }
}

#[cfg(target_os = "windows")]
mod platform {
    use super::*;
    use std::{mem::zeroed, ptr::null_mut};
    use windows_sys::Win32::{
        Foundation::{LPARAM, LRESULT, WPARAM},
        System::LibraryLoader::GetModuleHandleW,
        UI::WindowsAndMessaging::*,
    };
    pub fn permission() -> Result<(), String> {
        Ok(())
    }
    unsafe extern "system" fn on_key(code: i32, kind: WPARAM, opaque: LPARAM) -> LRESULT {
        // Only the notification kind is observed. The event pointer remains opaque.
        if code >= 0 && (kind == WM_KEYDOWN as usize || kind == WM_SYSKEYDOWN as usize) {
            hit();
        }
        unsafe { CallNextHookEx(null_mut(), code, kind, opaque) }
    }
    pub fn run(stop: Arc<AtomicBool>, ready: mpsc::SyncSender<Result<(), String>>) {
        unsafe {
            let module = GetModuleHandleW(std::ptr::null());
            let hook = SetWindowsHookExW(WH_KEYBOARD_LL, Some(on_key), module, 0);
            if hook.is_null() {
                let _ = ready.send(Err("无法启动键盘模式".into()));
                return;
            }
            let _ = ready.send(Ok(()));
            let mut msg: MSG = zeroed();
            while !stop.load(Ordering::Acquire) {
                while PeekMessageW(&mut msg, null_mut(), 0, 0, PM_REMOVE) != 0 {
                    let _ = TranslateMessage(&msg);
                    DispatchMessageW(&msg);
                    if stop.load(Ordering::Acquire) {
                        break;
                    }
                }
                thread::sleep(Duration::from_millis(8));
            }
            UnhookWindowsHookEx(hook);
        }
    }
}

#[cfg(target_os = "macos")]
mod platform {
    use super::*;
    use std::{
        ffi::c_void,
        ptr::{null, null_mut},
    };
    type Obj = *const c_void;
    type Callback = unsafe extern "C" fn(*mut c_void, u32, *mut c_void, *mut c_void) -> *mut c_void;
    #[link(name = "ApplicationServices", kind = "framework")]
    extern "C" {
        fn CGPreflightListenEventAccess() -> bool;
        fn CGRequestListenEventAccess() -> bool;
        fn CGEventTapCreate(
            location: u32,
            placement: u32,
            options: u32,
            mask: u64,
            callback: Callback,
            user: *mut c_void,
        ) -> Obj;
        fn CGEventTapEnable(tap: Obj, enabled: bool);
    }
    #[link(name = "CoreFoundation", kind = "framework")]
    extern "C" {
        static kCFRunLoopDefaultMode: Obj;
        fn CFMachPortCreateRunLoopSource(allocator: Obj, port: Obj, order: isize) -> Obj;
        fn CFRunLoopGetCurrent() -> Obj;
        fn CFRunLoopAddSource(runloop: Obj, source: Obj, mode: Obj);
        fn CFRunLoopRemoveSource(runloop: Obj, source: Obj, mode: Obj);
        fn CFRunLoopRunInMode(mode: Obj, seconds: f64, return_after_source: bool) -> i32;
        fn CFRelease(object: Obj);
    }
    pub fn permission() -> Result<(), String> {
        // Explicit user request only; never request permissions at startup.
        unsafe {
            if CGPreflightListenEventAccess() || CGRequestListenEventAccess() {
                Ok(())
            } else {
                Err("请在系统设置 → 隐私与安全性 → 输入监控允许一念木鱼，再开启键盘模式（可能需重新启动应用）".into())
            }
        }
    }
    unsafe extern "C" fn on_key(
        _: *mut c_void,
        kind: u32,
        event: *mut c_void,
        _: *mut c_void,
    ) -> *mut c_void {
        if kind == 10 {
            hit();
        } else if kind == 0xffff_fffe || kind == 0xffff_ffff {
            TAP_DISABLED.store(true, Ordering::Release);
        } // kCGEventKeyDown; never inspect the event data
        event
    }
    pub fn run(stop: Arc<AtomicBool>, ready: mpsc::SyncSender<Result<(), String>>) {
        unsafe {
            // Session tap, head insert, listen-only, key-down notifications exclusively.
            TAP_DISABLED.store(false, Ordering::Release);
            let tap = CGEventTapCreate(1, 0, 1, 1u64 << 10, on_key, null_mut());
            if tap.is_null() {
                let _ = ready.send(Err("键盘模式不可用，请检查输入监控权限".into()));
                return;
            }
            let source = CFMachPortCreateRunLoopSource(null(), tap, 0);
            if source.is_null() {
                CFRelease(tap);
                let _ = ready.send(Err("无法启动键盘模式".into()));
                return;
            }
            let loop_ref = CFRunLoopGetCurrent();
            CFRunLoopAddSource(loop_ref, source, kCFRunLoopDefaultMode);
            CGEventTapEnable(tap, true);
            let _ = ready.send(Ok(()));
            while !stop.load(Ordering::Acquire) && !TAP_DISABLED.load(Ordering::Acquire) {
                CFRunLoopRunInMode(kCFRunLoopDefaultMode, 0.04, true);
            }
            CGEventTapEnable(tap, false);
            CFRunLoopRemoveSource(loop_ref, source, kCFRunLoopDefaultMode);
            CFRelease(source);
            CFRelease(tap);
        }
    }
}
#[cfg(not(any(target_os = "windows", target_os = "macos")))]
mod platform {
    use super::*;
    pub fn permission() -> Result<(), String> {
        Err("本版本的全局键盘模式仅支持 Windows 和 macOS".into())
    }
    pub fn run(_: Arc<AtomicBool>, ready: mpsc::SyncSender<Result<(), String>>) {
        let _ = ready.send(permission());
    }
}
