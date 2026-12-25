/**
 * Reads an image File chosen by the user and returns a crisp, resized
 * JPEG data URL suitable for smooth desktop display and localStorage persistence.
 */
export function processCustomWallpaperFile(file: File): Promise<{
  dataUrl: string;
  title: string;
}> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Veuillez choisir un fichier image (JPG, PNG, WebP).'));
      return;
    }
    const maxRawBytes = 12 * 1024 * 1024;
    if (file.size > maxRawBytes) {
      reject(new Error('Image trop lourde (12 Mo maximum).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de lire le fichier.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format d’image non pris en charge.'));
      img.onload = () => {
        try {
          const maxWidth = 1600;
          const maxHeight = 1000;
          let { width, height } = img;
          const ratio = Math.min(1, maxWidth / width, maxHeight / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Traitement image indisponible.'));
            return;
          }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          // Try balanced quality to fit comfortably inside browser storage
          let quality = 0.84;
          let dataUrl = canvas.toDataURL('image/jpeg', quality);
          while (dataUrl.length > 900_000 && quality > 0.52) {
            quality -= 0.08;
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }

          const rawName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
          const title = rawName ? rawName.slice(0, 32) : 'Mon fond';
          resolve({ dataUrl, title });
        } catch {
          reject(new Error('Erreur lors de l’optimisation de l’image.'));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
