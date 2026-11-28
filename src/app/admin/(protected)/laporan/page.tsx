import type { Metadata } from 'next';
import { ReportsClient } from '@/components/admin/ReportsClient';

export const metadata: Metadata = {
  title: 'Laporan dan Ekspor Excel Admin Tahura Nuraksa',
};

export default function AdminReportsPage() {
  return <ReportsClient />;
}
