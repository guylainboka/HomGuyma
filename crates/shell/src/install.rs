//! Tout ce qui est écrit hors du dossier de données : le démarrage avec Windows, la copie
//! installée. Tout appartient à l'utilisateur et peut être défait. Porté de smooth-shell/install.rs (GPL-3.0).

use crate::win::{call, Call};
use homguyma_platform::{apps, taskbar, util};
use std::os::windows::process::CommandExt;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::Duration;
use windows::core::{w, Error, HSTRING};
use windows::Win32::Foundation::E_FAIL;
use windows::Win32::System::Com::{CoInitializeEx, COINIT_APARTMENTTHREADED};
use windows::Win32::System::Registry::HKEY_CURRENT_USER;
use windows::Win32::System::Threading::CREATE_NO_WINDOW;
use windows::Win32::UI::WindowsAndMessaging::*;

type Done = windows::core::Result<()>;

const RUN: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";
/// Le commutateur du Gestionnaire des tâches pour elle.
const APPROVED: &str = r"Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run";
const REMOVE: &str = r"Software\Microsoft\Windows\CurrentVersion\Uninstall\HomGuyma";

fn exe() -> PathBuf {
    std::env::current_exe().unwrap_or_default()
}
fn wrong(m: impl std::fmt::Display) -> Error {
    Error::new(E_FAIL, m.to_string())
}

pub fn autostart() -> bool {
    let off = util::reg_bytes(HKEY_CURRENT_USER, APPROVED, homguyma_core::APP).is_some_and(|b| b.first().is_some_and(|b| b & 1 != 0));
    !off && util::reg_text(HKEY_CURRENT_USER, RUN, homguyma_core::APP).is_some()
}
pub fn set_autostart(on: bool) -> Done {
    util::reg_delete(HKEY_CURRENT_USER, APPROVED, homguyma_core::APP);
    if on {
        util::reg_set_text(HKEY_CURRENT_USER, RUN, homguyma_core::APP, &format!("\"{}\"", exe().display()))
    } else {
        util::reg_delete(HKEY_CURRENT_USER, RUN, homguyma_core::APP);
        Ok(())
    }
}

fn folder(var: &str, rest: &str) -> PathBuf {
    PathBuf::from(std::env::var_os(var).unwrap_or_default()).join(rest)
}
fn home() -> PathBuf {
    folder("LOCALAPPDATA", r"Programs\HomGuyma")
}
fn shortcut() -> PathBuf {
    folder("APPDATA", r"Microsoft\Windows\Start Menu\Programs\HomGuyma.lnk")
}

/// Prier la copie en cours de partir, et attendre que son fichier soit libre.
fn stop(file: &Path) -> Done {
    call(Call::Quit);
    for _ in 0..60 {
        if !file.exists() || std::fs::OpenOptions::new().write(true).open(file).is_ok() {
            return Ok(());
        }
        std::thread::sleep(Duration::from_millis(100));
    }
    Err(wrong("HomGuyma tourne encore"))
}

/// Copier ce programme dans les programmes de l'utilisateur, avec un raccourci et une entrée dans
/// « Applications installées ».
pub fn install() -> Done {
    // Les raccourcis sont écrits par un objet COM.
    unsafe { CoInitializeEx(None, COINIT_APARTMENTTHREADED).ok()? };
    let (from, to) = (exe(), home().join("homguyma.exe"));
    if from != to {
        stop(&to)?;
        std::fs::create_dir_all(home()).map_err(wrong)?;
        std::fs::copy(&from, &to).map_err(wrong)?;
    }
    let path = to.to_string_lossy();
    apps::write_link(&shortcut(), &path, "", "Un shell pour Windows 10 et 11")?;
    let size = to.metadata().map(|m| m.len() / 1024).unwrap_or(0) as u32;
    for (k, v) in [
        ("DisplayName", homguyma_core::APP),
        ("DisplayVersion", homguyma_core::VERSION),
        ("Publisher", "HomGuyma contributors"),
        ("DisplayIcon", &path),
        ("InstallLocation", &home().to_string_lossy()),
        ("UninstallString", &format!("\"{path}\" --uninstall")),
    ] {
        util::reg_set_text(HKEY_CURRENT_USER, REMOVE, k, v)?;
    }
    for (k, v) in [("EstimatedSize", size), ("NoModify", 1), ("NoRepair", 1)] {
        util::reg_set_u32(HKEY_CURRENT_USER, REMOVE, k, v)?;
    }
    if from != to {
        // À partir de maintenant Windows démarre la copie installée, pas celle téléchargée.
        if util::reg_text(HKEY_CURRENT_USER, RUN, homguyma_core::APP).is_some() {
            util::reg_set_text(HKEY_CURRENT_USER, RUN, homguyma_core::APP, &format!("\"{path}\""))?;
        }
        Command::new(&to).spawn().map_err(wrong)?;
    }
    Ok(())
}

/// Retirer cette copie.
pub fn uninstall() -> Done {
    let bye = || -> Done {
        if IDYES != unsafe { MessageBoxW(None, w!("Retirer HomGuyma de cet ordinateur ?"), w!("HomGuyma"), MB_YESNO | MB_ICONQUESTION) } {
            return Ok(());
        }
        call(Call::Quit);
        std::thread::sleep(Duration::from_millis(1500));
        taskbar::restore();
        set_autostart(false)?;
        let _ = std::fs::remove_file(shortcut());
        util::reg_delete_tree(HKEY_CURRENT_USER, REMOVE);
        let data = homguyma_platform::util::data_dir();
        if IDYES == unsafe { MessageBoxW(None, w!("Supprimer aussi les réglages et les données de HomGuyma ?"), w!("HomGuyma"), MB_YESNO | MB_ICONQUESTION) } {
            let _ = std::fs::remove_dir_all(data);
        }
        Ok(())
    };
    let r = bye();
    // L'exe ne peut pas se supprimer lui-même : retarder la suppression par cmd.
    let me = exe();
    let dir = me.parent().unwrap_or(Path::new("."));
    let _ = Command::new("cmd.exe").arg("/C").arg(format!("ping -n 4 127.0.0.1 >nul & del /q \"{}\" & rmdir \"{}\"", me.display(), dir.display())).creation_flags(CREATE_NO_WINDOW.0).stdout(Stdio::null()).stderr(Stdio::null()).spawn();
    r
}

/// Ce qu'on montre quand quelque chose échoue : une boîte de message honnête.
pub fn failed(e: &windows::core::Error) {
    let text = format!("{e}");
    unsafe {
        let _ = MessageBoxW(None, &HSTRING::from(text), w!("HomGuyma"), MB_ICONERROR);
    }
}
