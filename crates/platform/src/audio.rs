//! Volume audio réel (volume + mute) via MMDeviceEnumerator. Porté de smooth-platform/audio.rs (GPL-3.0).

use windows::core::*;
use windows::Win32::Foundation::*;
use windows::Win32::Media::Audio::Endpoints::*;
use windows::Win32::Media::Audio::*;
use windows::Win32::System::Com::*;

#[derive(Clone, Copy, Debug, PartialEq, Default)]
pub struct Audio {
    /// 0–1.
    pub volume: f32,
    pub muted: bool,
}

struct Com;
impl Com {
    fn new() -> Option<Com> {
        unsafe { CoInitializeEx(None, COINIT_MULTITHREADED).is_ok().then_some(Com) }
    }
}
impl Drop for Com {
    fn drop(&mut self) {
        unsafe {
            let _ = CoUninitialize();
        }
    }
}

fn endpoint() -> Option<IAudioEndpointVolume> {
    unsafe {
        let en: IMMDeviceEnumerator = CoCreateInstance(&MMDeviceEnumerator, None, CLSCTX_ALL).ok()?;
        let default = en.GetDefaultAudioEndpoint(eRender, eConsole).ok()?;
        default.cast::<IAudioEndpointVolume>().ok()
    }
}

pub fn read() -> Audio {
    let _com = Com::new();
    let Some(ep) = endpoint() else { return Audio::default() };
    unsafe {
        Audio {
            volume: ep.GetMasterVolumeLevelScalar().unwrap_or(0.0),
            muted: ep.GetMute().is_ok_and(|m| m.as_bool()),
        }
    }
}

pub fn set_volume(v: f32) -> bool {
    let _com = Com::new();
    let Some(ep) = endpoint() else { return false };
    unsafe { ep.SetMasterVolumeLevelScalar(v.clamp(0.0, 1.0), std::ptr::null()).is_ok() }
}

pub fn set_muted(m: bool) -> bool {
    let _com = Com::new();
    let Some(ep) = endpoint() else { return false };
    unsafe { ep.SetMute(m, std::ptr::null()).is_ok() }
}
