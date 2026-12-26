use serde::{Deserialize, Serialize};
use std::{
    collections::BTreeMap,
    fs,
    io::Write,
    path::Path,
    time::{Duration, Instant},
};

pub const COMBO_GAP: Duration = Duration::from_millis(900);
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Prefs {
    pub sound: bool,
    pub volume: u8,
    pub always_on_top: bool,
    pub reduced_motion: bool,
}
impl Default for Prefs {
    fn default() -> Self {
        Self {
            sound: true,
            volume: 55,
            always_on_top: true,
            reduced_motion: false,
        }
    }
}
#[derive(Clone, Default, Debug, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Day {
    pub total: u64,
    pub keyboard: u64,
    pub manual: u64,
    pub best_combo: u64,
}
#[derive(Clone, Default, Debug, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Data {
    pub prefs: Prefs,
    pub total: u64,
    pub best_combo: u64,
    pub days: BTreeMap<String, Day>,
}

#[derive(Default)]
pub struct Combo {
    pub count: u64,
    last: Option<Instant>,
}
impl Combo {
    pub fn hit(&mut self, count: u64, now: Instant) -> u64 {
        if self.last.map_or(true, |last| {
            now.saturating_duration_since(last) >= COMBO_GAP
        }) {
            self.count = 0;
        }
        self.count = self.count.saturating_add(count);
        self.last = Some(now);
        self.count
    }
    pub fn reset(&mut self) {
        self.count = 0;
        self.last = None;
    }
    pub fn active(&self, now: Instant) -> bool {
        self.last
            .is_some_and(|last| now.saturating_duration_since(last) < COMBO_GAP)
    }
}
impl Data {
    pub fn hit(&mut self, date: &str, count: u64, keyboard: bool, combo: u64) {
        if count == 0 {
            return;
        }
        self.total = self.total.saturating_add(count);
        self.best_combo = self.best_combo.max(combo);
        let day = self.days.entry(date.to_owned()).or_default();
        day.total = day.total.saturating_add(count);
        if keyboard {
            day.keyboard = day.keyboard.saturating_add(count);
        } else {
            day.manual = day.manual.saturating_add(count);
        }
        day.best_combo = day.best_combo.max(combo);
    }
    pub fn load(path: &Path) -> Result<Self, String> {
        match fs::read(path) {
            Ok(bytes) => {
                serde_json::from_slice(&bytes).map_err(|_| "统计文件无法解析；未覆盖原文件".into())
            }
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(Self::default()),
            Err(e) => Err(e.to_string()),
        }
    }
    pub fn save(&self, path: &Path) -> Result<(), String> {
        let parent = path.parent().ok_or("数据目录不可用")?;
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
        let mut tmp = tempfile::NamedTempFile::new_in(parent).map_err(|e| e.to_string())?;
        serde_json::to_writer(&mut tmp, self).map_err(|e| e.to_string())?;
        tmp.flush()
            .and_then(|_| tmp.as_file().sync_all())
            .map_err(|e| e.to_string())?;
        tmp.persist(path).map_err(|e| e.to_string())?;
        Ok(())
    }
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn combos_reset_after_pause_and_count_batches() {
        let mut c = Combo::default();
        let now = Instant::now();
        assert_eq!(c.hit(1, now), 1);
        assert_eq!(c.hit(2, now + Duration::from_millis(100)), 3);
        assert!(!c.active(now + Duration::from_millis(1000)));
        assert_eq!(c.hit(1, now + Duration::from_millis(1000)), 1);
        c.reset();
        assert_eq!(c.count, 0);
    }
    #[test]
    fn separate_days_and_sources_and_roundtrip() {
        let mut d = Data::default();
        d.hit("2026-01-01", 4, true, 4);
        d.hit("2026-01-01", 1, false, 1);
        d.hit("2026-01-02", 2, true, 2);
        assert_eq!(d.total, 7);
        assert_eq!(d.days["2026-01-01"].keyboard, 4);
        assert_eq!(d.days["2026-01-01"].manual, 1);
        assert_eq!(d.best_combo, 4);
        let dir = tempfile::tempdir().unwrap();
        let p = dir.path().join("stats.json");
        d.save(&p).unwrap();
        d.hit("2026-01-02", 1, false, 1);
        d.save(&p).unwrap();
        assert_eq!(Data::load(&p).unwrap().total, 8);
    }
    #[test]
    fn malformed_data_is_not_replaced() {
        let dir = tempfile::tempdir().unwrap();
        let p = dir.path().join("bad.json");
        fs::write(&p, b"invalid").unwrap();
        assert!(Data::load(&p).is_err());
        assert_eq!(fs::read(&p).unwrap(), b"invalid");
    }
}
