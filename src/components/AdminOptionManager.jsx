import React, { useState } from 'react';
import { createMasterOption } from '../services/optionService';

const CATEGORIES = [
  { value: 'production_line', label: 'Production line' },
  { value: 'process_name', label: 'Process name' },
  { value: 'tool_jig_name', label: 'Tool/Jig name' },
  { value: 'tool_code', label: 'Tool Code' },
  { value: 'qty', label: "Q'ty" },
  { value: 'spare_qty', label: "Spare Q'ty" },
  { value: 'life', label: 'Life' },
];

export default function AdminOptionManager({ onOptionAdded }) {
  const [category, setCategory] = useState('production_line');
  const [label, setLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  async function handleAddOption(e) {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    setSaving(true);

    try {
      await createMasterOption(category, label);
      setLabel('');
      setFeedback({ type: 'success', text: 'เพิ่มตัวเลือก Dropdown เรียบร้อยแล้ว' });
      if (onOptionAdded) await onOptionAdded();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'ไม่สามารถเพิ่มตัวเลือกได้',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm">
      <div className="mb-3">
        <span className="inline-block rounded-md bg-amber-100 text-amber-800 text-[11px] font-semibold px-2 py-0.5">
          ADMIN ONLY
        </span>
        <h2 className="text-base font-semibold text-slate-900 mt-1">
          เพิ่มตัวเลือกใน Dropdown
        </h2>
      </div>

      {feedback.text && (
        <div
          className={`mb-3 rounded-xl px-3.5 py-2 text-xs sm:text-sm border ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <form onSubmit={handleAddOption} className="flex flex-col sm:flex-row gap-3">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
        >
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="ชื่อตัวเลือกใหม่ เช่น Line A หรือ 10000 shots"
          className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
        />

        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-slate-900 text-white px-4 py-2.5 text-sm font-medium hover:bg-slate-800 disabled:opacity-50 transition"
        >
          {saving ? 'กำลังเพิ่ม...' : 'เพิ่มตัวเลือก'}
        </button>
      </form>
    </section>
  );
}