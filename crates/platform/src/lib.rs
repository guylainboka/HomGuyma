//! Tout ce que la coque demande à Windows, un module par fonction. Porté de smooth-platform.
//!
//! Les appels lents ou bloquants tournent sur des threads de travail et rapportent par un
//! `Post` (fermeture). Rien ici ne connaît l'interface.

pub mod apps;
pub mod audio;
pub mod clipboard;
pub mod image;
pub mod net;
pub mod power;
pub mod stats;
pub mod taskbar;
pub mod tray;
pub mod util;
pub mod wins;

use std::sync::Arc;

/// Comment un thread de travail rapporte.
pub type Post<T> = Arc<dyn Fn(T) + Send + Sync>;

pub use windows::core::{Error, Result};

/// Le nom de fichier sans extension, en minuscules.
pub fn file_stem(path: &str) -> std::borrow::Cow<'_, str> {
    std::path::Path::new(path).file_stem().map(|s| s.to_string_lossy().to_lowercase()).unwrap_or_default().into()
}
