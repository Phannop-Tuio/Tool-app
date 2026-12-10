import { supabase } from '../lib/supabase';

export async function fetchActiveOptions() {
  const { data, error } = await supabase
    .from('master_options')
    .select('id, category, label, sort_order')
    .eq('is_active', true)
    .order('sort_order', { ascending: true })
    .order('label', { ascending: true });

  if (error) throw error;

  const grouped = {
    production_line: [],
    process_name: [],
    tool_jig_name: [],
    tool_code: [],
    qty: [],
    spare_qty: [],
    life: [],
  };

  for (const item of data || []) {
    if (grouped[item.category]) {
      grouped[item.category].push(item.label);
    }
  }

  return grouped;
}

export async function createMasterOption(category, label, sortOrder = 0) {
  const cleanLabel = label.trim();
  if (!cleanLabel) throw new Error('กรุณาระบุชื่อตัวเลือกก่อนบันทึก');

  const { data, error } = await supabase
    .from('master_options')
    .insert({
      category,
      label: cleanLabel,
      sort_order: Number(sortOrder) || 0,
      is_active: true,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}