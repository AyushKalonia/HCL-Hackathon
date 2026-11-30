import { GraduationCap, ShieldCheck } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import { USE_MOCK_API } from '../services/apiClient';

export function AuthLayout() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-slate-900">EduVector</span>
              <span className="ml-2 hidden text-xs text-slate-500 sm:inline">
                Navigate your journey. Start with confidence.
              </span>
            </div>
          </div>
          {USE_MOCK_API && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-2.5 py-1 text-xs font-medium text-purple-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              Synthetic Demo Mode
            </span>
          )}
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        EduVector Admissions Verification Portal • 100% Synthetic Demo Environment
      </footer>
    </div>
  );
}
