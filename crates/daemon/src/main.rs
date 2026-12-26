//! HomGuyma-daemon : le service Windows qui démarre avec la machine, surveille le shell, et le
//! lance dans chaque session d'utilisateur ouverte. C'est un vrai service SCM écrit à la main,
//! sans dépendance tierce. Il ne touche à rien d'autre : pas de réseau, pas de fichier hors
//! `%LOCALAPPDATA%\HomGuyma`.

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::ffi::c_void;
use std::time::Duration;
use windows::core::{w, PCWSTR, PWSTR};

fn null() -> PWSTR { PWSTR(std::ptr::null_mut()) }
use windows::Win32::Foundation::{CloseHandle, HANDLE};
use windows::Win32::System::RemoteDesktop::{WTSQueryUserToken, WTSGetActiveConsoleSessionId};
use windows::Win32::System::Threading::{CreateProcessAsUserW, WaitForSingleObject, INFINITE};

/// Une entrée de la table du dispatcheur de services, déclarée à la main : la structure du
/// SDK est simple et publique, et une dépendance de plus pour un tableau de deux champs ne
/// vaut pas le poids.
#[allow(non_snake_case)]
#[repr(C)]
struct SERVICE_TABLE_ENTRYW {
    lpServiceName: *const u16,
    lpServiceProc: Option<unsafe extern "system" fn(u32, *mut PWSTR)>,
}

/// Le nom du service dans le SCM.
const NAME: PCWSTR = w!("HomGuyma");
/// La description montrée dans services.msc.
const DESCRIPTION: PCWSTR = w!("Le service HomGuyma : démarre la coque HomGuyma dans chaque session ouverte.");

#[allow(non_snake_case)]
#[repr(C)]
struct SERVICE_STATUS {
    dwServiceType: u32,
    dwCurrentState: u32,
    dwControlsAccepted: u32,
    dwWin32ExitCode: u32,
    dwServiceSpecificExitCode: u32,
    dwCheckPoint: u32,
    dwWaitHint: u32,
}

// Les fonctions du SCM vivent dans advapi32.dll ; sans ce lien, MSVC laisse les symboles
// non résolus (LNK2019).
#[link(name = "advapi32")]
unsafe extern "system" {
    fn OpenSCManagerW(lpmachinename: PWSTR, lpdatabasename: PWSTR, dwdesiredaccess: u32) -> *mut c_void;
    fn CreateServiceW(hscmanager: *mut c_void, lpservicename: PWSTR, lpdisplayname: PWSTR, dwdesiredaccess: u32, dwservicetype: u32, dwstarttype: u32, dwerrorcontrol: u32, lpbinarypathname: PWSTR, lploadordergroup: PWSTR, lpdwtagid: *mut u32, lpdependencies: PWSTR, lpstartname: PWSTR, lppassword: PWSTR) -> *mut c_void;
    fn OpenServiceW(hscmanager: *mut c_void, lpservicename: PWSTR, dwdesiredaccess: u32) -> *mut c_void;
    fn DeleteService(hservice: *mut c_void) -> i32;
    fn StartServiceW(hservice: *mut c_void, dwnumserviceargs: u32, lpserviceargvectors: *mut PWSTR) -> i32;
    fn RegisterServiceCtrlHandlerW(lpservicename: PWSTR, lphandlerproc: unsafe extern "system" fn(u32)) -> *mut c_void;
    fn SetServiceStatus(hservicestatus: *mut c_void, lpservicestatus: *mut SERVICE_STATUS) -> i32;
    fn ChangeServiceConfig2W(hservice: *mut c_void, dwinfolevel: u32, lpinfo: *mut c_void) -> i32;
    fn StartServiceCtrlDispatcherW(lpservicestarttable: *mut SERVICE_TABLE_ENTRYW) -> i32;
    fn QueryServiceStatus(hservice: *mut c_void, lpservicestatus: *mut SERVICE_STATUS) -> i32;
}

