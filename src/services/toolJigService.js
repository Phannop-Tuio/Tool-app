import { supabase } from '../lib/supabase';

export async function fetchToolJigRecords() {
  const { data, error } = await supabase
    .from('tool_jig_records')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`โหลดข้อมูล Tool / Jig ไม่สำเร็จ: ${error.message}`);
  }

  return data || [];
}

export async function createToolJigRecord(payload, userId) {
  const { data, error } = await supabase
    .from('tool_jig_records')
    .insert([
      {
        ...payload,
        created_by: userId || undefined,
      },
    ])
    .select()
    .single();

  if (error) {
    throw new Error(`บันทึกข้อมูลไม่สำเร็จ: ${error.message}`);
  }

  return data;
}

export async function updateToolJigRecord(id, payload) {
  const { data, error } = await supabase
    .from('tool_jig_records')
    .update(payload)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    throw new Error(`อัปเดตข้อมูลไม่สำเร็จ: ${error.message}`);
  }

  return data;
}

export async function deleteToolJigRecord(id) {
  const { error } = await supabase
    .from('tool_jig_records')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(`ลบข้อมูลไม่สำเร็จ: ${error.message}`);
  }
}