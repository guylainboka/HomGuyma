//! Le dessin de l'interface : une passe unique qui peint ET enregistre les zones cliquables.
//! Le hit-testing suit l'image, donc aucun arbre de widgets ne peut diverger de ce qui est montré.

use homguyma_compose::Painter;
use homguyma_core::color::{Color, Palette};
use homguyma_core::geom::{rect, Rect};
use std::cell::RefCell;

/// Une zone cliquable enregistrée en même temps qu'elle est peinte.
#[derive(Clone, Debug)]
pub struct Spot {
    pub area: Rect,
    pub action: Action,
}

/// Ce qu'un clic quelque part fait. Le vocabulaire complet du hit-testing : tous les cas
/// sont traités dans `App::click`.
#[derive(Clone, Debug, PartialEq)]
#[allow(dead_code)]
pub enum Action {
    /// Lancer une application (identifiant du shell).
    Launch(String),
    /// Ouvrir ou fermer le menu Démarrer.
    Start,
    /// Fermer le panneau ouvert.
    ClosePanel,
    /// Activer la fenêtre d'une application.
    Window(isize),
    /// Un réglage rapide qui agit vraiment sur le système.
    Toggle(Toggle),
    /// L'anneau de volume : un clic règle au pourcentage du clic.
    Volume(f32),
    /// Cliquer une icône du tray comme si on l'avait fait sur la vraie.
    Tray(usize),
    /// Quitter proprement.
    Quit,
}

#[derive(Clone, Copy, Debug, PartialEq)]
#[allow(dead_code)]
pub enum Toggle {
    /// Couper ou rendre le son (IAudioEndpointVolume, réel).
    Sound,
    /// Le thème clair/sombre de la coque, écrit dans la config.
    Dark,
    /// Le cycle des modes d'alimentation de Windows (PowerSetActiveOverlayScheme, réel).
    Power,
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

/// Le dessin de la barre : une rangée d'îlots de verre.
pub struct Ui<'a> {
    pub pal: &'a Palette,
    pub out: RefCell<Out>,
}

impl<'a> Ui<'a> {
    /// Un îlot de verre avec un contenu dessiné à l'intérieur : peint et cliquable.
    pub fn island(&self, p: &mut Painter, a: Rect, action: Action, draw: impl FnOnce(&mut Painter)) {
        self.spot(p, a, action);
        p.fill(a, 10.0, self.pal.glass().alpha(0.92));
        p.stroke(a, 10.0, 1.0, self.pal.rim());
        draw(p);
    }

    /// Enregistrer une zone cliquable.
    pub fn spot(&self, _p: &mut Painter, a: Rect, action: Action) {
        self.out.borrow_mut().spot(a, action);
    }

    /// L'icône Windows de démarrer.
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

/// L'ombre douce d'un panneau : une chute noire peinte derrière.
pub fn shadow(p: &mut Painter, a: Rect) {
    p.fill(a.offset(-4.0, -2.0).inset(-6.0, -6.0), 18.0, Color::BLACK.alpha(0.35));
}
