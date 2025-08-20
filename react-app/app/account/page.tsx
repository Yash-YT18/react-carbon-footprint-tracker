import dynamic from 'next/dynamic';
const AccountClient = dynamic(() => import('../../components/AccountClient'), { ssr: false });

export default function AccountPage() {
  return <AccountClient />;
}