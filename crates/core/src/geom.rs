//! Géométrie minimale partagée par le dessin et la coque. Tout en pixels indépendants du périphérique.

#[derive(Clone, Copy, Debug, PartialEq, Default)]
pub struct Rect {
    pub x: f32,
    pub y: f32,
    pub w: f32,
    pub h: f32,
}

pub const fn rect(x: f32, y: f32, w: f32, h: f32) -> Rect {
    Rect { x, y, w, h }
}

impl Rect {
    pub const fn right(self) -> f32 {
        self.x + self.w
    }
    pub const fn bottom(self) -> f32 {
        self.y + self.h
    }
    pub const fn cx(self) -> f32 {
        self.x + self.w / 2.0
    }
    pub const fn cy(self) -> f32 {
        self.y + self.h / 2.0
    }
    /// Un rectangle de `w`×`h` centré sur celui-ci.
    pub fn center(self, w: f32, h: f32) -> Rect {
        rect(self.cx() - w / 2.0, self.cy() - h / 2.0, w, h)
    }
    /// Réduit (ou agrandit si négatif) de ces montants de chaque côté.
    pub fn inset(self, x: f32, y: f32) -> Rect {
        rect(self.x + x, self.y + y, (self.w - 2.0 * x).max(0.0), (self.h - 2.0 * y).max(0.0))
    }
    pub fn offset(self, x: f32, y: f32) -> Rect {
        rect(self.x + x, self.y + y, self.w, self.h)
    }
    pub fn contains(self, x: f32, y: f32) -> bool {
        x >= self.x && x < self.right() && y >= self.y && y < self.bottom()
    }
    /// L'aire commune avec un autre, ou rien.
    pub fn meet(self, o: Rect) -> Rect {
        let (x, y) = (self.x.max(o.x), self.y.max(o.y));
        rect(x, y, (self.right().min(o.right()) - x).max(0.0), (self.bottom().min(o.bottom()) - y).max(0.0))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn centers_and_meets() {
        let a = rect(0.0, 0.0, 100.0, 50.0);
        assert_eq!(a.center(20.0, 10.0), rect(40.0, 20.0, 20.0, 10.0));
        assert_eq!(a.meet(rect(50.0, 25.0, 100.0, 50.0)), rect(50.0, 25.0, 50.0, 25.0));
        assert_eq!(a.meet(rect(200.0, 200.0, 10.0, 10.0)).w, 0.0);
        assert!(a.contains(0.0, 0.0));
        assert!(!a.contains(100.0, 49.0));
    }
}
