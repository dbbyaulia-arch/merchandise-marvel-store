import { supabase } from '@/lib/supabase';

export const trimTransparentBorders = (sourceUrl, originalName = 'garment.png') =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = w;
        srcCanvas.height = h;
        const ctx = srcCanvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        const { data } = ctx.getImageData(0, 0, w, h);
        let minX = w;
        let minY = h;
        let maxX = 0;
        let maxY = 0;
        let found = false;

        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const alpha = data[(y * w + x) * 4 + 3];
            if (alpha > 45) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
              found = true;
            }
          }
        }

        if (!found || maxX <= minX || maxY <= minY) {
          resolve(null);
          return;
        }

        const cropW = maxX - minX + 1;
        const cropH = maxY - minY + 1;
        const outCanvas = document.createElement('canvas');
        outCanvas.width = cropW;
        outCanvas.height = cropH;
        const outCtx = outCanvas.getContext('2d');
        outCtx.drawImage(srcCanvas, minX, minY, cropW, cropH, 0, 0, cropW, cropH);

        outCanvas.toBlob((blob) => {
          if (!blob) return resolve(null);
          const baseName = originalName.replace(/\.[^/.]+$/, '');
          resolve(new File([blob], `${baseName}-trimmed.png`, { type: 'image/png' }));
        }, 'image/png');
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = sourceUrl;
  });

export const bakeAlignedGarmentFile = (sourceUrl, fit, originalName = 'garment.png') =>
  new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const CW = 600;
        const CH = 750;
        const canvas = document.createElement('canvas');
        canvas.width = CW;
        canvas.height = CH;
        const ctx = canvas.getContext('2d');

        const natW = img.naturalWidth || img.width;
        const natH = img.naturalHeight || img.height;
        const baseScale = Math.min(CW / natW, CH / natH);
        const drawW = natW * baseScale * (fit.scale / 100);
        const drawH = natH * baseScale * (fit.scale / 100);

        const drawX = (CW - drawW) / 2 + (fit.x / 100) * CW;
        const drawY = (fit.y / 100) * CH;

        ctx.clearRect(0, 0, CW, CH);
        ctx.drawImage(img, drawX, drawY, drawW, drawH);

        canvas.toBlob((blob) => {
          if (!blob) return resolve(null);
          const baseName = originalName.replace(/\.[^/.]+$/, '');
          resolve(new File([blob], `${baseName}-fitted.png`, { type: 'image/png' }));
        }, 'image/png');
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = sourceUrl;
  });

export const stripBackgroundToPng = async (fileOrUrl, originalName = 'garment') => {
  try {
    const { removeBackground } = await import('@imgly/background-removal');
    const transparentBlob = await removeBackground(fileOrUrl, {
      output: { format: 'image/png', quality: 0.9 },
    });
    const rawUrl = URL.createObjectURL(transparentBlob);
    const trimmedFile = await trimTransparentBorders(rawUrl, originalName);
    URL.revokeObjectURL(rawUrl);

    if (trimmedFile) return trimmedFile;

    const baseName = originalName.replace(/\.[^/.]+$/, '');
    return new File([transparentBlob], `${baseName}-nobg.png`, {
      type: 'image/png',
    });
  } catch (err) {
    console.warn('Auto remove-bg dilewati, menggunakan file asli:', err);
    return fileOrUrl instanceof File ? fileOrUrl : null;
  }
};

export const uploadGalleryFile = async (file, folder) => {
  const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const filePath = `${folder}/${Date.now()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from('products')
    .upload(filePath, file, { cacheControl: '3600', upsert: false });

  if (uploadError) throw new Error(uploadError.message);
  return supabase.storage.from('products').getPublicUrl(filePath).data.publicUrl;
};