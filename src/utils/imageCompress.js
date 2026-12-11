const IMAGE_EXT_PATTERN = /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i;
const MAX_RAW_BYTES = 25 * 1024 * 1024; // 25 MB safety cap

/**
 * Compress an uploaded/camera image File into a JPEG dataURL using
 * FileReader + HTMLImageElement + offscreen <canvas>.
 *
 * @param {File} file
 * @param {number} [maxDim=900]
 * @param {number} [quality=0.75]
 * @returns {Promise<string>}
 */
export function compressImageFile(file, maxDim = 900, quality = 0.75) {
  return new Promise((resolve, reject) => {
    if (!file || typeof file !== 'object') {
      reject(new Error('Tidak ada file gambar yang dipilih.'));
      return;
    }

    const isImageMime = typeof file.type === 'string' && file.type.startsWith('image/');
    const isImageName = typeof file.name === 'string' && IMAGE_EXT_PATTERN.test(file.name);

    if (!isImageMime && !isImageName) {
      reject(new Error('File harus berupa gambar (JPG, PNG, atau WebP).'));
      return;
    }

    if (typeof file.size === 'number' && file.size > MAX_RAW_BYTES) {
      reject(new Error('Ukuran file terlalu besar (maksimal 25 MB sebelum kompresi).'));
      return;
    }

    const reader = new FileReader();

    reader.onerror = () => {
      reject(new Error('Gagal membaca file gambar. Coba pilih ulang foto.'));
    };

    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string') {
        reject(new Error('Format data gambar tidak dikenali.'));
        return;
      }

      const img = new Image();

      img.onerror = () => {
        reject(new Error('Gambar rusak atau format tidak didukung browser ini.'));
      };

      img.onload = () => {
        try {
          const srcW = img.naturalWidth || img.width;
          const srcH = img.naturalHeight || img.height;

          if (!srcW || !srcH) {
            reject(new Error('Dimensi gambar tidak valid.'));
            return;
          }

          const limit = Number.isFinite(maxDim) && maxDim > 0 ? maxDim : 900;
          let targetW = srcW;
          let targetH = srcH;

          if (srcW > limit || srcH > limit) {
            const scale = Math.min(limit / srcW, limit / srcH);
            targetW = Math.max(1, Math.round(srcW * scale));
            targetH = Math.max(1, Math.round(srcH * scale));
          }

          const canvas = document.createElement('canvas');
          canvas.width = targetW;
          canvas.height = targetH;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Browser tidak mendukung kompresi canvas.'));
            return;
          }

          // Paint light neutral background so transparent PNGs convert cleanly to JPEG
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.drawImage(img, 0, 0, targetW, targetH);

          const clampedQuality = Math.min(1, Math.max(0.1, Number(quality) || 0.75));
          const compressed = canvas.toDataURL('image/jpeg', clampedQuality);
          resolve(compressed);
        } catch (err) {
          reject(
            new Error(
              err instanceof Error
                ? `Gagal mengompresi foto: ${err.message}`
                : 'Gagal mengompresi foto.'
            )
          );
        }
      };

      img.src = dataUrl;
    };

    reader.readAsDataURL(file);
  });
}
