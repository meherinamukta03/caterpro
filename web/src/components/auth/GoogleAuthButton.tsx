'use client';

import { LoaderCircle } from 'lucide-react';

export function GoogleMark({ className = 'size-5' }: { className?: string }) {
  return <svg aria-hidden="true" className={className} viewBox="0 0 48 48" fill="none">
    <path fill="#FFC107" d="M43.61 24.5c0-1.42-.13-2.78-.36-4.1H24v7.76h11.02a9.42 9.42 0 0 1-4.09 6.18v5.04h6.63c3.88-3.57 6.05-8.82 6.05-14.88Z"/>
    <path fill="#4CAF50" d="M24 44c5.52 0 10.15-1.83 13.53-4.96l-6.63-5.04c-1.83 1.23-4.17 1.96-6.9 1.96-5.31 0-9.81-3.59-11.42-8.42H5.73v5.2A20 20 0 0 0 24 44Z"/>
    <path fill="#1976D2" d="M12.58 27.54A12 12 0 0 1 11.95 24c0-1.23.22-2.42.63-3.54v-5.2H5.73A20 20 0 0 0 4 24c0 3.23.77 6.29 2.13 8.74l6.45-5.2Z"/>
    <path fill="#EA4335" d="M24 12.04c3 0 5.68 1.03 7.8 3.06l5.85-5.85C34.14 5.93 29.52 4 24 4A20 20 0 0 0 5.73 15.26l6.85 5.2C14.19 15.63 18.69 12.04 24 12.04Z"/>
  </svg>;
}

export function GoogleAuthButton({ label, busy, onClick }: { label: string; busy: boolean; onClick: () => void }) {
  return <button type="button" onClick={onClick} disabled={busy} className="flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-[#D9C8B9] bg-white px-4 py-3 font-medium text-[#302B29] transition-colors hover:bg-[#FAF7F3] disabled:cursor-not-allowed disabled:opacity-60">
    {busy ? <LoaderCircle size={19} className="animate-spin text-[#854653]"/> : <GoogleMark/>}
    <span>{busy ? 'Connecting to Google…' : label}</span>
  </button>;
}

export function AuthDivider() {
  return <div className="my-5 flex items-center gap-3 text-xs text-[#766762]" aria-label="or"><span className="h-px flex-1 bg-[#E8D8C6]"/><span>OR</span><span className="h-px flex-1 bg-[#E8D8C6]"/></div>;
}
