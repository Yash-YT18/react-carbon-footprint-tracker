import dynamic from 'next/dynamic';

const HistoryTable = dynamic(() => import('../../components/HistoryTable'), { ssr: false });
const Exports = dynamic(() => import('../../components/Exports'), { ssr: false });

export default function ReportsPage() {
  return (
    <div className="container">
      <div className="card">
        <h2>📊 Emission History</h2>
        <HistoryTable />
        <div className="spacer" />
        <Exports />
      </div>
    </div>
  );
}