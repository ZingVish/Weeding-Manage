import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import AdminDashboard, {
  AdminSignOutButton,
} from '@/components/admin/AdminDashboard';
import { requireAdminUser } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const auth = await requireAdminUser();

  if (!auth.ok) {
    if (auth.status === 401) {
      redirect('/admin/login');
    }

    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-[#FDF8F0] royal-mandala-bg">
        <div className="royal-card rounded-2xl max-w-md w-full p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#6B0F1A] font-display">
            Access Denied
          </h1>
          <p className="text-sm text-[#2B1810]/75">
            Your account is signed in, but it does not have host/admin
            permissions for this wedding dashboard.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <AdminSignOutButton
              label="Sign Out & Switch Account"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#6B0F1A] text-white text-sm font-semibold hover:bg-[#4A0810] transition cursor-pointer"
            />
            <Link
              href="/"
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-[#D4AF37]/50 text-sm font-medium text-[#2B1810] hover:bg-[#FDF8F0]"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return <AdminDashboard adminEmail={auth.user.email || 'Host Admin'} />;
}
