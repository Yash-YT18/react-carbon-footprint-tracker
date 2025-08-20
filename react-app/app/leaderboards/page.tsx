import dynamic from 'next/dynamic';

const LeaderboardsClient = dynamic(() => import('../../components/LeaderboardsClient'), { ssr: false });

export default function LeaderboardsPage() {
  return (
    <div className="container">
      <LeaderboardsClient />
    </div>
  );
}