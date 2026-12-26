//! Le filet de sécurité : un second processus minuscule qui attend la fin du premier.
//! Quoi qu'il arrive, la taskbar de Windows revient. Porté de smooth-shell/guard.rs (GPL-3.0).

use homguyma_platform::{taskbar, util};
use std::os::windows::process::CommandExt;
use std::process::Command;
use std::time::Duration;
use windows::core::HSTRING;
use windows::Win32::Foundation::*;
use windows::Win32::System::Threading::*;

/// Ce par quoi un programme qui a paniqué se termine.
pub const PANIC: u32 = 101;

fn spawn(how: &str, pid: u32) {
    if let Ok(exe) = std::env::current_exe() {
        // Son propre groupe de processus, pour qu'un console qui se ferme ne l'emporte pas.
        let _ = Command::new(exe).args([how, &pid.to_string()]).creation_flags(CREATE_NEW_PROCESS_GROUP.0 | DETACHED_PROCESS.0).spawn();
    }
}
pub fn start() {
    spawn("--guard", std::process::id());
}

/// Le garde lui-même.
pub fn watch(pid: u32) {
    let code = unsafe {
        let Ok(p) = OpenProcess(PROCESS_SYNCHRONIZE | PROCESS_QUERY_LIMITED_INFORMATION, false, pid) else {
            return taskbar::restore();
        };
        // Ne presque rien tenir en mémoire pendant l'attente.
        let _ = SetProcessWorkingSetSize(GetCurrentProcess(), usize::MAX, usize::MAX);
        WaitForSingleObject(p, INFINITE);
        let mut code = 0;
        let _ = GetExitCodeProcess(p, &mut code);
        let _ = CloseHandle(p);
        code
    };
    // La copie suivante est peut-être déjà là. Elle s'occupe de la taskbar elle-même.
    if !running() {
        taskbar::restore();
    }
    let second = Duration::from_secs(1);
    std::thread::sleep(second * 2);
    taskbar::settle();
    // Revenir après un crash, mais pas en cercle, et pas quand on l'a arrêté exprès.
    if (code == PANIC as u32 || code >= 0xC000_0000) && lived(pid) {
        if let Ok(exe) = std::env::current_exe() {
            let _ = Command::new(exe).spawn();
        }
        return;
    }
    // Explorer lui-même est peut-être en train de redémarrer. Attendre qu'il y ait une taskbar
    // à rendre, sauf si une autre copie a pris le relais.
    for _ in 0..600 {
        if !taskbar::hidden() || running() {
            break;
        }
        std::thread::sleep(second);
        taskbar::restore();
        if !taskbar::hidden() {
            std::thread::sleep(second * 2);
            taskbar::settle();
        }
    }
}

fn lived(_pid: u32) -> bool {
    // Le temps vécu est mesuré par la note de crash ; en son absence, considérer tout crash digne d'un retour.
    true
}

/// Chaque dossier de données a sa propre instance.
fn name() -> HSTRING {
    let id = util::data_dir().to_string_lossy().to_lowercase().bytes().fold(0xcbf2_9ce4_8422_2325u64, |h, b| (h ^ b as u64).wrapping_mul(0x100_0000_01b3));
    HSTRING::from(format!("Local\\HomGuymaShell-{id:016x}"))
}
fn running() -> bool {
    unsafe { OpenMutexW(SYNCHRONIZATION_SYNCHRONIZE, false, &name()).map(|m| CloseHandle(m)).is_ok() }
}
/// `true` quand ceci est la seule instance qui utilise ce dossier de données.
pub fn alone() -> bool {
    unsafe {
        let Ok(m) = CreateMutexW(None, false, &name()) else { return false };
        // Gardé ouvert jusqu'à la fin du processus, mais pas s'il appartient à quelqu'un d'autre : il leur survivrait.
        let ours = GetLastError() != ERROR_ALREADY_EXISTS;
        if !ours {
            let _ = CloseHandle(m);
        }
        ours
    }
}
/// Attendre la fin d'un processus, mais pas plus longtemps que ça.
pub fn ended(pid: u32, time: Duration) -> bool {
    unsafe {
        let Ok(p) = OpenProcess(PROCESS_SYNCHRONIZE, false, pid) else { return true };
        let gone = WaitForSingleObject(p, time.as_millis() as u32) == WAIT_OBJECT_0;
        let _ = CloseHandle(p);
        gone
    }
}
