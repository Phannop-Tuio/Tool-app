import React, { useMemo } from 'react';

const LOW_SPARE_THRESHOLD = 1;
const LOW_LIFE_THRESHOLD = 1000;

function checkLifeAlert(lifeValue) {
  if (lifeValue === null || lifeValue === undefined) return false;
  const raw = String(lifeValue).trim();
  if (!raw) return false;

  const lower = raw.toLowerCase();
  if (
    lower.includes('expired') ||
    lower.includes('due') ||
    lower.includes('low') ||
    lower.includes('ใกล้หมด') ||
    lower.includes('ครบกำหนด') ||
    lower.includes('หมดอายุ')
  ) {
    return true;
  }

  const numericMatch = raw.replace(/,/g, '').match(/-?\d+(\.\d+)?/);
  if (numericMatch) {
    const num = Number(numericMatch[0]);
    if (!Number.isNaN(num) && num <= LOW_LIFE_THRESHOLD) {
      return true;
    }
  }

  return false;
}

export default function DashboardSummary({ records = [], loading = false }) {
  const summary = useMemo(() => {
    let totalQty = 0;
    let totalSpareQty = 0;
    const alerts = [];

    for (const item of records) {
      const qty = Number(item.qty) || 0;
      const spareQty = Number(item.spare_qty) || 0;
      totalQty += qty;
      totalSpareQty += spareQty;

      const isLowSpare = spareQty <= LOW_SPARE_THRESHOLD;
      const isLowLife = checkLifeAlert(item.life);

      if (isLowSpare || isLowLife) {
        const reasons = [];
        if (isLowSpare) reasons.push(`Spare Q'ty เหลือ ${spareQty}`);
        if (isLowLife) reasons.push(`Life: ${item.life}`);

        alerts.push({
          id: item.id,
          toolCode: item.tool_code,
          toolJigName: item.tool_jig_name,
          productionLine: item.production_line,
          processName: item.process_name,
          reasons,
        });
      }
    }

    return {
      totalRecords: records.length,
      totalQty,
      totalSpareQty,
      alertCount: alerts.length,
      alerts,
    };
  }, [records]);

  if (loading) {
    return (
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-24 rounded-2xl bg-white border border-slate-200 p-4 animate-pulse"
          />
        ))}
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-base sm:text-lg font-semibold text-slate-900">
          Dashboard สรุปภาพรวม
        </h2>
        <span className="text-xs text-slate-400">
          เกณฑ์แจ้งเตือน: Spare &le; {LOW_SPARE_THRESHOLD} / Life &le; {LOW_LIFE_THRESHOLD}
        </span>
      </div>

      {/* KPI Cards (Mobile-first 2 cols -> Desktop 4 cols) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">รายการ Tool / Jig ทั้งหมด</p>
          <p className="text-2xl font-semibold text-slate-900 mt-1">
            {summary.totalRecords.toLocaleString()}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">รวม Q&apos;ty ใช้งาน</p>
          <p className="text-2xl font-semibold text-slate-900 mt-1">
            {summary.totalQty.toLocaleString()}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">รวม Spare Q&apos;ty</p>
          <p className="text-2xl font-semibold text-slate-900 mt-1">
            {summary.totalSpareQty.toLocaleString()}
          </p>
        </div>

        <div
          className={`rounded-2xl p-4 shadow-sm border ${
            summary.alertCount > 0
              ? 'bg-amber-50 border-amber-200'
              : 'bg-white border-slate-200'
          }`}
        >
          <p className="text-xs font-medium text-amber-800">รายการแจ้งเตือน Spare/Life</p>
          <p className="text-2xl font-semibold text-amber-900 mt-1">
            {summary.alertCount.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Alert Panel */}
      {summary.alerts.length > 0 && (
        <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-amber-900">
              แจ้งเตือนรายการที่ต้องตรวจสอบ ({summary.alerts.length})
            </h3>
          </div>

          <div className="space-y-2">
            {summary.alerts.map((alert) => (
              <div
                key={alert.id}
                className="bg-white border border-amber-200/80 rounded-xl px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {alert.toolJigName}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      ({alert.toolCode})
                    </span>
                  </p>
                  <p className="text-xs text-slate-500">
                    {alert.productionLine} · {alert.processName}
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {alert.reasons.map((reason) => (
                    <span
                      key={reason}
                      className="inline-flex items-center rounded-lg bg-amber-100 text-amber-900 px-2.5 py-1 text-xs font-medium"
                    >
                      {reason}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}