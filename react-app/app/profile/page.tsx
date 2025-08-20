import dynamic from 'next/dynamic';

const HistoryTable = dynamic(() => import('../../components/HistoryTable'), { ssr: false });
const MonthlyChart = dynamic(() => import('../../components/MonthlyChart'), { ssr: false });

export default function ProfilePage() {
  return (
    <div className="container">
      <div className="card">
        <h2>📈 Emission History</h2>
        <MonthlyChart />
      </div>
      <div className="card">
        <h2>📊 Activity Log</h2>
        <HistoryTable />
      </div>
    </div>
  );
}