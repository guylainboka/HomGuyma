//! HomGuyma-compose : verre, texte et images sur le compositor Windows.

pub mod gfx;
pub mod painter;

pub use gfx::{Gfx, Layer};
pub use painter::{Align, Bitmap, Painter, TextStyle};
