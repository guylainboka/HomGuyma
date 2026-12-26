//! Fenêtres et messages. Une procédure de fenêtre ne fait qu'écrire ce qui est arrivé ; le
//! programme le lit plus tard, donc rien n'est jamais rappelé au milieu d'autre chose. Porté de
//! smooth-shell/win.rs (GPL-3.0).

use homguyma_platform::util::{hwnd, id};
use std::cell::{Cell, RefCell};
use std::collections::VecDeque;
use windows::core::*;
use windows::Win32::Foundation::*;
use windows::Win32::Graphics::Gdi::*;
use windows::Win32::System::LibraryLoader::GetModuleHandleW;
use windows::Win32::System::Power::*;
use windows::Win32::System::RemoteDesktop::*;
use windows::Win32::System::Threading::GetCurrentThreadId;
use windows::Win32::UI::Input::KeyboardAndMouse::*;
use windows::Win32::UI::WindowsAndMessaging::*;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Button {
    Left,
    Right,
    Middle,
}

/// Ce qui est arrivé, dans l'ordre où c'est arrivé. Le premier nombre est la fenêtre, les points sont ses pixels.
#[derive(Clone, Debug, PartialEq)]
pub enum Ev {
    Move(isize, i32, i32),
    Leave(isize),
    Press(isize, Button, i32, i32),
    Release(isize, Button, i32, i32),
    /// La souris a été enlevée au milieu d'un glisser.
    Lost,
    Wheel(isize, i32, i32, i32),
    Key(u16),
    Char(char),
    Active(isize, bool),
    /// Le hook du shell : code et fenêtre.
    Shell(u32, isize),
    Clipboard,
    Display,
    /// Réveil de veille.
    Resumed,
    /// L'écran s'est allumé ou éteint, ou la session a été verrouillée/déverrouillée.
    Visible(bool),
    Power,
    Explorer,
    /// La session se termine ; garder ce qui doit être gardé.
    Ending,
    /// Une autre instance a été lancée avec cette demande.
    Call(Call),
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Call {
    Show = 1,
    Quit = 2,
}

thread_local! {
    static QUEUE: RefCell<VecDeque<Ev>> = const { RefCell::new(VecDeque::new()) };
    static TEXT_CURSOR: Cell<bool> = const { Cell::new(false) };
    static CALLED: Cell<bool> = const { Cell::new(false) };
    static IDS: Cell<[u32; 3]> = const { Cell::new([0; 3]) };
}

pub const WAKE: u32 = WM_APP + 1;
/// Le rappel des bandes réservées.
pub const STRIP: u32 = WM_APP + 2;

pub fn push(e: Ev) {
    QUEUE.with_borrow_mut(|q| {
        if let (Ev::Move(a, ..), Some(Ev::Move(b, ..))) = (&e, q.back()) {
            if a == b {
                q.pop_back();
            }
        }
        q.push_back(e);
    });
    // Beaucoup de messages sont envoyés, pas postés, et `GetMessageW` traite ceux-là sans revenir.
    // Un message posté le fait revenir, pour que l'événement ne reste pas jusqu'à ce que autre chose arrive.
    if !CALLED.replace(true) {
        unsafe {
            let _ = PostThreadMessageW(GetCurrentThreadId(), WM_NULL, WPARAM(0), LPARAM(0));
        }
    }
}
pub fn next() -> Option<Ev> {
    let e = QUEUE.with_borrow_mut(|q| q.pop_front());
    if e.is_none() {
        CALLED.set(false);
    }
    e
}
/// Le pointeur sur du texte : un curseur de texte.
pub fn text_cursor(on: bool) {
    if TEXT_CURSOR.replace(on) != on {
        unsafe {
            if let Ok(c) = LoadCursorW(None, if on { IDC_IBEAM } else { IDC_ARROW }) {
                SetCursor(Some(c));
            }
        }
    }
}

fn call_message() -> u32 {
    unsafe { RegisterWindowMessageW(w!("HomGuymaCall")) }
}

unsafe extern "system" fn proc(h: HWND, m: u32, w: WPARAM, l: LPARAM) -> LRESULT {
    unsafe {
        let me = id(h);
        let (x, y) = ((l.0 & 0xffff) as i16 as i32, (l.0 >> 16 & 0xffff) as i16 as i32);
        let [shell, explorer, call] = IDS.get();
        if m == shell {
            push(Ev::Shell(w.0 as u32, l.0 as isize));
            return LRESULT(0);
        }
        if m == explorer {
            push(Ev::Explorer);
            return LRESULT(0);
        }
        if m == call {
            push(Ev::Call(match w.0 {
                1 => Call::Show,
                _ => Call::Quit,
            }));
            return LRESULT(1);
        }
        match m {
            WM_MOUSEMOVE => push(Ev::Move(me, x, y)),
            WM_MOUSELEAVE => push(Ev::Leave(me)),
            WM_LBUTTONDOWN | WM_RBUTTONDOWN | WM_MBUTTONDOWN => push(Ev::Press(me, button(m), x, y)),
            WM_LBUTTONUP | WM_RBUTTONUP | WM_MBUTTONUP => push(Ev::Release(me, button(m), x, y)),
            WM_CAPTURECHANGED => push(Ev::Lost),
            WM_MOUSEWHEEL => push(Ev::Wheel(me, x, y, (w.0 >> 16) as i16 as i32)),
            WM_KEYDOWN | WM_SYSKEYDOWN => push(Ev::Key(((l.0 >> 16) & 0x1ff | if (l.0 & (1 << 24)) != 0 { 1 << 31 } else { 0 }) as u16)),
            WM_CHAR => {
                let c = w.0 as u16;
                if let Some(c) = char::from_u32(c as u32) {
                    push(Ev::Char(c));
                }
            }
            WM_ACTIVATE => push(Ev::Active(me, (w.0 as u32 & 0xffff) != WA_INACTIVE)),
            WM_DISPLAYCHANGE => push(Ev::Display),
            WM_POWERBROADCAST => {
                push(Ev::Power);
                return LRESULT(1);
            }
            WM_QUERYENDSESSION => {
                push(Ev::Ending);
                return LRESULT(1);
            }
            WM_ENDSESSION => {
                push(Ev::Ending);
                return LRESULT(0);
            }
            WM_CLIPBOARDUPDATE => push(Ev::Clipboard),
            WM_SETTINGCHANGE => push(Ev::Power),
            WM_SETCURSOR if (l.0 as u32 & 0xffff) == HTCLIENT => {
                SetCursor(if TEXT_CURSOR.get() { LoadCursorW(None, IDC_IBEAM).ok() } else { LoadCursorW(None, IDC_ARROW).ok() });
                return LRESULT(1);
            }
            WM_NCDESTROY => {
                let tid = GetCurrentThreadId();
                let _ = PostThreadMessageW(tid, WM_NULL, WPARAM(0), LPARAM(0));
            }
            _ => {}
        }
        DefWindowProcW(h, m, w, l)
    }
}

fn button(m: u32) -> Button {
    if m == WM_LBUTTONDOWN || m == WM_LBUTTONUP {
        Button::Left
    } else if m == WM_RBUTTONDOWN || m == WM_RBUTTONUP {
        Button::Right
    } else {
        Button::Middle
    }
}

const CLASS: PCWSTR = w!("HomGuymaShell");
const HOST: PCWSTR = w!("HomGuymaHost");
static CLASS_INIT: std::sync::Once = std::sync::Once::new();

/// Enregistrer les classes de fenêtres, une fois par thread.
pub fn register() -> Result<()> {
    unsafe {
        let hi = GetModuleHandleW(None)?;
        CLASS_INIT.call_once(|| {
            let shell = WNDCLASSW { lpfnWndProc: Some(proc), hInstance: hi.into(), lpszClassName: CLASS, ..Default::default() };
            RegisterClassW(&shell);
            let host = WNDCLASSW { lpfnWndProc: Some(proc), hInstance: hi.into(), lpszClassName: HOST, ..Default::default() };
            RegisterClassW(&host);
        });
        Ok(())
    }
}

fn home() -> HSTRING {
    HSTRING::from(homguyma_platform::util::data_dir().to_string_lossy().to_string())
}

/// La fenêtre hôte : invisible, elle écoute le système.
pub fn host() -> Result<isize> {
    unsafe {
        let hi = GetModuleHandleW(None)?;
        let h = CreateWindowExW(WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE, HOST, &home(), WS_POPUP, 0, 0, 0, 0, None, None, Some(hi.into()), None)?;
        let _ = RegisterShellHookWindow(h);
        let _ = RegisterPowerSettingNotification(h.into(), &windows::Win32::System::SystemServices::GUID_CONSOLE_DISPLAY_STATE, DEVICE_NOTIFY_WINDOW_HANDLE);
        let _ = WTSRegisterSessionNotification(h, NOTIFY_FOR_THIS_SESSION);
        // Une autre instance peut tourner sans nos droits, ou avec plus.
        let _ = ChangeWindowMessageFilterEx(h, call_message(), MSGFLT_ALLOW, None);
        homguyma_platform::clipboard::watch(id(h));
        Ok(id(h))
    }
}

/// Une paire de fenêtres couvrant un écran : une qui montre et laisse passer tous les clics,
/// et une invisible qui prend les clics, mais seulement là où quelque chose est montré.
pub fn pair(x: i32, y: i32, w: i32, h: i32) -> Result<(isize, isize)> {
    unsafe {
        let hi = GetModuleHandleW(None)?;
        let common = WS_EX_NOREDIRECTIONBITMAP | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE | WS_EX_TOPMOST;
        let show = CreateWindowExW(common | WS_EX_TRANSPARENT | WS_EX_LAYERED, CLASS, w!(""), WS_POPUP, x, y, w, h, None, None, Some(hi.into()), None)?;
        let _ = SetLayeredWindowAttributes(show, COLORREF(0), 255, LWA_ALPHA);
        let input = CreateWindowExW(common, CLASS, &HSTRING::from(homguyma_core::APP), WS_POPUP, x, y, w, h, None, None, Some(hi.into()), None).inspect_err(|_| destroy(id(show)))?;
        SetWindowRgn(input, Some(CreateRectRgn(0, 0, 0, 0)), false);
        for h in [show, input] {
            let on = BOOL(1);
            use windows::Win32::Graphics::Dwm::*;
            let _ = DwmSetWindowAttribute(h, DWMWA_USE_HOSTBACKDROPBRUSH, &on as *const _ as _, 4);
            // Ni l'une ni l'autre n'apparaît dans Win+Tab, et « afficher le bureau » les laisse tranquilles.
            let _ = DwmSetWindowAttribute(h, DWMWA_EXCLUDED_FROM_PEEK, &on as *const _ as _, 4);
        }
        Ok((id(show), id(input)))
    }
}
/// Laisser la fenêtre prendre les clics dans ces boîtes arrondies (`left, top, right, bottom, radius`) seulement.
pub fn region(input: isize, boxes: &[(i32, i32, i32, i32, i32)]) {
    unsafe {
        let all = CreateRectRgn(0, 0, 0, 0);
        for (l, t, r, b, q) in boxes {
            let one = CreateRoundRectRgn(*l, *t, *r + 1, *b + 1, *q * 2, *q * 2);
            CombineRgn(Some(all), Some(all), Some(one), RGN_OR);
            let _ = DeleteObject(one.into());
        }
        SetWindowRgn(hwnd(input), Some(all), false);
    }
}
pub fn visible(h: isize, on: bool) {
    unsafe {
        let _ = ShowWindow(hwnd(h), if on { SW_SHOWNOACTIVATE } else { SW_HIDE });
    }
}
pub fn raise(h: isize) {
    unsafe {
        let _ = SetWindowPos(hwnd(h), Some(HWND_TOPMOST), 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE | SWP_NOOWNERZORDER);
    }
}
pub fn destroy(h: isize) {
    unsafe {
        let _ = DestroyWindow(hwnd(h));
    }
}
/// Faire regarder le thread qui possède une fenêtre la liste d'événements.
pub fn nudge(h: isize) {
    unsafe {
        let _ = PostMessageW(Some(hwnd(h)), WM_NULL, WPARAM(0), LPARAM(0));
    }
}
/// Est-ce qu'une de nos fenêtres tient la souris ?
pub fn captured() -> bool {
    unsafe { !GetCapture().is_invalid() }
}
pub fn capture(h: Option<isize>) {
    unsafe {
        match h {
            Some(h) => {
                SetCapture(hwnd(h));
            }
            None => {
                let _ = ReleaseCapture();
            }
        }
    }
}
/// Prendre le clavier.
pub fn focus(h: isize) {
    unsafe {
        homguyma_platform::util::earn_foreground();
        let _ = SetForegroundWindow(hwnd(h));
        let _ = SetFocus(Some(hwnd(h)));
    }
}

/// Est-ce qu'une instance tourne et est assez avancée pour qu'on lui parle ?
pub fn there() -> bool {
    unsafe { FindWindowW(HOST, &home()).is_ok() }
}
/// Envoyer une demande à l'instance qui tourne déjà.
pub fn call(c: Call) -> Option<u32> {
    unsafe {
        let h = FindWindowW(HOST, &home()).ok()?;
        let _ = AllowSetForegroundWindow(ASFW_ANY);
        let mut pid = 0;
        GetWindowThreadProcessId(h, Some(&mut pid));
        PostMessageW(Some(h), call_message(), WPARAM(c as usize), LPARAM(0)).ok().map(|_| pid)
    }
}
