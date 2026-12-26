//! HomGuyma — le shell : fenêtres, boucle de messages, barre d'îlots, menu Démarrer,
//! réglages rapides. Porté de smooth-shell (GPL-3.0) et adapté à l'identité HomGuyma.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod app;
mod bar;
mod guard;
mod install;
mod start;
mod state;
mod ui;
mod win;

use homguyma_platform::{taskbar, util};
use std::time::Duration;
use windows::Win32::UI::HiDpi::*;

const HELP: &str = "homguyma [option]
  (rien)       démarrer, ou ouvrir les réglages de la copie en cours
  --try        démarrer à côté de la taskbar de Windows : rien n'est caché
  --quit       arrêter la copie en cours
  --restore    ramener la taskbar de Windows
  --install    copier dans vos programmes, avec un raccourci
  --uninstall  retirer cette copie
  --version";

/// Combien de temps on attend Explorer quand il n'y a rien d'autre à faire.
const PATIENCE: Duration = Duration::from_secs(2);

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let arg = |i: usize| args.get(i).map_or("", |s| s.as_str());
    let first = arg(0);
/// Écrire un texte de ligne de commande là où il peut aller : une vraie console par
/// WriteConsoleW, un tuyau ou un fichier par WriteFile. `println!` ne marche pas dans un
/// programme windows_subsystem=windows : le C runtime n'a pas de console.
fn say(text: &str) {
    use windows::Win32::System::Console::*;
    use windows::Win32::Storage::FileSystem::WriteFile;
    use windows::Win32::Foundation::INVALID_HANDLE_VALUE;
    unsafe {
        let Ok(h) = GetStdHandle(STD_OUTPUT_HANDLE) else { return };
        if h.is_invalid() || h == INVALID_HANDLE_VALUE {
            return;
        }
        let mut mode = CONSOLE_MODE::default();
        if GetConsoleMode(h, &mut mode).is_ok() {
            let wide: Vec<u16> = text.encode_utf16().chain([u16::from(b'\n')]).collect();
            let _ = WriteConsoleW(h, &wide, None, None);
        } else {
            let bytes = format!("{text}\r\n");
            let _ = WriteFile(h, Some(bytes.as_bytes()), None, None);
        }
    }
}

    let end = |r: windows::core::Result<()>| {
        if let Err(e) = r {
            install::failed(&e);
            std::process::exit(1);
        }
    };
    let _ = unsafe { SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2) };
    match first {
        "" | "--try" => run(first == "--try"),
        taskbar::PLACE => taskbar::place(&args[1..]),
        "--restore" => taskbar::restore(),
        "--quit" => {
            // Ne revenir que quand il est parti, pour que ce qui suit puisse en lancer un neuf.
            if let Some(pid) = win::call(win::Call::Quit) {
                guard::ended(pid, Duration::from_secs(10));
            }
        }
        "--guard" => guard::watch(arg(1).parse().unwrap_or(0)),
        "--install" => end(install::install()),
        "--uninstall" => end(install::uninstall()),
        "--version" => say(&format!("{} {}", homguyma_core::APP, homguyma_core::VERSION)),
        "--help" | "-h" | "/?" => say(HELP),
        other => {
            eprintln!("option inconnue : {other}\n{HELP}");
            std::process::exit(2);
        }
    }
}

fn run(trial: bool) {
    let since = std::time::Instant::now();
    while !guard::alone() {
        // L'autre copie est peut-être sur le point de finir. Alors celle-ci prend sa place.
        match win::call(win::Call::Show) {
            Some(pid) if !guard::ended(pid, Duration::from_millis(1500)) => return,
            _ if since.elapsed() > Duration::from_secs(5) => return,
            _ => std::thread::sleep(Duration::from_millis(50)),
        }
    }
    if !trial {
        // Une copie qui n'a pas fini proprement a peut-être laissé la taskbar cachée.
        taskbar::give_back(PATIENCE);
        guard::start();
    }
    let before = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |p| {
        let text = format!("{} {}\n{p}\n{}\n", homguyma_core::APP, homguyma_core::VERSION, std::backtrace::Backtrace::force_capture());
        let _ = std::fs::write(util::data_dir().join("crash.txt"), text);
        before(p);
    }));
    match std::panic::catch_unwind(|| app::start(trial)) {
        Ok(Ok(())) => {}
        Ok(Err(e)) => {
            taskbar::give_back(PATIENCE);
            install::failed(&e);
            std::process::exit(1);
        }
        Err(_) => {
            taskbar::give_back(PATIENCE);
            std::process::exit(guard::PANIC as i32);
        }
    }
}
