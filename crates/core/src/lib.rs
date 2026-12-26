//! HomGuyma — workspace Rust.
//!
//! `homguyma-core` : tout ce qui se décide sans demander quoi que ce soit à Windows.
//! Config TOML, couleurs, géométrie, fichiers atomiques. Testé hors de Windows.

pub mod color;
pub mod config;
pub mod geom;
pub mod store;

/// La seule place où vit le nom du produit.
pub const APP: &str = "HomGuyma";

/// La version, la seule autre constante partagée.
pub const VERSION: &str = env!("CARGO_PKG_VERSION");
