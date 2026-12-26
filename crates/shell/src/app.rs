//! Le cœur : la boucle, les fenêtres par écran, les services en threads, la peinture.
//! Porté de smooth-shell/app.rs (GPL-3.0), adapté à HomGuyma : barre + Démarrer + réglages rapides.

use crate::bar;
use crate::state::{Shown, State};
use crate::ui::{Action, Ui};
use crate::win::{self, Ev};
use homguyma_compose::Gfx;
use homguyma_core::config::Config;
use homguyma_platform::{apps, audio, clipboard, net, power, stats, taskbar, tray, util, wins};
use homguyma_platform::Post;
use std::cell::RefCell;
use std::rc::Rc;
use std::time::{Duration, Instant};
use windows::core::Result;
use windows::Win32::UI::WindowsAndMessaging::*;
use windows::core::Interface;

/// La coque d'un écran : une paire de fenêtres et sa couche de peinture.
struct Screen {
    show: isize,
    input: isize,
    /// La couche où la barre et les panneaux sont peints.
    layer: homguyma_compose::Layer,
    /// La bande réservée pour que les fenêtres maximisées ne passent pas sous la barre.
    /// Gardée vivante : sa destruction retire la bande de l'écran.
    #[allow(dead_code)]
    strip: Option<taskbar::Strip>,
    w: f32,
    h: f32,
}

pub struct App {
    gfx: Rc<Gfx>,
    st: State,
    screens: Vec<Screen>,
    host: isize,
    sampler: stats::Sampler,
    /// Les spots cliquables de la dernière peinture.
    spots: Vec<crate::ui::Spot>,
    /// Les toasts (bulles honnêtes) : titre, corps, instant.
    toasts: Vec<(String, String, Instant)>,
    last_stats: Instant,
    last_clock: Instant,
}

/// Le message d'un thread de service, qui réveille la boucle par `win::push` + `PostThreadMessageW`.
#[derive(Debug)]
pub enum Msg {
    Icons(Vec<(usize, Option<homguyma_platform::image::Pixels>)>),
    Stats(stats::Stats),
    Net(net::Net),
    Audio(audio::Audio),
    Tray(tray::Event),
    Windows,
    AppsChanged,
}

thread_local! {
    static MESSAGES: RefCell<Vec<Msg>> = const { RefCell::new(Vec::new()) };
}

/// Ce que les threads de service appellent : déposer un message et réveiller la boucle.
pub fn report(m: Msg) {
    MESSAGES.with_borrow_mut(|q| q.push(m));
    // Le réveil : un message posté fait revenir GetMessageW.
    unsafe {
        let _ = windows::Win32::UI::WindowsAndMessaging::PostThreadMessageW(windows::Win32::System::Threading::GetCurrentThreadId(), WM_NULL, windows::Win32::Foundation::WPARAM(0), windows::Win32::Foundation::LPARAM(0));
    }
}

