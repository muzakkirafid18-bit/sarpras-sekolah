import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

const BUCKET = 'sarpras-photos';

function dataUrlToBlob(dataUrl) {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(parts[1] || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

/**
 * Uploads a compressed JPEG dataURL to Supabase Storage (`sarpras-photos`).
 * Falls back to returning the dataURL as-is when Supabase is not configured
 * or when input is already a remote HTTP(S) URL.
 */
export async function uploadSarprasPhoto(dataUrl, folder = 'before') {
  if (!dataUrl || typeof dataUrl !== 'string') return '';
  if (/^https?:\/\//i.test(dataUrl)) return dataUrl;
  if (!isSupabaseConfigured || !supabase) return dataUrl;

  const safeFolder = folder === 'after' ? 'after' : 'before';
  const unique =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `${safeFolder}/${unique}.jpg`;

  const blob = dataUrlToBlob(dataUrl);
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: blob.type || 'image/jpeg',
    cacheControl: '3600',
    upsert: false,
  });

  if (error) {
    throw new Error(`Gagal mengunggah foto ke Supabase Storage: ${error.message}`);
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data?.publicUrl || '';
}
