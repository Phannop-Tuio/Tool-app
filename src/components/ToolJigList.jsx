import React, { useMemo, useState } from 'react';
import Swal from 'sweetalert2';

export default function ToolJigList({ records = [], loading = false, onEdit, onDelete }) {
  const [keyword, setKeyword] = useState('');
  const [lineFilter, setLineFilter] = useState('all');

  const lines = useMemo(() => {
    return Array.from(new Set(records.map((r) => r.production_line).filter(Boolean)));
  }, [records]);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return records.filter((item) => {
      const matchLine = lineFilter === 'all' || item.production_line === lineFilter;
      const matchKeyword =
        !q ||
        String(item.tool_jig_name || '').toLowerCase().includes(q) ||
        String(item.tool_code || '').toLowerCase().includes(q) ||
        String(item.process_name || '').toLowerCase().includes(q) ||
        String(item.production_line || '').toLowerCase().includes(q);
      return matchLine && matchKeyword;
    });
  }, [records, keyword, lineFilter]);

  function handlePreviewPhoto(item) {
    if (!item.photo_url) return;
    Swal.fire({
      title: `${item.tool_jig_name} (${item.tool_code})`,
      imageUrl: item.photo_url,
      imageAlt: item.tool_jig_name,
      confirmButtonText: 'ปิด',
      confirmButtonColor: '#0f172a',
    });
  }

  return (
    <section className="w-full bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-slate-900">
            รายการข้อมูล Tool / Jig ({filtered.length})
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            ค้นหา กรองตาม Line หรือกดแก้ไข/ลบรายการได้ทันที
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <select
            value={lineFilter}
            onChange={(e) => setLineFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
          >
            <option value="all">ทุก Production line</option>
            {lines.map((line) => (
              <option key={line} value={line}>
                {line}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="ค้นหาชื่อ, Code, Process..."
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
          />
        </div>
      </div>

      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-4 py-3">รูปภาพ</th>
              <th className="px-4 py-3">Production line</th>
              <th className="px-4 py-3">Process name</th>
              <th className="px-4 py-3">Tool/Jig name</th>
              <th className="px-4 py-3">Tool Code</th>
              <th className="px-4 py-3">Q'ty</th>
              <th className="px-4 py-3">Spare Q'ty</th>
              <th className="px-4 py-3">Life</th>
              <th className="px-4 py-3 text-right">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan="9" className="px-4 py-8 text-center text-sm text-slate-500">
                  {loading ? 'กำลังโหลดข้อมูล...' : 'ไม่พบข้อมูล Tool / Jig'}
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 whitespace-nowrap">
                    {item.photo_url ? (
                      <button
                        type="button"
                        onClick={() => handlePreviewPhoto(item)}
                        className="block rounded-lg overflow-hidden border border-slate-200 hover:opacity-90"
                      >
                        <img
                          src={item.photo_url}
                          alt={item.tool_jig_name}
                          className="h-11 w-14 object-cover"
                        />
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">ไม่มีรูป</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-700">{item.production_line}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-700">{item.process_name}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{item.tool_jig_name}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-700">{item.tool_code}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-700">
                    {Number(item.qty || 0).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-700">
                    {Number(item.spare_qty || 0).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-700">{item.life}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => onEdit && onEdit(item)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                    >
                      แก้ไข
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete && onDelete(item)}
                      className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-100 transition"
                    >
                      ลบ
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