//! Fichiers de données : lecture tolérante, écriture atomique. Porté de smooth-core/store.rs (GPL-3.0).
//! `%LOCALAPPDATA%\HomGuyma` ou `HOMGUYMA_HOME` pour les tests et le mode portable.

use serde::{de::DeserializeOwned, Serialize};
use std::io::Write;
use std::path::Path;

/// Le texte d'un fichier, ou `None` s'il n'existe pas. Un fichier occupé est réessayé, un fichier
/// illisible est copié en `.bad` plutôt que d'être écrasé.
pub fn read(path: &Path) -> Option<String> {
    for wait in [0, 50, 150, 400, 900] {
        std::thread::sleep(std::time::Duration::from_millis(wait));
        match std::fs::read(path) {
            Ok(b) => {
                if let Some(b) = b.strip_prefix(&[0xff, 0xfe]) {
                    // Ce que le Bloc-notes appelle « Unicode ».
                    return Some(String::from_utf16_lossy(&b.as_chunks::<2>().0.iter().map(|c| u16::from_le_bytes(*c)).collect::<Vec<_>>()));
                }
                let b = b.strip_prefix(&[0xef, 0xbb, 0xbf]).unwrap_or(&b);
                if std::str::from_utf8(b).is_err() {
                    let _ = std::fs::copy(path, path.with_extension("bad"));
                }
                return Some(String::from_utf8_lossy(b).into_owned());
            }
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => return None,
            Err(_) => {}
        }
    }
    let _ = std::fs::rename(path, path.with_extension("bad"));
    None
}

/// Lit un fichier JSON, ou rend le défaut. Un fichier qui n'a pas de sens est gardé en `.bad`.
pub fn load<T: DeserializeOwned + Default>(path: &Path) -> T {
    let Some(text) = read(path) else { return T::default() };
    serde_json::from_str(&text).unwrap_or_else(|_| {
        let _ = std::fs::rename(path, path.with_extension("bad"));
        T::default()
    })
}

pub fn save<T: Serialize>(path: &Path, value: &T) -> std::io::Result<()> {
    write_atomic(path, serde_json::to_string_pretty(value)?.as_bytes())
}

/// Écrire à côté puis renommer : une coupure de courant ne laisse jamais le nouveau nom vide.
pub fn write_atomic(path: &Path, bytes: &[u8]) -> std::io::Result<()> {
    if let Some(dir) = path.parent() {
        std::fs::create_dir_all(dir)?;
    }
    let tmp = path.with_extension("tmp");
    let mut f = std::fs::File::create(&tmp)?;
    f.write_all(bytes)?;
    // Ou une coupure de courant laisserait le nouveau nom sans rien derrière lui.
    f.sync_all()?;
    drop(f);
    std::fs::rename(&tmp, path)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde::{Deserialize, Serialize};

    #[derive(Serialize, Deserialize, PartialEq, Debug, Default)]
    struct Data {
        name: String,
        n: u32,
    }

    #[test]
    fn round_trip() {
        let dir = std::env::temp_dir().join("homguyma-store-test");
        let _ = std::fs::remove_dir_all(&dir);
        let p = dir.join("d.json");
        let d = Data { name: "éèü".into(), n: 7 };
        save(&p, &d).unwrap();
        assert_eq!(load::<Data>(&p), d);
    }

    #[test]
    fn bad_file_becomes_default() {
        let dir = std::env::temp_dir().join("homguyma-bad-test");
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        let p = dir.join("d.json");
        std::fs::write(&p, b"{not json").unwrap();
        let d: Data = load(&p);
        assert_eq!(d, Data::default());
        assert!(dir.join("d.bad").exists(), "le fichier cassé est conservé");
    }

    #[test]
    fn missing_is_default() {
        let d: Data = load(&std::env::temp_dir().join("homguyma-absent-xyz.json"));
        assert_eq!(d, Data::default());
    }
}
