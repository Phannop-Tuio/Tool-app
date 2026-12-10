import { supabase } from '../lib/supabase';

const BUCKET_NAME = '[Tool-jig-images]';
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateImageFile(file) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    throw new Error('รองรับเฉพาะไฟล์รูปภาพเท่านั้น');
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('ขนาดไฟล์รูปภาพต้องไม่เกิน 5 MB');
  }
}

export async function uploadToolJigPhoto(file, userId) {
  validateImageFile(file);

  const fileExt = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;
  const filePath = `${userId}/${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data: publicUrlData } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  return {
    photoPath: filePath,
    photoUrl: publicUrlData?.publicUrl || null,
  };
}

export async function deleteToolJigPhoto(photoPath) {
  if (!photoPath) return;
  const { error } = await supabase.storage.from(BUCKET_NAME).remove([photoPath]);
  if (error) throw error;
}