//! La barre : la rangée d'îlots de verre — Démarrer, applications, statut, CPU, RAM, tray.
//! Portée de smooth-shell/views/bar.rs (GPL-3.0), adaptée à HomGuyma.

use crate::state::{Island, State};
use crate::ui::{Action, Ui};
use homguyma_compose::{Align, Bitmap, Painter, TextStyle};
use homguyma_core::color::{rgb, Color, Palette};
use homguyma_core::geom::{rect, Rect};

/// La hauteur de la barre.
pub const H: f32 = 60.0;
/// L'écart entre îlots.
const GAP: f32 = 10.0;

/// Quels îlots montrer selon la configuration.
pub fn islands(s: &State) -> Vec<Island> {
    let mut v = vec![Island::Start];
    if s.config.show_apps {
        v.push(Island::Apps);
    }
    if s.config.show_status {
        v.push(Island::Status);
    }
    if s.config.show_cpu {
        v.push(Island::Cpu);
    }
    if s.config.show_ram {
        v.push(Island::Ram);
    }
    if s.config.show_tray {
        v.push(Island::Tray);
    }
    v
}

/// Peindre la barre et enregistrer ses zones. Chaque îlot écrit dans le carnet de `ui`.
pub fn paint(p: &mut Painter, s: &State, ui: &Ui, area: Rect) {
    let pal = ui.pal;
    let a = rect(area.x + 12.0, area.y + 6.0, area.w - 24.0, H - 12.0);
    // Le bandeau de verre global.
    p.fill(a, 16.0, pal.glass().alpha(0.66));
    p.stroke(a, 16.0, 1.0, pal.rim());

    // Les îlots, chacun son verre, tous dans le carnet de zones.
    let list = islands(s);
    let n = list.len() as f32;
    let each = (a.w - GAP * (n - 1.0)).max(1.0) / n;
    let mut x = a.x + 8.0;
    for island in list {
        let ia = rect(x, a.y + 8.0, each, a.h - 16.0);
        paint_island(p, s, ui, island, ia);
        x += each + GAP;
    }
}

fn paint_island(p: &mut Painter, s: &State, ui: &Ui, island: Island, a: Rect) {
    let pal = ui.pal;
    match island {
        Island::Start => {
            ui.island(p, a, Action::Start, |p| {
                ui.start_glyph(p, a.inset(10.0, 10.0), false);
            });
        }
        Island::Apps => {
            // Jusqu'à 8 applications épinglées ou récemment lancées.
            let apps = s.recent_apps(8);
            let mut x = a.x + 4.0;
            for app in apps {
                let ia = rect(x, a.y + 6.0, a.h - 12.0, a.h - 12.0);
                let id = app.app.id.clone();
                ui.island(p, ia, Action::Launch(id), |p| {
                    if let Some(icon) = app.icon.as_ref() {
                        p.image_fit(&Bitmap::new(icon.w, icon.h, icon.bgra.clone()), ia.inset(4.0, 4.0), 1.0);
                    } else {
                        p.fill(ia.inset(4.0, 4.0), 6.0, pal.track());
                    }
                });
                x += ia.w + 4.0;
            }
        }
        Island::Status => {
            // L'heure et la date réelles, la batterie réelle, l'état réseau réel.
            let (h, m) = (s.clock.h, s.clock.m);
            let time = format!("{h:02}:{m:02}");
            p.text(&time, a.inset(6.0, 0.0), TextStyle { size: 13.0, weight: 600, align: Align::Center, color: pal.text(), wrap: false });
            if let Some(b) = s.battery {
                let (col, label) = if b.plugged && !b.charging { (rgb(0x4ec04e), format!("{} % branchée", b.percent)) } else if b.charging { (rgb(0x4ec04e), format!("{} % en charge", b.percent)) } else { (pal.dim(), format!("{} % batterie", b.percent)) };
                p.icon('\u{ebaa}', rect(a.x + 6.0, a.y + 6.0, 14.0, 14.0), 12.0, col);
                p.text(&label, rect(a.x + 22.0, a.y + 6.0, a.w - 26.0, 16.0), TextStyle { size: 11.0, weight: 400, align: Align::Left, color: pal.dim(), wrap: false });
            }
            let net = if s.net.online {
                if s.net.wireless { format!("Wi-Fi {}", s.net.name) } else { s.net.name.clone() }
            } else {
                "hors ligne".into()
            };
            p.text(&net, rect(a.x + 6.0, a.bottom() - 18.0, a.w - 12.0, 16.0), TextStyle { size: 10.0, weight: 400, align: Align::Center, color: if s.net.online { pal.dim() } else { rgb(0xe64c4c) }, wrap: false });
        }
        Island::Cpu => {
            // Le pourcentage réel et la courbe des deux dernières minutes.
            if let Some(stats) = s.stats.as_ref() {
                let pct = (stats.cpu * 100.0).round() as u32;
                let label = format!("CPU {pct:2} %");
                p.text(&label, rect(a.x + 4.0, a.y + 2.0, a.w - 8.0, 14.0), TextStyle { size: 11.0, weight: 500, align: Align::Center, color: pal.text(), wrap: false });
                let values: Vec<f32> = s.history.iter().copied().collect();
                p.chart(a.inset(6.0, 18.0), &values, 1.5, pal.accent, true);
            } else {
                p.text("CPU", a, TextStyle { size: 11.0, weight: 400, align: Align::Center, color: pal.dim(), wrap: false });
            }
        }
        Island::Ram => {
            if let Some(stats) = s.stats.as_ref() {
                let used = stats.mem_used as f64 / 1e9;
                let total = stats.mem_total as f64 / 1e9;
                let pct = (used / total * 100.0) as u32;
                let label = format!("{pct:2} % / {total:.0} Go");
                p.text(&label, a.inset(4.0, 6.0), TextStyle { size: 11.0, weight: 500, align: Align::Center, color: pal.text(), wrap: false });
                let bar = a.inset(8.0, a.bottom() - a.h * 0.4);
                p.fill(bar, 4.0, pal.track());
                p.fill(rect(bar.x, bar.y, bar.w * (used / total) as f32, bar.h), 4.0, pal.accent);
            }
        }
        Island::Tray => {
            // Les icônes réelles des autres programmes.
            let icons: Vec<usize> = s.tray.iter().enumerate().filter(|(_, i)| i.available()).map(|(n, _)| n).collect();
            let mut x = a.x + 4.0;
            for n in icons {
                let ia = rect(x, a.y + 8.0, 20.0, 20.0);
                let icon = &s.tray[n];
                ui.spot(p, ia, Action::Tray(n), None);
                if let Some(image) = icon.image.as_ref() {
                    p.image_fit(&Bitmap::new(image.w, image.h, image.bgra.clone()), ia, 1.0);
                }
                x += 24.0;
            }
        }
    }
}

/// Ce que la barre prend comme hauteur sur l'écran.
pub fn height() -> f32 {
    H
}

/// La couleur du point d'état d'une application.
pub fn running_dot(running: bool, accent: Color) -> Color {
    if running { accent } else { Color::WHITE.alpha(0.0) }
}