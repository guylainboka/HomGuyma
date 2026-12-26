//! L'état du réseau : connexion, Wi-Fi, Bluetooth. Porté de smooth-platform/net.rs (GPL-3.0), réduit
//! à la partie qui se lit sans demander de permission.

use windows::core::*;
use windows::Devices::Radios::*;
use windows::Networking::Connectivity::*;

#[derive(Clone, Debug, PartialEq, Default)]
pub struct Net {
    pub online: bool,
    /// Nom de la connexion ; le nom du réseau en Wi-Fi.
    pub name: String,
    pub wireless: bool,
    /// 0–4.
    pub bars: u8,
    /// `None` : cet ordinateur n'a pas une telle radio.
    pub wifi: Option<bool>,
    pub bluetooth: Option<bool>,
}

fn status(n: &mut Net) {
    (n.online, n.name, n.wireless, n.bars) = (false, String::new(), false, 0);
    let Ok(p) = NetworkInformation::GetInternetConnectionProfile() else { return };
    n.online = p.GetNetworkConnectivityLevel().is_ok_and(|l| l == NetworkConnectivityLevel::InternetAccess);
    n.wireless = p.IsWlanConnectionProfile().unwrap_or(false);
    n.name = p.ProfileName().map(|s| s.to_string()).unwrap_or_default();
    n.bars = p.GetSignalBars().and_then(|b| b.Value()).unwrap_or(4).min(4);
}

fn radio(kind: RadioKind) -> Option<bool> {
    let radios = Radio::GetRadiosAsync().ok()?.join().ok()?;
    radios.into_iter().find(|r| r.Kind().is_ok_and(|k| k == kind)).and_then(|r| r.State().ok()).map(|s| s == RadioState::On)
}

pub fn read() -> Net {
    let mut n = Net::default();
    status(&mut n);
    n.wifi = radio(RadioKind::WiFi);
    n.bluetooth = radio(RadioKind::Bluetooth);
    n
}
