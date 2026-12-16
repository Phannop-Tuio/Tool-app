import React, { useMemo } from 'react';

export default function DashboardSummary({ records = [] }) {
  const stats = useMemo(() => {
    const totalItems = records.length;
    const totalQty = records.reduce((sum, r) => sum + Number(r.qty || 0), 0);
    const totalSpareQty = records.reduce((sum, r) => sum + Number(r.spare_qty || 0), 0);
    const uniqueLines = new Set(records.map((r) => r.production_line).filter(Boolean)).size;

    return {
      totalItems,
      totalQty,
      totalSpareQty,
      uniqueLines,
    };
  }, [records]);

  const cards = [
    { label: 'จำนวนรายการ Tool / Jig', value: stats.totalItems.toLocaleString() },
    { label: "รวม Q'ty ทั้งหมด", value: stats.totalQty.toLocaleString() },
    { label: "รวม Spare Q'ty ทั้งหมด", value: stats.totalSpareQty.toLocaleString() },
    { label: 'จำนวน Production Line', value: stats.uniqueLines.toLocaleString() },
  ];

  return (
    <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm"
        >
          <p className="text-xs font-medium text-slate-500">{card.label}</p>
          <p className="text-2xl font-bold text-slate-900 mt-1.5">{card.value}</p>
        </div>
      ))}
    </section>
  );
}