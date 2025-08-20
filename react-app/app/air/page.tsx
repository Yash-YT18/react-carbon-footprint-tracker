import dynamic from 'next/dynamic';

const AQIClient = dynamic(() => import('../../components/AQIClient'), { ssr: false });

export default function AirPage() {
  return (
    <div>
      <AQIClient />
    </div>
  );
}