//! Le dessin de l'interface : une passe unique qui peint ET enregistre les zones cliquables.
//! Le hit-testing suit l'image, donc aucun arbre de widgets ne peut diverger de ce qui est montré.

use homguyma_compose::{Align, Layer, Painter, TextStyle};
use homguyma_core::color::{rgb, Color, Palette};
use homguyma_core::geom::{rect, Rect};
use std::cell::RefCell;
use std::rc::Rc;

/// Une zone cliquable enregistrée en même temps qu'elle est peinte.
#[derive(Clone, Debug)]
pub struct Spot {
    pub area: Rect,
    pub action: Action,
}

/// Ce qu'un clic quelque part fait.
#[derive(Clone, Debug, PartialEq)]
pub enum Action {
    /// Lancer une application (identifiant du shell).
    Launch(String),
    Start,
    ClosePanel,
    /// Ouvrir le menu de la fenêtre d'une application.
    Window(isize),
    /// Activer/désactiver un réglage rapide.
    Toggle(Toggle),
    /// L'anneau de volume : un clic règle au pourcentage du clic.
    Volume(f32),
    /// Épingler/dépingler une icône du tray.
    Pin(usize),
    /// Cliquer une icône du tray comme si on l'avait fait sur la vraie.
    Tray(usize),
    /// Chaque touche tapée dans la recherche.
    Search,
    /// Vider la recherche et fermer.
    Escape,
    Quit,
    Nothing,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Toggle {
    Wifi,
    Bluetooth,
    Sound,
    Power,
    Dark,
    Night,
    Focus,
}

/// Un carnet de zones cliquables et de boîtes pour la région Windows.
pub struct Out {
    pub spots: Vec<Spot>,
    /// Les boîtes (gauche, haut, droit, bas, rayon) qui reçoivent les clics, pour la région Windows.
    pub hits: Vec<(i32, i32, i32, i32, i32)>,
}

impl Out {
    pub fn new() -> Out {
        Out { spots: vec![], hits: vec![] }
    }
    fn spot(&mut self, area: Rect, action: Action) {
        self.hits.push((area.x as i32, area.y as i32, area.right().ceil() as i32, area.bottom().ceil() as i32, 8));
        self.spots.push(Spot { area, action });
    }
}

/// La mesure d'un texte, sans Windows : approximée mais stable, pour décider des coupures.
pub fn text_w(s: &str, size: f32) -> f32 {
    // Largeur moyenne d'un glyphe de Segoe UI Variable, à 0.52 em environ.
    let units: f32 = s.chars().map(|c| if c.is_ascii() { 0.52 } else { 1.0 }).sum();
    units * size
}

/// Le dessin de la barre : une rangée d'îlots de verre.
pub struct Ui<'a> {
    pub pal: &'a Palette,
    pub out: RefCell<Out>,
}

impl<'a> Ui<'a> {
    /// Un îlot de verre avec un contenu dessiné à l'intérieur : peint et cliquable.
    pub fn island(&self, p: &mut Painter, a: Rect, action: Action, draw: impl FnOnce(&mut Painter)) {
        self.spot(p, a, action, None);
        p.fill(a, 10.0, self.pal.glass().alpha(0.92));
        p.stroke(a, 10.0, 1.0, self.pal.rim());
        draw(p);
    }

    /// Enregistrer une zone cliquable avec, en option, un remplissage de survol.
    pub fn spot(&self, p: &mut Painter, a: Rect, action: Action, hover: Option<Color>) {
        let mut out = self.out.borrow_mut();
        out.spot(a, action);
        drop(out);
        if let Some(c) = hover {
            p.fill(a, 10.0, c);
        }
    }

    /// Une tuile de réglage rapide avec glyphe et état.
    pub fn tile(&self, p: &mut Painter, a: Rect, action: Action, glyph: char, on: bool, label: &str) {
        let accent = self.pal.accent;
        self.island(p, a, action, |p| {
            let back = if on { accent.alpha(0.9) } else { self.pal.track() };
            p.fill(a.inset(6.0, 6.0), 8.0, back);
            p.icon(glyph, a.inset(6.0, 6.0).offset(0.0, -6.0), 16.0, if on { Color::WHITE } else { self.pal.dim() });
            p.text(label, rect(a.x + 6.0, a.bottom() - 22.0, a.w - 12.0, 20.0), TextStyle { size: 11.0, weight: 500, align: Align::Center, color: if on { Color::WHITE } else { self.pal.dim() }, wrap: false });
        });
    }

    /// L'icône Windows de démarrage.
    pub fn start_glyph(&self, p: &mut Painter, a: Rect, on: bool) {
        let c = if on { self.pal.accent } else { self.pal.text() };
        let (w, g) = (a.w / 5.0, a.w / 5.0);
        for i in 0..2u32 {
            for j in 0..2u32 {
                let x = a.x + i as f32 * (w + g);
                let y = a.y + j as f32 * (w + g);
                p.fill(rect(x, y, w, w), 2.0, c);
            }
        }
    }
}

/// L'ombre douce d'un panneau : une texture de chute noire peinte derrière.
pub fn shadow(p: &mut Painter, a: Rect) {
    p.fill(a.offset(-4.0, -2.0).inset(-6.0, -6.0), 18.0, Color::BLACK.alpha(0.35));
}

/// L'anneau de progression (volume, batterie).
pub fn ring(p: &mut Painter, x: f32, y: f32, radius: f32, value: f32, col: Color, track: Color) {
    p.ring(x, y, radius, 3.0, value, col, track);
}

/// Un fond bitmap si disponible.
pub fn backdrop(p: &mut Painter, layer: &Rc<Layer>, _gfx: &Rc<homguyma_compose::Gfx>, area: Rect) {
    // La couche est déjà peinte ; ceci réserve la signature future pour le flou réel.
    let _ = (p, layer, area);
}

/// De la couleur d'accent HomGuyma pour les points d'état.
pub fn dot(on: bool, accent: Color) -> Color {
    if on { accent } else { rgb(0x767686).alpha(0.5) }
}
