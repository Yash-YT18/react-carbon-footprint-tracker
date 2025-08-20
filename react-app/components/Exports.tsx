"use client";
import { useEffect, useState } from 'react';
import type { CarbonRow } from '../lib/data';

export default function Exports() {
  const [rows, setRows] = useState<CarbonRow[]>([]);

  useEffect(() => {
    (async () => {
      const mod = await import('../lib/data');
      const data = await mod.fetchHistory(500);
      setRows(data);
    })();
  }, []);

  const downloadPDF = async () => {
    const { jsPDF } = await import('jspdf');
    await import('jspdf-autotable');
    const doc = new jsPDF();
    doc.text('Emission History', 14, 16);
    // @ts-ignore
    (doc as any).autoTable({
      head: [['Date','Travel','Electricity','Food','Total']],
      body: rows.map(r => [new Date(r.created_at || Date.now()).toLocaleString(), r.travel_co2, r.electricity_co2, r.food_co2, r.total_co2])
    });
    doc.save('history.pdf');
  };

  const downloadExcel = async () => {
    const XLSX = await import('xlsx');
    const ws = XLSX.utils.json_to_sheet(rows.map(r => ({
      date: new Date(r.created_at || Date.now()).toLocaleString(),
      travel: r.travel_co2,
      electricity: r.electricity_co2,
      food: r.food_co2,
      total: r.total_co2,
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'History');
    XLSX.writeFile(wb, 'history.xlsx');
  };

  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <button className="btn" onClick={downloadPDF}>📄 Download PDF</button>
      <button className="btn btn-outline" onClick={downloadExcel}>📊 Download Excel</button>
    </div>
  );
}