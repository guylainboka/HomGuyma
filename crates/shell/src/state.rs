//! L'état de la coque : tout ce qui est affichable, mis à jour par les services et les événements.
//! Aucune valeur n'est inventée : ce qui n'est pas encore connu est `None` ou vide.

use homguyma_core::color::Palette;
use homguyma_core::config::Config;
use homguyma_platform::apps::App;
use homguyma_platform::audio::Audio;
use homguyma_platform::net::Net;
use homguyma_platform::power::{battery, Battery};
use homguyma_platform::stats::Stats;
use homguyma_platform::tray::Icon;
use homguyma_platform::wins::Win;
use std::collections::VecDeque;

/// Ce qui est ouvert : le menu Démarrer, les réglages rapides, ou rien.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Shown {
    Nothing,
    Start,
    Quick,
}

/// Les îles de la barre, de gauche à droite.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Island {
    Start,
    Apps,
    Status,
    Cpu,
    Ram,
    Tray,
}

/// Une icône d'application, avec ses pixels chargés en tâche de fond.
#[derive(Clone, Debug, PartialEq)]
pub struct AppIcon {
    pub app: App,
    /// Les pixels de l'icône, dès que le thread de chargement les a eus.
    pub icon: Option<std::sync::Arc<homguyma_platform::image::Pixels>>,
}

#[derive(Clone, Debug, PartialEq, Default)]
pub struct Clock {
    pub h: u32,
    pub m: u32,
    pub s: u32,
    pub date: String,
}

pub fn clock() -> Clock {
    let (h, m, s) = now_hms();
    Clock { h, m, s, date: date_today() }
}

fn now_hms() -> (u32, u32, u32) {
    let secs = homguyma_platform::util::local_now().rem_euclid(86_400);
    ((secs / 3600) as u32, ((secs % 3600) / 60) as u32, (secs % 60) as u32)
}

fn date_today() -> String {
    // La date locale au format long français, sans dépendance : jour mois année.
    let days = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
    let months = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
    let t = homguyma_platform::util::local_now();
    let day_of_year = (t / 86_400) as i64;
    // Époque jeudi 1er janvier 1970 (jour 3 de la semaine qui commence lundi).
    let weekday = ((day_of_year + 3).rem_euclid(7)) as usize;
    let (y, m, d) = civil_from_days(day_of_year);
    format!("{} {} {} {}", days[weekday], d, months[(m - 1) as usize], y)
}

/// Le jour civil (année, mois 1-12, jour) depuis un nombre de jours depuis l'époque 1970.
fn civil_from_days(z: i64) -> (i64, u32, u32) {
    let z = z + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe as i64 + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = (doy - (153 * mp + 2) / 5 + 1) as u32;
    let m = if mp < 10 { mp + 3 } else { mp - 9 } as u32;
    (if m <= 2 { y + 1 } else { y }, m, d)
}

/// Tout ce que la coque sait, en un endroit. Les champs `None` signifient « pas encore demandé ».
pub struct State {
    pub config: Config,
    pub shown: Shown,
    /// La recherche tapée dans le menu Démarrer.
    pub query: String,
    /// Le curseur clignotant de la recherche.
    pub caret: bool,
    pub apps: Vec<AppIcon>,
    /// Fenêtres ouvertes, avant-plan en premier.
    pub windows: Vec<Win>,
    pub stats: Option<Stats>,
    /// Historique CPU 0–1, deux minutes.
    pub history: VecDeque<f32>,
    pub battery: Option<Battery>,
    pub audio: Audio,
    pub net: Net,
    pub tray: Vec<Icon>,
    pub clock: Clock,
    /// Les applications réellement lancées récemment, la plus récente d'abord.
    pub recent: Vec<String>,
    /// Ce que l'utilisateur a copié, la plus récente d'abord.
    pub clips: Vec<homguyma_platform::clipboard::Clip>,
    /// Le minuteur en secondes, ou rien.
    pub timer: Option<u32>,
}

impl State {
    pub fn new(config: Config) -> State {
        State {
            config,
            shown: Shown::Nothing,
            query: String::new(),
            caret: true,
            apps: vec![],
            windows: vec![],
            stats: None,
            history: VecDeque::new(),
            battery: battery(),
            audio: Audio::default(),
            net: Net::default(),
            tray: vec![],
            clock: clock(),
            recent: vec![],
            clips: vec![],
            timer: None,
        }
    }

    /// La palette dérivée de la config.
    pub fn palette(&self) -> Palette {
        Palette::new(self.config.accent.as_deref(), self.config.dark)
    }

    /// Les applications filtrées par la recherche, bornées.
    pub fn results(&self, max: usize) -> Vec<&AppIcon> {
        let q = self.query.trim().to_lowercase();
        let mut v: Vec<&AppIcon> = if q.is_empty() {
            self.apps.iter().collect()
        } else {
            self.apps.iter().filter(|a| a.app.name.to_lowercase().contains(&q) || a.app.id.to_lowercase().contains(&q)).collect()
        };
        v.truncate(max);
        v
    }

    /// Les applications réellement lancées par HomGuyma, dans l'ordre du plus récent.
    pub fn recent_apps(&self, max: usize) -> Vec<&AppIcon> {
        self.recent
            .iter()
            .filter_map(|id| self.apps.iter().find(|a| &a.app.id == id))
            .take(max)
            .collect()
    }

    /// Pousser une application récente au sommet, borné.
    pub fn pushed_recent(&mut self, id: String) {
        self.recent.retain(|r| r != &id);
        self.recent.insert(0, id);
        self.recent.truncate(8);
        homguyma_core::store::write_atomic(
            &homguyma_platform::util::data_dir().join("recent.json"),
            serde_json::to_string(&self.recent).unwrap_or_default().as_bytes(),
        )
        .ok();
    }

    /// Charger les récents du disque.
    pub fn load_recent(&mut self) {
        let path = homguyma_platform::util::data_dir().join("recent.json");
        self.recent = homguyma_core::store::load(&path);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn civil_dates() {
        assert_eq!(civil_from_days(0), (1970, 1, 1));
        assert_eq!(civil_from_days(59), (1970, 3, 1));
        assert_eq!(civil_from_days(365), (1971, 1, 1));
        assert_eq!(civil_from_days(20_425), (2025, 12, 26));
    }

    #[test]
    fn clock_is_local() {
        let c = clock();
        assert!(c.h < 24 && c.m < 60 && c.s < 60);
        assert!(c.date.contains("20"));
    }
}