const SERVICE_WIN32_OWN_PROCESS: u32 = 0x10;
const SERVICE_AUTO_START: u32 = 2;
const SERVICE_ERROR_NORMAL: u32 = 1;
const SERVICE_RUNNING: u32 = 4;
const SERVICE_STOPPED: u32 = 1;
const SERVICE_ACCEPT_STOP: u32 = 1;
const SERVICE_CONTROL_STOP: u32 = 1;
const SERVICE_CONFIG_DESCRIPTION: u32 = 2;
const SC_MANAGER_ALL_ACCESS: u32 = 0xF003F;
const SERVICE_ALL_ACCESS: u32 = 0xF01FF;
const SERVICE_DELETE: u32 = 0x0001_0000;

static mut HANDLE_SVC: *mut c_void = std::ptr::null_mut();
static mut RUNNING: bool = true;

/// Le point d'entrée : sans arguments, le dispatcheur SCM ; les arguments sont pour
/// l'installation (demande l'élévation) et le retrait.
fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    match args.first().map(String::as_str) {
        Some("--install-service") => {
            let r = unsafe { install() };
            say(&r, "Service HomGuyma installé : il démarre avec la machine et lance la coque dans votre session.");
        }
        Some("--remove-service") => {
            let r = unsafe { remove() };
            say(&r, "Service HomGuyma retiré.");
        }
        Some("--start-service") => {
            let r = unsafe { start() };
            say(&r, "Service HomGuyma démarré.");
        }
        _ => unsafe { dispatch() },
    }
}

fn say(r: &Result<(), String>, ok: &str) {
    match r {
        Ok(()) => println!("{ok}"),
        Err(e) => {
            eprintln!("{e}");
            std::process::exit(1);
        }
    }
}

/// S'enregistrer auprès du SCM et tourner comme service.
unsafe fn dispatch() {
    extern "system" fn handler(control: u32) {
        unsafe {
            if control == SERVICE_CONTROL_STOP {
                RUNNING = false;
            }
        }
    }
    unsafe extern "system" fn entry(_argc: u32, _argv: *mut PWSTR) {
        unsafe {
            let name = PWSTR(NAME.as_ptr() as _);
            HANDLE_SVC = RegisterServiceCtrlHandlerW(name, handler);
            if HANDLE_SVC.is_null() {
                return;
            }
            report(SERVICE_RUNNING, SERVICE_ACCEPT_STOP);
            run();
        }
    }

    let mut table = [SERVICE_TABLE_ENTRYW { lpServiceName: NAME.as_ptr() as _, lpServiceProc: Some(entry) }, SERVICE_TABLE_ENTRYW { lpServiceName: std::ptr::null_mut(), lpServiceProc: None }];
    if StartServiceCtrlDispatcherW(table.as_mut_ptr()) == 0 {
        // Pas lancé comme service (console) : démarrer quand même le lanceur, une fois.
        run();
    }
}

/// Le corps du service : lancer le shell dans la session active, le surveiller, le relancer.
unsafe fn run() {
    while RUNNING {
        if let Some(shell) = launch_shell_in_session() {
            // Attendre la fin du shell ; s'il meurt, le relancer après un temps.
            let h = HANDLE(shell as _);
            WaitForSingleObject(h, INFINITE);
            let _ = CloseHandle(h);
        }
        std::thread::sleep(Duration::from_secs(5));
    }
    report(SERVICE_STOPPED, 0);
}

/// Lancer le shell dans la session de l'utilisateur connecté, avec son jeton. `None` si
/// personne n'est connecté ou si le jeton est refusé.
unsafe fn launch_shell_in_session() -> Option<isize> {
    let session = WTSGetActiveConsoleSessionId();
    if session == 0xFFFF_FFFF {
        return None;
    }
    let mut token = HANDLE::default();
    if WTSQueryUserToken(session, &mut token).is_err() {
        return None;
    }
    // La coque vit à côté de ce daemon ; s'il en manque une, la copie installée.
    let exe = std::env::current_exe().ok()?;
    let side = exe.parent()?.join("homguyma.exe");
    let installed = std::path::PathBuf::from(std::env::var_os("LOCALAPPDATA").unwrap_or_default()).join(r"Programs\HomGuyma\homguyma.exe");
    let shell = if side.is_file() { side } else if installed.is_file() { installed } else { return None };
    let mut cmd: Vec<u16> = format!("\"{}\"", shell.display()).encode_utf16().chain([0]).collect();
    let si = windows::Win32::System::Threading::STARTUPINFOW { cb: std::mem::size_of::<windows::Win32::System::Threading::STARTUPINFOW>() as u32, ..Default::default() };
    let mut pi = windows::Win32::System::Threading::PROCESS_INFORMATION::default();
    let ok = CreateProcessAsUserW(
        Some(token),
        None,
        Some(PWSTR(cmd.as_mut_ptr())),
        None,
        None,
        false,
        Default::default(),
        None,
        None,
        &si,
        &mut pi,
    )
    .is_ok();    let _ = CloseHandle(token);
    if ok {
        Some(pi.hProcess.0 as isize)
    } else {
        None
    }
}

