import { supabase } from '../lib/supabase';

export async function fetchMasterOptions() {
  const { data, error } = await supabase
    .from('master_options')
    .select('id, category, label, sort_order, is_active, created_at')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('label', { ascending: true });

  if (error) {
    throw new Error(`โหลดข้อมูลตัวเลือกไม่สำเร็จ: ${error.message}`);
  }

  const rows = data || [];

  return {
    lines: rows.filter((item) => item.category === 'production_line'),
    processes: rows.filter((item) => item.category === 'process_name'),
    lifeUnits: rows
      .filter((item) => item.category === 'life')
      .map((item) => item.label),
  };
}

export async function fetchAllMasterOptions() {
  const { data, error } = await supabase
    .from('master_options')
    .select('id, category, label, sort_order, is_active, created_at')
    .order('category', { ascending: true })
    .order('sort_order', { ascending: true })
    .order('label', { ascending: true });

  if (error) {
    throw new Error(`โหลดรายการตัวเลือกทั้งหมดไม่สำเร็จ: ${error.message}`);
  }

  return data || [];
}

export async function createMasterOption({ category, label, sort_order = 0 }) {
  const cleanLabel = String(label || '').trim();
  const cleanSort = Number.isNaN(Number(sort_order)) ? 0 : Number(sort_order);

  const { data, error } = await supabase
    .from('master_options')
    .insert([
      {
        category,
        label: cleanLabel,
        sort_order: cleanSort,
        is_active: true,
      },
    ])
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(`มีตัวเลือก "${cleanLabel}" ในหมวดนี้ซ้ำอยู่แล้ว`);
    }
    throw new Error(`เพิ่มตัวเลือกไม่สำเร็จ: ${error.message}`);
  }

  return data;
}

export async function toggleMasterOptionActive(id, nextIsActive) {
  const { data, error } = await supabase
    .from('master_options')
    .update({ is_active: Boolean(nextIsActive) })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`เปลี่ยนสถานะตัวเลือกไม่สำเร็จ: ${error.message}`);
  }

  return data;
}

export async function updateMasterOption(id, { label, sort_order }) {
  const cleanLabel = String(label || '').trim();
  const cleanSort = Number.isNaN(Number(sort_order)) ? 0 : Number(sort_order);

  const { data, error } = await supabase
    .from('master_options')
    .update({
      label: cleanLabel,
      sort_order: cleanSort,
    })
    .eq('id', id)
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error(`มีตัวเลือก "${cleanLabel}" ในหมวดนี้ซ้ำอยู่แล้ว`);
    }
    throw new Error(`แก้ไขตัวเลือกไม่สำเร็จ: ${error.message}`);
  }

  return data;
}