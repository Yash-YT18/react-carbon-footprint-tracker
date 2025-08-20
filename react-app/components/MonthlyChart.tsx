"use client";
import { useEffect, useRef, useState } from 'react';
import type { CarbonRow } from '../lib/data';

export default function MonthlyChart() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rows, setRows] = useState<CarbonRow[]>([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const mod = await import('../lib/data');
      const data = await mod.fetchHistory(500);
      if (!mounted) return;
      setRows(data);
      const monthly = mod.aggregateMonthly(data);
      const ctx = canvasRef.current?.getContext('2d');
      if (!ctx) return;
      const { Chart } = await import('chart.js/auto');
      new Chart(ctx, {
        type: 'bar',
        data: {
          labels: monthly.map(m=>m.month),
          datasets: [{ label: 'Total CO₂ (kg)', data: monthly.map(m=>m.total), backgroundColor: 'rgba(34,197,94,0.4)', borderColor: 'rgba(34,197,94,1)', borderWidth: 1 }]
        },
        options: { responsive: true, plugins: { legend: { display: true } } }
      });
    })();
    return () => { mounted = false; };
  }, []);

  return (
    <div style={{ height: 300, position: 'relative' }}>
      <canvas ref={canvasRef} />
    </div>
  );
}