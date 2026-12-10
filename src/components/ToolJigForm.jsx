import React, { useEffect, useState } from 'react';
import {
  deleteToolJigPhoto,
  uploadToolJigPhoto,
  validateImageFile,
} from '../services/storageService';
import { createToolJigRecord, updateToolJigRecord } from '../services/toolJigService';

const INITIAL_FORM = {
  production_line: '',
  process_name: '',
  tool_jig_name: '',
  tool_code: '',
  qty: '',
  spare_qty: '',
  life: '',
  photo_url: '',
  photo_path: '',
};

export default function ToolJigForm({
  userId,
  options,
  editingRecord,
  onCancelEdit,
  onSaved,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (editingRecord) {
      setForm({
        production_line: editingRecord.production_line || '',
        process_name: editingRecord.process_name || '',
        tool_jig_name: editingRecord.tool_jig_name || '',
        tool_code: editingRecord.tool_code || '',
        qty: String(editingRecord.qty ?? ''),
        spare_qty: String(editingRecord.spare_qty ?? ''),
        life: editingRecord.life || '',
        photo_url: editingRecord.photo_url || '',
        photo_path: editingRecord.photo_path || '',
      });
      setPreviewUrl(editingRecord.photo_url || '');
      setSelectedFile(null);
      setErrorMsg('');
    } else {
      setForm(INITIAL_FORM);
      setPreviewUrl('');
      setSelectedFile(null);
      setErrorMsg('');
    }
  }, [editingRecord]);

  function handleFieldChange(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleFileChange(e) {
    setErrorMsg('');
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      validateImageFile(file);
      setSelectedFile(file);
      const localUrl = URL.createObjectURL(file);
      setPreviewUrl(localUrl);
    } catch (err) {
      setErrorMsg(err.message);
      e.target.value = '';
    }
  }

  function handleRemovePhoto() {
    setSelectedFile(null);
    setPreviewUrl('');
    setForm((prev) => ({ ...prev, photo_url: '', photo_path: '' }));
  }

  function validateForm() {
    if (!form.production_line) return 'กรุณาเลือก Production line';
    if (!form.process_name) return 'กรุณาเลือก Process name';
    if (!form.tool_jig_name) return 'กรุณาเลือก Tool/Jig name';
    if (!form.tool_code) return 'กรุณาเลือก Tool Code';
    if (form.qty === '' || Number(form.qty) < 0) return "กรุณาระบุ Q'ty ให้ถูกต้อง";
    if (form.spare_qty === '' || Number(form.spare_qty) < 0) {
      return "กรุณาระบุ Spare Q'ty ให้ถูกต้อง";
    }
    if (!form.life) return 'กรุณาเลือก Life';
    return '';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg('');

    const validationError = validateForm();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    try {
      let nextPhotoUrl = form.photo_url;
      let nextPhotoPath = form.photo_path;

      if (selectedFile) {
        const uploaded = await uploadToolJigPhoto(selectedFile, userId);
        if (editingRecord?.photo_path && editingRecord.photo_path !== uploaded.photoPath) {
          await deleteToolJigPhoto(editingRecord.photo_path).catch(() => {});
        }
        nextPhotoUrl = uploaded.photoUrl;
        nextPhotoPath = uploaded.photoPath;
      } else if (!form.photo_url && editingRecord?.photo_path) {
        await deleteToolJigPhoto(editingRecord.photo_path).catch(() => {});
        nextPhotoPath = '';
      }

      const payload = {
        ...form,
        photo_url: nextPhotoUrl,
        photo_path: nextPhotoPath,
      };

      if (editingRecord) {
        await updateToolJigRecord(editingRecord.id, payload);
      } else {
        await createToolJigRecord(payload);
      }

      setForm(INITIAL_FORM);
      setSelectedFile(null);
      setPreviewUrl('');
      if (onSaved) await onSaved();
    } catch (err) {
      setErrorMsg(err.message || 'บันทึกข้อมูลไม่สำเร็จ');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base sm:text-lg font-semibold text-slate-900">
          {editingRecord ? 'แก้ไขข้อมูล Tool / Jig' : 'บันทึกข้อมูล Tool / Jig'}
        </h2>
        {editingRecord && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-xs font-medium text-slate-500 hover:text-slate-800"
          >
            ยกเลิกการแก้ไข
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <DropdownField
            label="Production line"
            value={form.production_line}
            options={options.production_line}
            onChange={(val) => handleFieldChange('production_line', val)}
          />

          <DropdownField
            label="Process name"
            value={form.process_name}
            options={options.process_name}
            onChange={(val) => handleFieldChange('process_name', val)}
          />

          <DropdownField
            label="Tool/Jig name"
            value={form.tool_jig_name}
            options={options.tool_jig_name}
            onChange={(val) => handleFieldChange('tool_jig_name', val)}
          />

          <DropdownField
            label="Tool Code"
            value={form.tool_code}
            options={options.tool_code}
            onChange={(val) => handleFieldChange('tool_code', val)}
          />

          <DropdownField
            label="Q'ty"
            value={form.qty}
            options={options.qty}
            onChange={(val) => handleFieldChange('qty', val)}
          />

          <DropdownField
            label="Spare Q'ty"
            value={form.spare_qty}
            options={options.spare_qty}
            onChange={(val) => handleFieldChange('spare_qty', val)}
          />

          <DropdownField
            label="Life"
            value={form.life}
            options={options.life}
            onChange={(val) => handleFieldChange('life', val)}
          />
        </div>

        {/* ถ่ายรูปหรือโหลดรูป */}
        <div className="border-t border-slate-100 pt-4">
          <label className="block text-sm font-medium text-slate-700 mb-2">
            ถ่ายรูปหรือโหลดรูป (Camera / Upload)
          </label>

          <div className="flex flex-wrap gap-2.5">
            <label className="cursor-pointer inline-flex items-center justify-center rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100 transition">
              ถ่ายรูปด้วยกล้อง
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <label className="cursor-pointer inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition">
              เลือกรูปจากเครื่อง
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {previewUrl && (
              <button
                type="button"
                onClick={handleRemovePhoto}
                className="inline-flex items-center justify-center rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs sm:text-sm font-medium text-red-700 hover:bg-red-100 transition"
              >
                ลบรูป
              </button>
            )}
          </div>

          {previewUrl && (
            <div className="mt-3">
              <img
                src={previewUrl}
                alt="Tool or Jig preview"
                className="h-40 w-full sm:w-56 object-cover rounded-xl border border-slate-200"
              />
            </div>
          )}
        </div>

        <div className="pt-2 flex items-center justify-end gap-2">
          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto rounded-xl bg-slate-900 text-white px-5 py-2.5 text-sm font-medium hover:bg-slate-800 disabled:opacity-50 transition"
          >
            {submitting
              ? 'กำลังบันทึกและอัปโหลด...'
              : editingRecord
                ? 'อัปเดตข้อมูล'
                : 'บันทึกข้อมูล'}
          </button>
        </div>
      </form>
    </section>
  );
}

function DropdownField({ label, value, options = [], onChange }) {
  const hasCurrentValue = value && !options.includes(value);

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
      >
        <option value="">-- เลือก {label} --</option>
        {hasCurrentValue && <option value={value}>{value}</option>}
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  );
}