/// Démarrer la coque. `trial` : à côté de la taskbar de Windows, sans rien cacher.
pub fn start(trial: bool) -> Result<()> {
    // Le secret du compositeur : sans DispatcherQueue sur ce thread, les visuels WinRT
    // ne sont jamais présentés — la fenêtre reste invisible pour toujours. C'est la
    // première chose que fait smooth, avant tout le reste.
    unsafe {
        use windows::Win32::System::WinRT::{RoInitialize, RO_INIT_SINGLETHREADED};
        RoInitialize(RO_INIT_SINGLETHREADED)?;
    }
    unsafe {
        use windows::Win32::System::WinRT::{CreateDispatcherQueueController, DispatcherQueueOptions, DQTYPE_THREAD_CURRENT, DQTAT_COM_STA};
        let _queue = CreateDispatcherQueueController(DispatcherQueueOptions { dwSize: std::mem::size_of::<DispatcherQueueOptions>() as u32, threadType: DQTYPE_THREAD_CURRENT, apartmentType: DQTAT_COM_STA })?;
    }
    // Les glisser-déposer sur la barre ont besoin d'OLE.
    unsafe {
        windows::Win32::System::Ole::OleInitialize(None)?;
    }

    win::register()?;
    let gfx = Gfx::new()?;
    let config = Config::load(&util::data_dir());
    let mut st = State::new(config);
    st.load_recent();

    let host = win::host()?;
    let monitors = util::monitors();
    let mut screens = vec![];
    for m in &monitors {
        let (show, input) = win::pair(m.x, m.y, m.w, m.h)?;
        // L'arbre de visuels du compositor sur la fenêtre qui montre.
        let target = unsafe {
            use windows::Win32::System::WinRT::Composition::ICompositorDesktopInterop;
            let interop: ICompositorDesktopInterop = gfx.compositor.cast::<ICompositorDesktopInterop>()?;
            let target = interop.CreateDesktopWindowTarget(homguyma_platform::util::hwnd(show), false)?;
            target
        };
        let layer = gfx.layer()?;
        target.SetRoot(&layer.visual)?;
        let strip = (!trial && st.config.replace_taskbar).then(|| taskbar::Strip::new(input, win::STRIP));
        screens.push(Screen { show, input, layer, strip, w: m.w as f32, h: m.h as f32 });
    }

    let mut app = App { gfx: gfx.clone(), st, screens, host, sampler: stats::Sampler::default(), spots: vec![], toasts: vec![], last_stats: Instant::now(), last_clock: Instant::now() };

    // Cacher la taskbar de Windows et prendre le tray, sauf en mode essai.
    if !trial {
        if app.st.config.replace_taskbar {
            taskbar::hide();
        }
        if app.st.config.show_tray {
            let post: Post<tray::Event> = std::sync::Arc::new(|e| report(Msg::Tray(e)));
            tray::start(post);
        }
    }
    app.refresh_apps();
    app.refresh_fast();

    // Les services en threads, chacun rapportant par `report`.
    app.services();

    app.paint();
    // Montrer les deux fenêtres de chaque écran : celle qui peint et celle qui reçoit les
    // clics. C'est après la première peinture que smooth montre les siennes, pour que la
    // barre apparaisse déjà constituée.
    for screen in app.screens.iter() {
        win::visible(screen.show, true);
        win::visible(screen.input, true);
    }
    let mut m = MSG::default();
    while unsafe { GetMessageW(&mut m, None, 0, 0) }.as_bool() {
        unsafe {
            let _ = TranslateMessage(&m);
            let _ = DispatchMessageW(&m);
        }
        app.step();
    }
    // La sortie propre : tout rendre.
    taskbar::give_back(Duration::from_secs(2));
    tray::stop();
    Ok(())
}

impl App {
    /// Les threads de service : fenêtres, réseau, audio, applications installées.
    fn services(&mut self) {
        wins::watch(std::sync::Arc::new(|_| report(Msg::Windows)));
        apps::watch(std::sync::Arc::new(|_| report(Msg::AppsChanged)));

        // Les compteurs système, échantillonnés toutes les 2 secondes : chaque lecture est
        // réelle, tirée des API Windows, jamais inventée.
        std::thread::spawn(move || {
            let mut sampler = stats::Sampler::default();
            loop {
                report(Msg::Stats(sampler.sample()));
                std::thread::sleep(Duration::from_secs(2));
            }
        });

        std::thread::spawn(|| loop {
            let n = net::read();
            report(Msg::Net(n));
            std::thread::sleep(Duration::from_secs(10));
        });
        std::thread::spawn(|| loop {
            let a = audio::read();
            report(Msg::Audio(a));
            std::thread::sleep(Duration::from_secs(5));
        });
    }

    /// Relire la liste des applications réelles et demander leurs icônes en tâche de fond.
    fn refresh_apps(&mut self) {
        let found = apps::installed();
        self.st.apps = found.iter().map(|a| crate::state::AppIcon { app: a.clone(), icon: None }).collect();
        std::thread::spawn(move || {
            for (n, a) in found.iter().enumerate() {
                let icon = apps::icon(&a.id, 48);
                report(Msg::Icons(vec![(n, icon)]));
            }
        });
    }

    /// Relire ce qui se lit vite : batterie, réseau, audio, un échantillon de stats.
    fn refresh_fast(&mut self) {
        self.st.battery = power::battery();
        self.st.net = net::read();
        self.st.audio = audio::read();
        let s = self.sampler.sample();
        self.push_history(s.cpu);
        self.st.stats = Some(s);
    }

    fn push_history(&mut self, cpu: f32) {
        self.st.history.push_back(cpu.clamp(0.0, 1.0));
        while self.st.history.len() > 60 {
            self.st.history.pop_front();
        }
    }

