'use client';

import { ReactNode, useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/auth-store';

interface MainLayoutProps {
  children: ReactNode;
  title: string;
}

/**
 * Main Layout
 * 
 * RESPONSIVE DESIGN:
 * - Desktop (1280px+): Sidebar always visible, main content full width
 * - Tablet (768px+): Sidebar collapsible, drawer on mobile
 * - Mobile (375px+): Full-screen drawer, hamburger menu
 */
export function MainLayout({ children, title }: MainLayoutProps) {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    try {
      logout();
      router.push('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return (
    <div className="flex min-h-screen bg-transparent text-neutral-900">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 tablet:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 transform border-r border-neutral-200 bg-white/95 shadow-soft backdrop-blur-xl transition-transform duration-200 ease-in-out tablet:relative tablet:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full tablet:translate-x-0'
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-neutral-200 px-5">
          <div>
            <div className="text-xl font-bold tracking-tight text-neutral-900">TeamSync</div>
            <p className="text-xs text-neutral-500">Manage work with clarity</p>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="tablet:hidden text-neutral-600 hover:text-neutral-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="p-5">
          <ul className="space-y-2">
            <li>
              <Link
                href="/dashboard"
                className="block rounded-button bg-primary/10 px-4 py-3 text-sm font-semibold text-primary transition hover:bg-primary/20"
              >
                Dashboard
              </Link>
            </li>
          </ul>
        </nav>

        <div className="absolute bottom-0 left-0 right-0 border-t border-neutral-200 p-5">
          <div className="text-sm text-neutral-600 mb-3">
            <div className="font-semibold text-neutral-900">{user?.name || 'Guest'}</div>
            <div className="text-xs text-neutral-500">{user?.role || 'Member'}</div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full rounded-button bg-danger/10 px-4 py-2 text-danger font-medium text-sm hover:bg-danger/20"
          >
            Logout
          </button>
        </div>
      </aside>

      <main className="flex-1">
        <header className="flex h-20 items-center justify-between border-b border-neutral-200 bg-white/90 px-5 shadow-sm backdrop-blur-xl">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="tablet:hidden text-neutral-700 hover:text-neutral-900"
            >
              <Menu className="h-6 w-6" />
            </button>
            <div>
              <h1 className="text-h2 font-semibold text-neutral-900">{title}</h1>
              <p className="text-sm text-neutral-500">Your workspace, organized beautifully.</p>
            </div>
          </div>
        </header>

        <div className="p-4 tablet:p-6">{children}</div>
      </main>
    </div>
  );
}