unsafe fn report(state: u32, accept: u32) {
    let mut s = SERVICE_STATUS {
        dwServiceType: SERVICE_WIN32_OWN_PROCESS,
        dwCurrentState: state,
        dwControlsAccepted: accept,
        dwWin32ExitCode: 0,
        dwServiceSpecificExitCode: 0,
        dwCheckPoint: 0,
        dwWaitHint: 0,
    };
    if !HANDLE_SVC.is_null() {
        SetServiceStatus(HANDLE_SVC, &mut s as *mut _);
    }
}

/// Créer le service dans le SCM. Retour d'erreur en texte honnête.
unsafe fn install() -> Result<(), String> {
    let scm = OpenSCManagerW(null(), null(), SC_MANAGER_ALL_ACCESS);
    if scm.is_null() {
        return Err("Il faut être administrateur pour installer le service.".into());
    }
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    let mut path: Vec<u16> = format!("\"{}\"", exe.display()).encode_utf16().chain([0]).collect();
    let svc = CreateServiceW(
        scm,
        PWSTR(NAME.as_ptr() as _),
        PWSTR(NAME.as_ptr() as _),
        SERVICE_ALL_ACCESS,
        SERVICE_WIN32_OWN_PROCESS,
        SERVICE_AUTO_START,
        SERVICE_ERROR_NORMAL,
        PWSTR(path.as_mut_ptr()),
        null(),
        std::ptr::null_mut(),
        null(),
        null(),
        null(),
    );
    if svc.is_null() {
        return Err("Le service existe peut-être déjà ; sinon, il faut être administrateur.".into());
    }
    // La description, pour services.msc.
    let desc: [*mut c_void; 2] = [DESCRIPTION.as_ptr() as _, std::ptr::null_mut()];
    ChangeServiceConfig2W(svc, SERVICE_CONFIG_DESCRIPTION, desc.as_ptr() as *mut c_void);
    start().ok();
    Ok(())
}

/// Retirer le service du SCM.
unsafe fn remove() -> Result<(), String> {
    let scm = OpenSCManagerW(null(), null(), SC_MANAGER_ALL_ACCESS);
    if scm.is_null() {
        return Err("Il faut être administrateur pour retirer le service.".into());
    }
    let svc = OpenServiceW(scm, PWSTR(NAME.as_ptr() as _), SERVICE_DELETE);
    if svc.is_null() {
        return Err("Le service HomGuyma n'est pas installé.".into());
    }
    if DeleteService(svc) == 0 {
        return Err("Le service n'a pas pu être retiré : il est peut-être en cours d'exécution.".into());
    }
    Ok(())
}

/// Démarrer le service s'il est arrêté.
unsafe fn start() -> Result<(), String> {
    let scm = OpenSCManagerW(null(), null(), SC_MANAGER_ALL_ACCESS);
    if scm.is_null() {
        return Err("Il faut être administrateur pour démarrer le service.".into());
    }
    let svc = OpenServiceW(scm, PWSTR(NAME.as_ptr() as _), SERVICE_ALL_ACCESS);
    if svc.is_null() {
        return Err("Le service HomGuyma n'est pas installé.".into());
    }
    let mut status = SERVICE_STATUS { dwServiceType: 0, dwCurrentState: 0, dwControlsAccepted: 0, dwWin32ExitCode: 0, dwServiceSpecificExitCode: 0, dwCheckPoint: 0, dwWaitHint: 0 };
    QueryServiceStatus(svc, &mut status);
    if status.dwCurrentState == SERVICE_RUNNING {
        return Ok(());
    }
    if StartServiceW(svc, 0, std::ptr::null_mut()) == 0 {
        return Err("Le service n'a pas pu être démarré.".into());
    }
    Ok(())
}