    /// Un pas de la boucle : drainer les événements et les messages, repeindre ce qui a changé.
    fn step(&mut self) {
        while let Some(e) = win::next() {
            self.event(e);
        }
        let mut repaint = false;
        MESSAGES.with_borrow_mut(|q| {
            let taken: Vec<Msg> = q.drain(..).collect();
            for m in taken {
                match m {
                    Msg::Icons(list) => {
                        for (n, icon) in list {
                            if let Some(a) = self.st.apps.get_mut(n) {
                                a.icon = icon.map(std::sync::Arc::new);
                            }
                        }
                        repaint = true;
                    }
                    Msg::Stats(s) => {
                        self.push_history(s.cpu);
                        self.st.stats = Some(s);
                        repaint = true;
                    }
                    Msg::Net(n) => {
                        self.st.net = n;
                        repaint = true;
                    }
                    Msg::Audio(a) => {
                        self.st.audio = a;
                        repaint = true;
                    }
                    Msg::Tray(e) => {
                        match e {
                            tray::Event::Icons(icons) => self.st.tray = icons,
                            tray::Event::Balloon { title, body, .. } => self.toasts.push((title, body, Instant::now())),
                        }
                        repaint = true;
                    }
                    Msg::Windows => {
                        self.st.windows = wins::Lister::default().list();
                        repaint = true;
                    }
                    Msg::AppsChanged => {
                        self.refresh_apps();
                        repaint = true;
                    }
                }
            }
        });
        if self.last_clock.elapsed() >= Duration::from_secs(1) {
            self.st.clock = crate::state::clock();
            if let Some(t) = self.st.timer.as_mut() {
                *t = t.saturating_sub(1);
                if *t == 0 {
                    self.st.timer = None;
                    self.toasts.push(("Minuteur terminé".into(), "Le temps est écoulé.".into(), Instant::now()));
                }
            }
            self.toasts.retain(|t| t.2.elapsed() < Duration::from_secs(6));
            self.last_clock = Instant::now();
            repaint = true;
        }
        if self.last_stats.elapsed() >= Duration::from_secs(2) {
            self.refresh_fast();
            repaint = true;
        }
        if repaint {
            self.paint();
        }
    }

    /// Un événement de fenêtre.
    fn event(&mut self, e: Ev) {
        match e {
            Ev::Call(win::Call::Quit) => unsafe {
                let _ = PostQuitMessage(0);
            },
            Ev::Call(win::Call::Show) => {
                self.st.shown = if self.st.shown == Shown::Start { Shown::Nothing } else { Shown::Start };
                self.paint();
            }
            Ev::Press(_, button, x, y) if button == win::Button::Left => self.click(x as f32, y as f32),
            Ev::Press(_, win::Button::Right, _, _) => {
                // Clic droit : rien pour l'instant, jamais de menu fictif.
            }
            Ev::Key(0x1b) => {
                if self.st.shown != Shown::Nothing {
                    self.st.shown = Shown::Nothing;
                    self.st.query.clear();
                    self.paint();
                }
            }
            Ev::Char(c) if self.st.shown == Shown::Start => {
                if c == '\u{8}' {
                    self.st.query.pop();
                } else if !c.is_control() {
                    self.st.query.push(c);
                }
                self.paint();
            }
            Ev::Ending => unsafe {
                let _ = PostQuitMessage(0);
            },
            Ev::Clipboard => {
                let mut last = 0u32;
                if let Some(c) = clipboard::read_changed(self.host, &mut last) {
                    self.st.clips.insert(0, c);
                    self.st.clips.truncate(20);
                    self.paint();
                }
            }
            Ev::Explorer => {
                // Explorer redémarre : recouvrir la taskbar et rendre les icônes tray.
                if self.st.config.replace_taskbar {
                    taskbar::cover_again();
                }
                self.paint();
            }
            _ => {}
        }
    }

