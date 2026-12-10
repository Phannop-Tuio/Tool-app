import React, { useMemo, useState } from 'react';
import { exportToolJigToCSV, exportToolJigToExcel } from '../utils/exportToolJig';

export default function ToolJigList({
  records,
  loading,
  currentUserId,
  isAdmin,
  onEdit,
  onDelete,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLine, setSelectedLine] = useState('');
  const [selectedProcess, setSelectedProcess] = useState('');
  const [onlyAlerts, setOnlyAlerts] = useState(false);

  const filterOptions = useMemo(() => {
    const lines = new Set();
    const processes = new Set();

    for (const item of records) {
      if (item.production_line) lines.add(item.production_line);
      if (!selectedLine || item.production_line === selectedLine) {
        if (item.process_name) processes.add(item.process_name);
      }
    }

    return {
      lines: Array.from(lines).sort(),
      processes: Array.from(processes).sort(),
    };
  }, [records, selectedLine]);

  const filteredRecords = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    return records.filter((item) => {
      if (selectedLine && item.production_line !== selectedLine) {
        return false;
      }
      if (selectedProcess && item.process_name !== selectedProcess) {
        return false;
      }
      if (onlyAlerts) {
        const isLowSpare = Number(item.spare_qty) <= 1;
        const lifeNum = Number(
          String(item.life || '')
            .replace(/,/g, '')
            .match(/-?\d+(\.\d+)?/)?.[0]
        );
        const isLowLife = !Number.isNaN(lifeNum) && lifeNum <= 1000;
        if (!isLowSpare && !isLowLife) return false;
      }
      if (keyword) {
        const searchable = [
          item.tool_code,
          item.tool_jig_name,
          item.production_line,
          item.process_name,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        if (!searchable.includes(keyword)) return false;
      }
      return true;
    });
  }, [records, searchQuery, selectedLine, selectedProcess, onlyAlerts]);

  const hasActiveFilter = Boolean(
    searchQuery.trim() || selectedLine || selectedProcess || onlyAlerts
  );

  function handleResetFilters() {
    setSearchQuery('');
    setSelectedLine('');
    setSelectedProcess('');
    setOnlyAlerts(false);
  }

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-sm text-slate-500">
        กำลังโหลดรายการข้อมูล Tool / Jig...
      </div>
    );
  }

  if (!records.length) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
        <p className="text-sm font-medium text-slate-700">ยังไม่มีข้อมูล Tool / Jig</p>
        <p className="text-xs text-slate-400 mt-1">
          เริ่มต้นสร้างรายการแรกจากฟอร์มด้านบนได้เลยครับ
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-4">
      {/* Header + ปุ่ม Export CSV / Excel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-3">
          <h2 className="text-base sm:text-lg font-semibold text-slate-900">
            รายการ Tool / Jig ({filteredRecords.length}
            {hasActiveFilter ? ` / ${records.length}` : ''})
          </h2>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2"
            >
              ล้างตัวกรอง
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={filteredRecords.length === 0}
            onClick={() => exportToolJigToCSV(filteredRecords)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition"
          >
            Export CSV
          </button>

          <button
            type="button"
            disabled={filteredRecords.length === 0}
            onClick={() => exportToolJigToExcel(filteredRecords)}
            className="rounded-xl bg-emerald-600 text-white px-3 py-1.5 text-xs font-medium hover:bg-emerald-700 disabled:opacity-40 transition"
          >
            Export Excel (.xlsx)
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              ค้นหา Tool Code / ชื่อ
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="พิมพ์ Tool Code หรือชื่อ Tool/Jig..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Production line
            </label>
            <select
              value={selectedLine}
              onChange={(e) => {
                setSelectedLine(e.target.value);
                setSelectedProcess('');
              }}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              <option value="">ทุก Production line</option>
              {filterOptions.lines.map((line) => (
                <option key={line} value={line}>
                  {line}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Process name
            </label>
            <select
              value={selectedProcess}
              onChange={(e) => setSelectedProcess(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
            >
              <option value="">ทุก Process name</option>
              {filterOptions.processes.map((proc) => (
                <option key={proc} value={proc}>
                  {proc}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => setOnlyAlerts((prev) => !prev)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition ${
              onlyAlerts
                ? 'bg-amber-100 border-amber-300 text-amber-900'
                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            {onlyAlerts
              ? '✓ แสดงเฉพาะรายการแจ้งเตือน Spare/Life'
              : 'แสดงเฉพาะรายการแจ้งเตือน Spare/Life'}
          </button>
        </div>
      </div>

      {/* Empty State / Card Grid */}
      {!filteredRecords.length ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
          <p className="text-sm font-medium text-slate-700">
            ไม่พบรายการ Tool / Jig ที่ตรงกับเงื่อนไขการค้นหา
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center rounded-xl border border-slate-300 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            ล้างตัวกรองเพื่อดูทั้งหมด
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRecords.map((item) => {
            const canModify = isAdmin || item.created_by === currentUserId;

            return (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  {item.photo_url && (
                    <img
                      src={item.photo_url}
                      alt={item.tool_jig_name}
                      className="w-full h-36 object-cover rounded-xl border border-slate-100"
                    />
                  )}

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-slate-400">
                        {item.production_line} · {item.process_name}
                      </p>
                      <h3 className="text-sm font-semibold text-slate-900 mt-0.5">
                        {item.tool_jig_name}
                      </h3>
                    </div>
                    <span className="shrink-0 rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
                      {item.tool_code}
                    </span>
                  </div>

                  <dl className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs">
                    <div>
                      <dt className="text-slate-400">Q&apos;ty</dt>
                      <dd className="font-semibold text-slate-800 mt-0.5">{item.qty}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Spare Q&apos;ty</dt>
                      <dd className="font-semibold text-slate-800 mt-0.5">{item.spare_qty}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Life</dt>
                      <dd className="font-semibold text-slate-800 mt-0.5 truncate">{item.life}</dd>
                    </div>
                  </dl>
                </div>

                {canModify && (
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                    >
                      แก้ไข
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 transition"
                    >
                      ลบ
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}