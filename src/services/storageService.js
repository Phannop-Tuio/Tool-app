import { supabase } from '../lib/supabase';

const BUCKET_NAME = 'tool-jig-photos';
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export function validateImageFile(file) {
  if (!file) {
    throw new Error('ไม่พบไฟล์รูปภาพ');
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('รองรับเฉพาะไฟล์รูปภาพ JPG, PNG, WEBP หรือ GIF');
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('ขนาดไฟล์รูปภาพต้องไม่เกิน 5 MB');
  }
}

export async function uploadToolJigPhoto(file, userId = 'anonymous') {
  validateImageFile(file);

  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext || 'jpg'}`;
  const photoPath = `${userId}/${uniqueName}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(photoPath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) {
    throw new Error(`อัปโหลดรูปภาพไม่สำเร็จ: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(photoPath);

  return {
    photoPath,
    photoUrl: data?.publicUrl || '',
  };
}

export async function deleteToolJigPhoto(photoPath) {
  if (!photoPath) return;

  const { error } = await supabase.storage.from(BUCKET_NAME).remove([photoPath]);
  if (error) {
    throw new Error(`ลบรูปภาพไม่สำเร็จ: ${error.message}`);
  }
}