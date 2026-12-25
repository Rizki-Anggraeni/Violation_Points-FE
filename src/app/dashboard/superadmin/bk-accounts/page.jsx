import { redirect } from 'next/navigation';

export default function LegacyBkAccountsRedirect() {
  redirect('/dashboard/superadmin/staff');
}