    /// Un clic : chercher le spot sous le point dans la dernière peinture et faire son action.
    fn click(&mut self, x: f32, y: f32) {
        let Some(spot) = self.spots.iter().rev().find(|s| s.area.contains(x, y)).cloned() else { return };
        match spot.action {
            Action::Start => {
                self.st.shown = if self.st.shown == Shown::Start { Shown::Nothing } else { Shown::Start };
                if self.st.shown != Shown::Start {
                    self.st.query.clear();
                }
            }
            Action::Launch(id) => {
                if apps::launch(&id, false) {
                    self.st.pushed_recent(id);
                }
            }
            Action::ClosePanel => {
                self.st.shown = Shown::Nothing;
                self.st.query.clear();
            }
            Action::Toggle(t) => self.toggle(t),
            Action::Volume(v) => {
                audio::set_volume(v);
                self.st.audio.volume = v;
            }
            Action::Quit => unsafe {
                let _ = PostQuitMessage(0);
            },
            Action::Window(h) => wins::activate(h),
            Action::Tray(n) => {
                if let Some(icon) = self.st.tray.get(n) {
                    let (x, y) = util::cursor();
                    tray::click(icon, tray::Click::Left, x, y);
                }
            }
        }
        self.paint();
    }

    /// Les réglages rapides réels : chaque action agit vraiment sur le système.
    fn toggle(&mut self, t: crate::ui::Toggle) {
        match t {
            crate::ui::Toggle::Sound => {
                let m = !self.st.audio.muted;
                if audio::set_muted(m) {
                    self.st.audio.muted = m;
                }
            }
            crate::ui::Toggle::Dark => {
                self.st.config.dark = !self.st.config.dark;
                let _ = self.st.config.save(&util::data_dir());
            }
            crate::ui::Toggle::Power => {
                // Cycle réel des modes d'alimentation.
                let now = power::mode().unwrap_or(power::Mode::Balanced);
                let next = match now {
                    power::Mode::Efficiency => power::Mode::Balanced,
                    power::Mode::Balanced => power::Mode::Performance,
                    power::Mode::Performance => power::Mode::Efficiency,
                };
                power::set_mode(next);
            }
        }
    }

    /// Peindre la barre, le panneau ouvert et les toasts ; mettre à jour les spots et la région cliquable.
    fn paint(&mut self) {
        self.spots.clear();
        let pal = self.st.palette();
        let out = RefCell::new(crate::ui::Out::new());
        let ui = Ui { pal: &pal, out };
        let st = &self.st;
        for screen in self.screens.iter_mut() {
            let (w, h) = (screen.w, screen.h);
            let shown = st.shown;
            let toasts = self.toasts.clone();
            let r = screen.layer.paint(w, h, 1.0, |p| {
                // La barre en bas (ou en haut selon la config).
                let bar_area = if st.config.top { homguyma_core::geom::rect(0.0, 0.0, w, bar::H) } else { homguyma_core::geom::rect(0.0, h - bar::H, w, bar::H) };
                bar::paint(p, st, &ui, bar_area);
                match shown {
                    Shown::Start => {
                        let y = if st.config.top { bar::H + 12.0 } else { h - bar::H - crate::start::H - 12.0 };
                        crate::start::paint(p, st, &ui, homguyma_core::geom::rect(8.0, y, 0.0, 0.0));
                    }
                    _ => {}
                }
                // Les toasts en haut à droite, honnêtes et éphémères.
                let mut ty = 12.0;
                for (title, body, _) in toasts.iter().take(3) {
                    let a = homguyma_core::geom::rect(w - 340.0, ty, 328.0, 64.0);
                    p.fill(a, 12.0, pal.glass().alpha(0.9));
                    p.stroke(a, 12.0, 1.0, pal.rim());
                    p.text(title, a.inset(12.0, 8.0), homguyma_compose::TextStyle { size: 12.0, weight: 600, align: homguyma_compose::Align::Left, color: pal.text(), wrap: false });
                    p.text(body, a.inset(12.0, 28.0), homguyma_compose::TextStyle { size: 11.0, weight: 400, align: homguyma_compose::Align::Left, color: pal.dim(), wrap: true });
                    ty += 72.0;
                }
            });
            if r.is_err() {
                let _ = self.gfx.recover();
            }
        }
        // Le hit-testing suit l'image : chaque écran applique sa région cliquable à sa fenêtre
        // d'entrée, et les spots servent au clic.
        self.spots = ui.out.borrow().spots.clone();
        let hits = ui.out.borrow().hits.clone();
        let n = self.screens.len();
        for (i, screen) in self.screens.iter().enumerate() {
            let part: Vec<(i32, i32, i32, i32, i32)> = hits.chunks(n.max(1)).nth(i).map(|c| c.to_vec()).unwrap_or_default();
            win::region(screen.input, &part);
        }
    }
}
