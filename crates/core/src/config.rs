//! Configuration de HomGuyma : une seule source de vérité (corrige la duplication DEFAULT_CONFIG
//! de l'ancienne version Electron). Valeurs invalides -> défaut, fichier cassé -> conservé en `.bad`.
//! Écriture atomique. Format TOML lisible par un humain.

use serde::{Deserialize, Serialize};
use std::path::Path;

/// Ce que l'utilisateur a choisi, tout au même endroit. Les bornes sont celles de l'ancienne
/// version, appliquées une seule fois ici.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(default)]
pub struct Config {
    pub dark: bool,
    /// Couleur d'accent hexadécimale, ou `None` pour l'accent violet de marque.
    pub accent: Option<String>,
    /// Position de la barre : `true` = en haut, `false` = en bas.
    pub top: bool,
    /// Masquer la vraie taskbar de Windows et prendre sa place.
    pub replace_taskbar: bool,
    /// 0.35–0.92, l'opacité du verre.
    pub glass: f32,
    /// Le minuteur et l'agenda dans le panneau d'accueil.
    pub home_timer: bool,
    pub home_calendar: bool,
    /// Îles affichées dans la barre.
    pub show_status: bool,
    pub show_apps: bool,
    pub show_cpu: bool,
    pub show_ram: bool,
    pub show_disk: bool,
    pub show_net: bool,
    /// Le tray héberge les icônes des autres programmes.
    pub show_tray: bool,
    /// Historique du presse-papiers (Win+V).
    pub clipboard_history: bool,
    /// Démarrer avec la session.
    pub autostart: bool,
    /// Ville de la météo, vide = pas de météo.
    pub city: String,
}

impl Default for Config {
    fn default() -> Self {
        Config {
            dark: true,
            accent: None,
            top: false,
            replace_taskbar: true,
            glass: 0.55,
            home_timer: true,
            home_calendar: true,
            show_status: true,
            show_apps: true,
            show_cpu: true,
            show_ram: true,
            show_disk: false,
            show_net: false,
            show_tray: true,
            clipboard_history: true,
            autostart: true,
            city: String::new(),
        }
    }
}

impl Config {
    /// Chargée du dossier de données, avec bornage des valeurs.
    pub fn load(dir: &Path) -> Config {
        let path = dir.join("config.toml");
        let Some(text) = crate::store::read(&path) else { return Config::default() };
        let mut c: Config = toml::from_str(&text).unwrap_or_else(|_| {
            let _ = std::fs::rename(&path, path.with_extension("bad"));
            Config::default()
        });
        c.clamp();
        c
    }

    pub fn save(&self, dir: &Path) -> std::io::Result<()> {
        let text = toml::to_string_pretty(self).map_err(|e| std::io::Error::other(e.to_string()))?;
        crate::store::write_atomic(&dir.join("config.toml"), text.as_bytes())
    }

    /// Les bornes de l'ancienne version, au même endroit que le reste.
    fn clamp(&mut self) {
        self.glass = self.glass.clamp(0.35, 0.92);
        if let Some(a) = &self.accent {
            if crate::color::Color::parse(a).is_none() {
                self.accent = None;
            }
        }
        self.city.truncate(80);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn dir() -> std::path::PathBuf {
        // Un dossier par test : les tests tournent en parallèle et chacun doit avoir le sien.
        let id = format!("{:?}", std::thread::current().id());
        let d = std::env::temp_dir().join(format!("homguyma-cfg-{}", id.replace("ThreadId(", "").replace(')', "")));
        let _ = std::fs::remove_dir_all(&d);
        std::fs::create_dir_all(&d).unwrap();
        d
    }

    #[test]
    fn round_trip() {
        let d = dir();
        let mut c = Config::default();
        c.city = "Kinshasa".into();
        c.accent = Some("#12ab34".into());
        c.top = true;
        c.save(&d).unwrap();
        assert_eq!(Config::load(&d), c);
    }

    #[test]
    fn bad_values_are_clamped() {
        let d = dir();
        std::fs::write(d.join("config.toml"), "glass = 9.0\naccent = \"nope\"\n").unwrap();
        let c = Config::load(&d);
        assert_eq!(c.glass, 0.92);
        assert_eq!(c.accent, None);
    }

    #[test]
    fn broken_file_is_kept() {
        let d = dir();
        std::fs::write(d.join("config.toml"), "glass = ").unwrap();
        let c = Config::load(&d);
        assert_eq!(c, Config::default());
        assert!(d.join("config.bad").exists());
    }

    #[test]
    fn unknown_fields_are_allowed() {
        let d = dir();
        std::fs::write(d.join("config.toml"), "glass = 0.6\nfuture_field = 3\n").unwrap();
        assert_eq!(Config::load(&d).glass, 0.6);
    }
}
