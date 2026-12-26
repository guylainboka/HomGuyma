//! Le menu Démarrer : la recherche, les applications épinglées et récentes, toutes les
//! applications. Porté de smooth-shell/views/start.rs (GPL-3.0), adapté.

use crate::state::State;
use crate::ui::{Action, Ui};
use homguyma_compose::{Align, Bitmap, Painter, TextStyle};
use homguyma_core::geom::{rect, Rect};

/// La taille du panneau.
pub const W: f32 = 640.0;
pub const H: f32 = 560.0;

/// Peindre le menu Démarrer en (x, y) — le coin haut-gauche.
pub fn paint(p: &mut Painter, s: &State, ui: &Ui, at: Rect) {
    let pal = ui.pal;
    let a = rect(at.x, at.y, W, H);
    crate::ui::shadow(p, a);
    p.fill(a, 18.0, pal.glass().alpha(0.88));
    p.stroke(a, 18.0, 1.0, pal.rim());

    // La recherche.
    let search = rect(a.x + 16.0, a.y + 16.0, a.w - 32.0, 40.0);
    p.fill(search, 20.0, pal.track().alpha(0.6));
    let (glyph, _) = ('\u{e721}', 14.0);
    p.icon(glyph, rect(search.x + 12.0, search.cy() - 7.0, 14.0, 14.0), 14.0, pal.dim());
    let (text, caret) = if s.caret && s.query.is_empty() { ("|".to_string(), true) } else { (s.query.clone(), false) };
    let shown = if s.query.is_empty() && !caret { "Rechercher des applications".to_string() } else { text };
    p.text(&shown, search.offset(34.0, 0.0).inset(0.0, 0.0), TextStyle { size: 14.0, weight: 400, align: Align::Left, color: if s.query.is_empty() { pal.dim() } else { pal.text() }, wrap: false });
    if caret && s.query.is_empty() {
        // Le point d'insertion sur la ligne du texte d'aide.
        p.fill(rect(search.x + 36.0, search.y + 10.0, 2.0, 20.0), 1.0, pal.text());
    }

    if s.query.trim().is_empty() {
        // Épinglées : les applications réellement lancées récemment, sinon les 12 premières.
        let pinned: Vec<_> = if s.recent.is_empty() { s.apps.iter().take(12).collect() } else { s.recent_apps(12).into_iter().map(|a| a as &crate::state::AppIcon).collect() };
        grid(p, s, ui, rect(a.x + 16.0, a.y + 76.0, a.w - 32.0, 320.0), &pinned, "Épinglées");
    } else {
        let results = s.results(18);
        let rows: Vec<&crate::state::AppIcon> = results.iter().map(|r| *r).collect();
        grid(p, s, ui, rect(a.x + 16.0, a.y + 76.0, a.w - 32.0, 400.0), &rows, "Résultats");
    }

    // Le pied : l'horloge réelle et la sortie honnête.
    let foot = rect(a.x, a.bottom() - 56.0, a.w, 56.0);
    p.fill(foot.offset(0.0, 18.0), 18.0, pal.track().alpha(0.5));
    let (h, m, date) = (s.clock.h, s.clock.m, s.clock.date.clone());
    let time = format!("{h:02}:{m:02}");
    p.text(&time, foot.inset(18.0, 8.0), TextStyle { size: 20.0, weight: 600, align: Align::Left, color: pal.text(), wrap: false });
    p.text(&date, rect(foot.x + 18.0, foot.y + 30.0, foot.w - 36.0, 18.0), TextStyle { size: 11.0, weight: 400, align: Align::Left, color: pal.dim(), wrap: false });
}

/// Une grille d'applications : icône, nom, action de lancement.
fn grid(p: &mut Painter, s: &State, ui: &Ui, a: Rect, items: &[&crate::state::AppIcon], title: &str) {
    let pal = ui.pal;
    p.text(title, rect(a.x + 4.0, a.y, a.w, 20.0), TextStyle { size: 12.0, weight: 600, align: Align::Left, color: pal.dim(), wrap: false });
    let cols = 6;
    let cw = (a.w - 12.0 * (cols - 1) as f32) / cols as f32;
    let ch = 86.0;
    for (n, app) in items.iter().enumerate() {
        let (col, row) = (n % cols, n / cols);
        let x = a.x + col as f32 * (cw + 12.0);
        let y = a.y + 26.0 + row as f32 * (ch + 12.0);
        if y + ch > a.bottom() {
            break;
        }
        let cell = rect(x, y, cw, ch);
        let id = app.app.id.clone();
        ui.island(p, cell, Action::Launch(id), |p| {
            if let Some(icon) = app.icon.as_ref() {
                p.image_fit(&Bitmap::new(icon.w, icon.h, icon.bgra.clone()), rect(cell.x, cell.y + 8.0, cell.w, 44.0), 1.0);
            } else {
                p.fill(rect(cell.x + cw / 2.0 - 20.0, cell.y + 8.0, 40.0, 40.0), 8.0, pal.track());
            }
            let name = app.app.name.as_str();
            let (short, _) = (name.chars().take(14).collect::<String>(), 14);
            p.text(&short, rect(cell.x - 4.0, cell.y + 56.0, cell.w + 8.0, 16.0), TextStyle { size: 10.5, weight: 500, align: Align::Center, color: pal.text(), wrap: false });
        });
    }
    let _ = s;
}
