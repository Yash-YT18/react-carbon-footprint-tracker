"use client";
import { useEffect, useState } from 'react';
import type { CarbonRow } from '../lib/data';

export default function HistoryTable() {
  const [rows, setRows] = useState<CarbonRow[]>([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const mod = await import('../lib/data');
      const data = await mod.fetchHistory(200);
      if (mounted) setRows(data);
    })();
    return () => { mounted = false; };
  }, []);

  return (
    <div className="table-wrap">
      <table aria-label="History">
        <thead>
          <tr>
            <th>Date</th>
            <th>Travel CO₂</th>
            <th>Electricity CO₂</th>
            <th>Food CO₂</th>
            <th>Total CO₂</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id || r.created_at || i}>
              <td>{new Date(r.created_at || Date.now()).toLocaleString()}</td>
              <td>{r.travel_co2}</td>
              <td>{r.electricity_co2}</td>
              <td>{r.food_co2}</td>
              <td>{r.total_co2}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr><td colSpan={5} className="muted">No records yet. Calculate to add your first entry.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}