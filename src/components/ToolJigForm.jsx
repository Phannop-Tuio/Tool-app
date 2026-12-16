import React, { useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import {
  deleteToolJigPhoto,
  uploadToolJigPhoto,
  validateImageFile,
} from '../services/storageService';
import { createToolJigRecord, updateToolJigRecord } from '../services/toolJigService';

const DEFAULT_LIFE_UNITS = ['shots', 'cycles', 'pcs', 'ชั่วโมง', 'เดือน', 'ปี'];

function getInitialForm(defaultUnit = 'shots') {
  return {
    production_line: '',
    process_name: '',
    tool_jig_name: '',
    tool_code: '',
    qty: '',
    spare_qty: '',
    life_value: '',
    life_unit: defaultUnit,
    photo_url: '',
    photo_path: '',
  };
}

function parseExistingLife(lifeStr = '', availableUnits = DEFAULT_LIFE_UNITS) {
  const fallbackUnit = availableUnits[0] || 'shots';
  const trimmed = String(lifeStr || '').trim();
  if (!trimmed) {
    return { life_value: '', life_unit: fallbackUnit };
  }

  const match = trimmed.match(/^([0-9]+(?:\.[0-9]+)?)\s*(.*)$/);
  if (!match) {
    return { life_value: '', life_unit: fallbackUnit };
  }

  const unit = match[2].trim();
  return {
    life_value: match[1],
    life_unit: unit || fallbackUnit,
  };
}

export default function ToolJigForm({
  userId,
  masterOptions = { lines: [], processes: [], lifeUnits: DEFAULT_LIFE_UNITS },
  editingRecord,
  onCancelEdit,
  onSaved,
}) {
  const lifeUnitOptions = useMemo(() => {
    return masterOptions?.lifeUnits?.length ? masterOptions.lifeUnits : DEFAULT_LIFE_UNITS;
  }, [masterOptions?.lifeUnits]);

  const defaultUnit = lifeUnitOptions[0] || 'shots';

  const [form, setForm] = useState(() => getInitialForm(defaultUnit));
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const lineOptions = useMemo(() => {
    return (masterOptions?.lines || []).map((item) => item.label);
  }, [masterOptions?.lines]);

  const processOptions = useMemo(() => {
    return (masterOptions?.processes || []).map((item) => item.label);
  }, [masterOptions?.processes]);

  const lifeUnitDropdownOptions = useMemo(() => {
    if (form.life_unit && !lifeUnitOptions.includes(form.life_unit)) {
      return [form.life_unit, ...lifeUnitOptions];
    }
    return lifeUnitOptions;
  }, [form.life_unit, lifeUnitOptions]);

  useEffect(() => {
    if (editingRecord) {
      const parsedLife = parseExistingLife(editingRecord.life, lifeUnitOptions);
      setForm({
        production_line: editingRecord.production_line || '',
        process_name: editingRecord.process_name || '',
        tool_jig_name: editingRecord.tool_jig_name || '',
        tool_code: editingRecord.tool_code || '',
        qty:
          editingRecord.qty !== undefined && editingRecord.qty !== null
            ? String(editingRecord.qty)
            : '',
        spare_qty:
          editingRecord.spare_qty !== undefined && editingRecord.spare_qty !== null
            ? String(editingRecord.spare_qty)
            : '',
        life_value: parsedLife.life_value,
        life_unit: parsedLife.life_unit,
        photo_url: editingRecord.photo_url || '',
        photo_path: editingRecord.photo_path || '',
      });
      setPreviewUrl(editingRecord.photo_url || '');
      setSelectedFile(null);
    } else {
      setForm(getInitialForm(defaultUnit));
      setPreviewUrl('');
      setSelectedFile(null);
    }
  }, [editingRecord, defaultUnit, lifeUnitOptions]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleFieldChange(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleClearForm() {
    const result = await Swal.fire({
      title: 'ยืนยันการล้างฟอร์ม?',
      text: 'ข้อมูลและรูปที่กรอกไว้ในฟอร์มจะถูกล้างทั้งหมด',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'ล้างฟอร์ม',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#0f172a',
      cancelButtonColor: '#64748b',
    });

    if (!result.isConfirmed) return;

    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setForm(getInitialForm(defaultUnit));
    setSelectedFile(null);
    setPreviewUrl('');

    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'info',
      title: 'ล้างฟอร์มเรียบร้อยแล้ว',
      showConfirmButton: false,
      timer: 1500,
    });
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      validateImageFile(file);
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    } catch (err) {
      e.target.value = '';
      Swal.fire({
        icon: 'warning',
        title: 'ไฟล์รูปไม่ถูกต้อง',
        text: err.message || 'กรุณาเลือกไฟล์รูปภาพที่ถูกต้อง',
        confirmButtonColor: '#0f172a',
      });
    }
  }

  async function handleRemovePhoto() {
    const result = await Swal.fire({
      title: 'ลบรูปภาพ?',
      text: 'ต้องการนำรูปภาพออกจากฟอร์มนี้ใช่หรือไม่',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ลบรูป',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#64748b',
    });

    if (!result.isConfirmed) return;

    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl('');
    setForm((prev) => ({ ...prev, photo_url: '', photo_path: '' }));
  }

  function validateForm() {
    if (!form.production_line.trim()) return 'กรุณาเลือก Production line';
    if (!form.process_name.trim()) return 'กรุณาเลือก Process name';
    if (!form.tool_jig_name.trim()) return 'กรุณากรอก Tool/Jig name';
    if (!form.tool_code.trim()) return 'กรุณากรอก Tool Code';
    if (form.qty === '' || Number(form.qty) < 0 || Number.isNaN(Number(form.qty))) {
      return "กรุณาระบุ Q'ty ให้ถูกต้อง";
    }
    if (
      form.spare_qty === '' ||
      Number(form.spare_qty) < 0 ||
      Number.isNaN(Number(form.spare_qty))
    ) {
      return "กรุณาระบุ Spare Q'ty ให้ถูกต้อง";
    }
    if (
      form.life_value === '' ||
      Number(form.life_value) <= 0 ||
      Number.isNaN(Number(form.life_value))
    ) {
      return 'กรุณากรอก Life เป็นตัวเลขที่มากกว่า 0';
    }
    if (!form.life_unit.trim()) return 'กรุณาเลือกหน่วยของ Life';
    return '';
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const validationError = validateForm();
    if (validationError) {
      await Swal.fire({
        icon: 'warning',
        title: 'ตรวจสอบข้อมูล',
        text: validationError,
        confirmButtonColor: '#0f172a',
      });
      return;
    }

    const lifeValueNum = Number(form.life_value);
    const lifeUnitClean = form.life_unit.trim();
    const formattedLife = `${lifeValueNum} ${lifeUnitClean}`;

    const confirmRes = await Swal.fire({
      title: editingRecord ? 'ยืนยันการอัปเดตข้อมูล?' : 'ยืนยันการบันทึกข้อมูล?',
      html: `
        <div style="text-align:left;font-size:14px;line-height:1.7">
          <div><b>Production line:</b> ${form.production_line}</div>
          <div><b>Process name:</b> ${form.process_name}</div>
          <div><b>Tool/Jig name:</b> ${form.tool_jig_name}</div>
          <div><b>Tool Code:</b> ${form.tool_code}</div>
          <div><b>Q'ty / Spare Q'ty:</b> ${Number(form.qty)} / ${Number(form.spare_qty)}</div>
          <div><b>Life:</b> ${formattedLife}</div>
        </div>
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: editingRecord ? 'อัปเดตข้อมูล' : 'บันทึกข้อมูล',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#0f172a',
      cancelButtonColor: '#64748b',
    });

    if (!confirmRes.isConfirmed) return;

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
        production_line: form.production_line.trim(),
        process_name: form.process_name.trim(),
        tool_jig_name: form.tool_jig_name.trim(),
        tool_code: form.tool_code.trim(),
        qty: Number(form.qty),
        spare_qty: Number(form.spare_qty),
        life: formattedLife,
        photo_url: nextPhotoUrl || null,
        photo_path: nextPhotoPath || null,
      };

      if (editingRecord) {
        await updateToolJigRecord(editingRecord.id, payload);
      } else {
        await createToolJigRecord(payload, userId);
      }

      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      setForm(getInitialForm(defaultUnit));
      setSelectedFile(null);
      setPreviewUrl('');

      if (onSaved) await onSaved();

      await Swal.fire({
        icon: 'success',
        title: editingRecord ? 'อัปเดตข้อมูลสำเร็จ' : 'บันทึกข้อมูลสำเร็จ',
        confirmButtonColor: '#0f172a',
        timer: 1800,
      });
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: err.message || 'บันทึกข้อมูลไม่สำเร็จ',
        confirmButtonColor: '#0f172a',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="w-full bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
        <h2 className="text-base sm:text-lg font-semibold text-slate-900">
          {editingRecord ? 'แก้ไขข้อมูล Tool / Jig' : 'บันทึกข้อมูล Tool / Jig'}
        </h2>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleClearForm}
            disabled={submitting}
            className="text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2 disabled:opacity-50"
          >
            ล้างฟอร์ม
          </button>
          {editingRecord && (
            <button
              type="button"
              onClick={onCancelEdit}
              disabled={submitting}
              className="text-xs sm:text-sm font-medium text-slate-500 hover:text-slate-800 disabled:opacity-50"
            >
              ยกเลิกการแก้ไข
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <DropdownField
            label="Production line"
            value={form.production_line}
            options={lineOptions}
            onChange={(val) => handleFieldChange('production_line', val)}
          />

          <DropdownField
            label="Process name"
            value={form.process_name}
            options={processOptions}
            onChange={(val) => handleFieldChange('process_name', val)}
          />

          <TextInputField
            label="Tool/Jig name"
            value={form.tool_jig_name}
            placeholder="เช่น Bending Jig, Test Fixture"
            onChange={(val) => handleFieldChange('tool_jig_name', val)}
          />

          <TextInputField
            label="Tool Code"
            value={form.tool_code}
            placeholder="เช่น TJ-001"
            onChange={(val) => handleFieldChange('tool_code', val)}
          />

          <TextInputField
            label="Q'ty"
            type="number"
            min="0"
            step="1"
            value={form.qty}
            placeholder="0"
            onChange={(val) => handleFieldChange('qty', val)}
          />

          <TextInputField
            label="Spare Q'ty"
            type="number"
            min="0"
            step="1"
            value={form.spare_qty}
            placeholder="0"
            onChange={(val) => handleFieldChange('spare_qty', val)}
          />

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-slate-700 mb-1">Life</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="number"
                min="1"
                step="any"
                value={form.life_value}
                placeholder="กรอกตัวเลข เช่น 100000"
                onChange={(e) => handleFieldChange('life_value', e.target.value)}
                className="sm:col-span-2 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
              <select
                value={form.life_unit}
                onChange={(e) => handleFieldChange('life_unit', e.target.value)}
                className="sm:col-span-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option value="">-- เลือกหน่วย Life --</option>
                {lifeUnitDropdownOptions.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <label className="block text-sm font-medium text-slate-700 mb-2">
            ถ่ายรูปหรือโหลดรูป (Camera / Upload)
          </label>

          <div className="flex flex-col sm:flex-row flex-wrap gap-2.5">
            <label className="cursor-pointer inline-flex items-center justify-center rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition">
              ถ่ายรูปด้วยกล้อง
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <label className="cursor-pointer inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition">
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
                className="inline-flex items-center justify-center rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 hover:bg-red-100 transition"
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
                className="h-44 w-full sm:w-64 object-cover rounded-xl border border-slate-200"
              />
            </div>
          )}
        </div>

        <div className="pt-2 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleClearForm}
            disabled={submitting}
            className="w-full sm:w-auto rounded-xl border border-slate-300 bg-white text-slate-700 px-4 py-2.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 transition"
          >
            ล้างฟอร์ม
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto rounded-xl bg-slate-900 text-white px-6 py-2.5 text-sm font-medium hover:bg-slate-800 disabled:opacity-50 transition"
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

function TextInputField({
  label,
  value,
  onChange,
  type = 'text',
  placeholder = '',
  min,
  step,
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        min={min}
        step={step}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
      />
    </div>
  );
}