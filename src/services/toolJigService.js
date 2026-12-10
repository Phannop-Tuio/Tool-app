import { supabase } from '../lib/supabase';

const TABLE_NAME = 'tool_jig_records';

export async function fetchToolJigRecords() {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function createToolJigRecord(payload) {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .insert({
      production_line: payload.production_line,
      process_name: payload.process_name,
      tool_jig_name: payload.tool_jig_name,
      tool_code: payload.tool_code,
      qty: Number(payload.qty),
      spare_qty: Number(payload.spare_qty),
      life: payload.life,
      photo_url: payload.photo_url || null,
      photo_path: payload.photo_path || null,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateToolJigRecord(id, payload) {
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .update({
      production_line: payload.production_line,
      process_name: payload.process_name,
      tool_jig_name: payload.tool_jig_name,
      tool_code: payload.tool_code,
      qty: Number(payload.qty),
      spare_qty: Number(payload.spare_qty),
      life: payload.life,
      photo_url: payload.photo_url ?? null,
      photo_path: payload.photo_path ?? null,
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteToolJigRecord(id) {
  const { error } = await supabase.from(TABLE_NAME).delete().eq('id', id);
  if (error) throw error;
}