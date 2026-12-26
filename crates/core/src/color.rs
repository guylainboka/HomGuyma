//! Couleurs : l'accent de HomGuyma et les palettes claire/sombre dérivées. Porté de smooth-shapes (MIT/Apache-2.0).

#[derive(Clone, Copy, Debug, PartialEq, serde::Serialize, serde::Deserialize)]
pub struct Color {
    pub r: f32,
    pub g: f32,
    pub b: f32,
    pub a: f32,
}

pub const fn rgb(hex: u32) -> Color {
    Color { r: ((hex >> 16) & 255) as f32 / 255.0, g: ((hex >> 8) & 255) as f32 / 255.0, b: (hex & 255) as f32 / 255.0, a: 1.0 }
}

impl Color {
    pub const WHITE: Color = rgb(0xffffff);
    pub const BLACK: Color = rgb(0);
    pub const fn alpha(self, a: f32) -> Color {
        Color { a, ..self }
    }
    pub fn mix(self, o: Color, t: f32) -> Color {
        let m = |a: f32, b: f32| a + (b - a) * t;
        Color { r: m(self.r, o.r), g: m(self.g, o.g), b: m(self.b, o.b), a: m(self.a, o.a) }
    }
    pub fn luminance(self) -> f32 {
        let f = |c: f32| if c <= 0.04045 { c / 12.92 } else { ((c + 0.055) / 1.055).powf(2.4) };
        0.2126 * f(self.r) + 0.7152 * f(self.g) + 0.0722 * f(self.b)
    }
    pub fn contrast(self, o: Color) -> f32 {
        let (a, b) = (self.luminance(), o.luminance());
        (a.max(b) + 0.05) / (a.min(b) + 0.05)
    }
    pub fn hsl(self) -> (f32, f32, f32) {
        let (mx, mn) = (self.r.max(self.g).max(self.b), self.r.min(self.g).min(self.b));
        let (l, d) = ((mx + mn) / 2.0, mx - mn);
        if d < 1e-5 {
            return (0.0, 0.0, l);
        }
        let s = d / (1.0 - (2.0 * l - 1.0).abs()).max(1e-5);
        let h = if mx == self.r {
            ((self.g - self.b) / d).rem_euclid(6.0)
        } else if mx == self.g {
            (self.b - self.r) / d + 2.0
        } else {
            (self.r - self.g) / d + 4.0
        };
        (h * 60.0, s.min(1.0), l)
    }
    pub fn from_hsl(h: f32, s: f32, l: f32) -> Color {
        let c = (1.0 - (2.0 * l - 1.0).abs()) * s;
        let hp = h.rem_euclid(360.0) / 60.0;
        let x = c * (1.0 - (hp % 2.0 - 1.0).abs());
        let (r, g, b) = match hp as u32 {
            0 => (c, x, 0.0),
            1 => (x, c, 0.0),
            2 => (0.0, c, x),
            3 => (0.0, x, c),
            4 => (x, 0.0, c),
            _ => (c, 0.0, x),
        };
        let m = l - c / 2.0;
        Color { r: r + m, g: g + m, b: b + m, a: 1.0 }
    }
    pub fn hex(self) -> String {
        let q = |v: f32| (v.clamp(0.0, 1.0) * 255.0).round() as u8;
        format!("#{:02x}{:02x}{:02x}", q(self.r), q(self.g), q(self.b))
    }
    pub fn parse(s: &str) -> Option<Color> {
        let h = s.trim().trim_start_matches('#');
        (h.len() == 6).then(|| u32::from_str_radix(h, 16).ok()).flatten().map(rgb)
    }
}

/// La palette de HomGuyma : accent violet de marque et verres clair/sombre.
pub struct Palette {
    pub accent: Color,
    pub dark: bool,
}

impl Palette {
    /// L'accent de marque violet, ou la couleur personnalisée choisie.
    pub fn new(accent_hex: Option<&str>, dark: bool) -> Palette {
        let accent = accent_hex.and_then(Color::parse).unwrap_or_else(|| if dark { rgb(0x8c7bff) } else { rgb(0x6857e8) });
        Palette { accent, dark }
    }
    /// Le texte principal.
    pub fn text(&self) -> Color {
        if self.dark {
            Color::WHITE.alpha(0.94)
        } else {
            rgb(0x1a1a24).alpha(0.92)
        }
    }
    /// Le texte secondaire.
    pub fn dim(&self) -> Color {
        if self.dark {
            Color::WHITE.alpha(0.62)
        } else {
            rgb(0x1a1a24).alpha(0.66)
        }
    }
    /// Le remplissage d'un verre.
    pub fn glass(&self) -> Color {
        if self.dark {
            rgb(0x202028).alpha(0.55)
        } else {
            Color::WHITE.alpha(0.60)
        }
    }
    /// Le trait de bord d'un verre.
    pub fn rim(&self) -> Color {
        if self.dark {
            Color::WHITE.alpha(0.14)
        } else {
            Color::WHITE.alpha(0.75)
        }
    }
    /// Une piste/slider inactive.
    pub fn track(&self) -> Color {
        if self.dark {
            Color::WHITE.alpha(0.16)
        } else {
            rgb(0x1a1a24).alpha(0.14)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parse_round_trip() {
        assert_eq!(Color::parse("#12AB34").unwrap().hex(), "#12ab34");
        assert_eq!(Color::parse("12ab34").unwrap().hex(), "#12ab34");
        assert!(Color::parse("#12345").is_none());
        assert!(Color::parse("#12345g").is_none());
    }

    #[test]
    fn hsl_round_trip() {
        let c = rgb(0x6857e8);
        let (h, s, l) = c.hsl();
        let back = Color::from_hsl(h, s, l);
        assert!((back.r - c.r).abs() < 0.01, "r {} vs {}", back.r, c.r);
        assert!((back.g - c.g).abs() < 0.01);
        assert!((back.b - c.b).abs() < 0.01);
    }

    #[test]
    fn dark_accent_is_lighter() {
        let light = Palette::new(None, false).accent;
        let dark = Palette::new(None, true).accent;
        assert!(dark.luminance() > light.luminance());
        assert_eq!(light.hex(), "#6857e8");
        assert_eq!(dark.hex(), "#8c7bff");
    }
}
