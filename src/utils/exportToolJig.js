import * as XLSX from 'xlsx';

function formatRows(records) {
  return records.map((item, index) => ({
    'No.': index + 1,
    'Production line': item.production_line || '',
    'Process name': item.process_name || '',
    'Tool/Jig name': item.tool_jig_name || '',
    'Tool Code': item.tool_code || '',
    "Q'ty": Number(item.qty) || 0,
    "Spare Q'ty": Number(item.spare_qty) || 0,
    Life: item.life || '',
    'Photo URL': item.photo_url || '',
    'Created At': item.created_at
      ? new Date(item.created_at).toLocaleString('th-TH')
      : '',
  }));
}

function getTimestampSuffix() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${yyyy}${mm}${dd}-${hh}${min}`;
}

export function exportToolJigToCSV(records) {
  if (!records || records.length === 0) return;

  const rows = formatRows(records);
  const headers = Object.keys(rows[0]);

  const escapeCsvCell = (value) => {
    const str = String(value ?? '');
    if (str.includes('"') || str.includes(',') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => headers.map((h) => escapeCsvCell(row[h])).join(',')),
  ];

  // เพิ่ม \uFEFF (UTF-8 BOM) เพื่อให้เปิดภาษาไทยใน Microsoft Excel ได้ถูกต้องไม่เพี้ยน
  const csvContent = '\uFEFF' + csvLines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `tool-jig-export-${getTimestampSuffix()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToolJigToExcel(records) {
  if (!records || records.length === 0) return;

  const rows = formatRows(records);
  const worksheet = XLSX.utils.json_to_sheet(rows);

  // ปรับความกว้างคอลัมน์อัตโนมัติให้อ่านง่าย
  worksheet['!cols'] = [
    { wch: 6 },  // No.
    { wch: 18 }, // Production line
    { wch: 18 }, // Process name
    { wch: 24 }, // Tool/Jig name
    { wch: 16 }, // Tool Code
    { wch: 10 }, // Q'ty
    { wch: 12 }, // Spare Q'ty
    { wch: 14 }, // Life
    { wch: 36 }, // Photo URL
    { wch: 20 }, // Created At
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Tool_Jig_List');
  XLSX.writeFile(workbook, `tool-jig-export-${getTimestampSuffix()}.xlsx`);
}