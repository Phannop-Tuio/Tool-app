import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
import {
  createMasterOption,
  fetchAllMasterOptions,
  toggleMasterOptionActive,
  updateMasterOption,
} from '../services/optionService';

const CATEGORY_LABELS = {
  production_line: 'Production line',
  process_name: 'Process name',
  life: 'Life (หน่วย)',
};

const CATEGORIES = ['production_line', 'process_name', 'life'];

export default function AdminOptionManager({ onUpdated }) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [filterCategory, setFilterCategory] = useState('all');
  const [searchText, setSearchText] = useState('');

  const [newCategory, setNewCategory] = useState('production_line');
  const [newLabel, setNewLabel] = useState('');
  const [newSortOrder, setNewSortOrder] = useState('0');

  const loadOptions = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await fetchAllMasterOptions();
      setOptions(rows);
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'โหลดตัวเลือกไม่สำเร็จ',
        text: err.message || 'ไม่สามารถดึงข้อมูล master_options ได้',
        confirmButtonColor: '#0f172a',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  const filteredOptions = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return options.filter((item) => {
      const matchCat = filterCategory === 'all' || item.category === filterCategory;
      const matchSearch =
        !q ||
        String(item.label || '').toLowerCase().includes(q) ||
        String(item.category || '').toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [options, filterCategory, searchText]);

  async function handleAddOption(e) {
    e.preventDefault();
    const trimmedLabel = newLabel.trim();

    if (!trimmedLabel) {
      await Swal.fire({
        icon: 'warning',
        title: 'กรุณากรอกชื่อตัวเลือก',
        text: 'ต้องระบุข้อความของตัวเลือกก่อนบันทึก',
        confirmButtonColor: '#0f172a',
      });
      return;
    }

    setSubmitting(true);
    try {
      await createMasterOption({
        category: newCategory,
        label: trimmedLabel,
        sort_order: Number(newSortOrder || 0),
      });

      setNewLabel('');
      setNewSortOrder('0');
      await loadOptions();
      if (onUpdated) await onUpdated();

      await Swal.fire({
        icon: 'success',
        title: 'เพิ่มตัวเลือกสำเร็จ',
        text: `เพิ่ม "${trimmedLabel}" ในหมวด ${CATEGORY_LABELS[newCategory] || newCategory} แล้ว`,
        confirmButtonColor: '#0f172a',
        timer: 1600,
      });
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'เพิ่มตัวเลือกไม่สำเร็จ',
        text: err.message || 'เกิดข้อผิดพลาด',
        confirmButtonColor: '#0f172a',
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleActive(item) {
    const nextActive = !item.is_active;
    const confirmRes = await Swal.fire({
      title: nextActive ? 'เปิดใช้งานตัวเลือกนี้?' : 'ปิดใช้งานตัวเลือกนี้?',
      html: `
        <div style="font-size:14px;line-height:1.6">
          <div><b>หมวด:</b> ${CATEGORY_LABELS[item.category] || item.category}</div>
          <div><b>ตัวเลือก:</b> ${item.label}</div>
        </div>
      `,
      icon: nextActive ? 'question' : 'warning',
      showCancelButton: true,
      confirmButtonText: nextActive ? 'เปิดใช้งาน' : 'ปิดใช้งาน',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: nextActive ? '#0f172a' : '#dc2626',
      cancelButtonColor: '#64748b',
    });

    if (!confirmRes.isConfirmed) return;

    try {
      await toggleMasterOptionActive(item.id, nextActive);
      await loadOptions();
      if (onUpdated) await onUpdated();

      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: nextActive ? 'เปิดใช้งานตัวเลือกแล้ว' : 'ปิดใช้งานตัวเลือกแล้ว',
        showConfirmButton: false,
        timer: 1500,
      });
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'เปลี่ยนสถานะไม่สำเร็จ',
        text: err.message || 'เกิดข้อผิดพลาด',
        confirmButtonColor: '#0f172a',
      });
    }
  }

  async function handleEditOption(item) {
    const result = await Swal.fire({
      title: 'แก้ไขตัวเลือก',
      html: `
        <div style="display:flex;flex-direction:column;gap:10px;text-align:left;margin-top:8px">
          <label style="font-size:13px;font-weight:600;color:#334155">ชื่อตัวเลือก</label>
          <input id="swal-opt-label" class="swal2-input" style="margin:0;width:100%" value="${String(item.label).replace(/"/g, '&quot;')}" />
          <label style="font-size:13px;font-weight:600;color:#334155">ลำดับการเรียง (Sort Order)</label>
          <input id="swal-opt-sort" type="number" class="swal2-input" style="margin:0;width:100%" value="${item.sort_order ?? 0}" />
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'บันทึกการแก้ไข',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#0f172a',
      cancelButtonColor: '#64748b',
      preConfirm: () => {
        const labelVal = document.getElementById('swal-opt-label')?.value?.trim() || '';
        const sortVal = document.getElementById('swal-opt-sort')?.value ?? '0';
        if (!labelVal) {
          Swal.showValidationMessage('กรุณากรอกชื่อตัวเลือก');
          return false;
        }
        return { label: labelVal, sort_order: Number(sortVal) };
      },
    });

    if (!result.isConfirmed || !result.value) return;

    try {
      await updateMasterOption(item.id, result.value);
      await loadOptions();
      if (onUpdated) await onUpdated();

      await Swal.fire({
        icon: 'success',
        title: 'แก้ไขตัวเลือกสำเร็จ',
        confirmButtonColor: '#0f172a',
        timer: 1500,
      });
    } catch (err) {
      await Swal.fire({
        icon: 'error',
        title: 'แก้ไขตัวเลือกไม่สำเร็จ',
        text: err.message || 'เกิดข้อผิดพลาด',
        confirmButtonColor: '#0f172a',
      });
    }
  }

  return (
    <section className="w-full bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-slate-900">
            จัดการตัวเลือก Dropdown (Admin)
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            เพิ่ม แก้ไขลำดับ หรือเปิด-ปิดตัวเลือกของ Production line, Process name และหน่วย Life
          </p>
        </div>
        <button
          type="button"
          onClick={loadOptions}
          disabled={loading}
          className="self-start sm:self-auto rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition"
        >
          {loading ? 'กำลังโหลด...' : 'รีเฟรชตัวเลือก'}
        </button>
      </div>

      <form
        onSubmit={handleAddOption}
        className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
      >
        <div className="sm:col-span-3">
          <label className="block text-xs font-medium text-slate-700 mb-1">หมวดหมู่</label>
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-5">
          <label className="block text-xs font-medium text-slate-700 mb-1">ชื่อตัวเลือก</label>
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="เช่น Line 3, Laser Marking, shots"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-slate-700 mb-1">ลำดับ</label>
          <input
            type="number"
            step="1"
            value={newSortOrder}
            onChange={(e) => setNewSortOrder(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>

        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-slate-900 text-white px-4 py-2 text-sm font-medium hover:bg-slate-800 disabled:opacity-50 transition"
          >
            {submitting ? 'กำลังเพิ่ม...' : '+ เพิ่ม'}
          </button>
        </div>
      </form>

      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setFilterCategory('all')}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
              filterCategory === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            ทั้งหมด ({options.length})
          </button>
          {CATEGORIES.map((cat) => {
            const count = options.filter((o) => o.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                  filterCategory === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {CATEGORY_LABELS[cat]} ({count})
              </button>
            );
          })}
        </div>

        <input
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="ค้นหาตัวเลือก..."
          className="w-full sm:w-60 rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
        />
      </div>

      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3">หมวดหมู่</th>
              <th className="px-4 py-3">ชื่อตัวเลือก</th>
              <th className="px-4 py-3">ลำดับ</th>
              <th className="px-4 py-3">สถานะ</th>
              <th className="px-4 py-3 text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {filteredOptions.length === 0 ? (
              <tr>
                <td colSpan="5" className="px-4 py-6 text-center text-sm text-slate-500">
                  {loading ? 'กำลังโหลดข้อมูล...' : 'ไม่พบข้อมูลตัวเลือก'}
                </td>
              </tr>
            ) : (
              filteredOptions.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 whitespace-nowrap text-slate-700 font-medium">
                    {CATEGORY_LABELS[item.category] || item.category}
                  </td>
                  <td className="px-4 py-3 text-slate-900 font-medium">{item.label}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600">{item.sort_order}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        item.is_active
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {item.is_active ? 'ใช้งานอยู่' : 'ปิดใช้งาน'}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => handleEditOption(item)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                    >
                      แก้ไข
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(item)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        item.is_active
                          ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                          : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {item.is_active ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}