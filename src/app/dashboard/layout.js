import { cookies } from 'next/headers';
import DashboardClientLayout from './DashboardClientLayout';

export default async function DashboardLayout({ children }) {
  let initialRole = '';
  let initialDisplayName = '';
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (token) {
      const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
      initialRole = payload.role || '';
      initialDisplayName = payload.full_name || payload.username || '';
    }
  } catch (e) {
    if (e?.digest === 'DYNAMIC_SERVER_USAGE') {
      throw e;
    }
    console.error('Gagal membaca token di DashboardLayout server:', e);
  }

  return (
    <DashboardClientLayout initialRole={initialRole} initialDisplayName={initialDisplayName}>
      {children}
    </DashboardClientLayout>
  );
}
