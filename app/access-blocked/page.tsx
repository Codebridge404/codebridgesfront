'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldAlert, Lock, ArrowLeft } from 'lucide-react';

interface BlockedInfo {
  code?: string;
  message?: string;
  expires_at?: string | null;
}

export default function AccessBlockedPage() {
  const [info, setInfo] = useState<BlockedInfo>({
    code: 'IP_RULE_BLOCKED',
    message: 'Access Denied: Your IP address or network is blocked by platform security rules.',
    expires_at: null,
  });

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('cb_access_blocked_info');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          setInfo(parsed);
        }
      }
    } catch {
      // Fallback to default message
    }
  }, []);

  const isAutoBan = info.code === 'IP_AUTO_BANNED';

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-slate-900 border border-rose-500/30 rounded-3xl p-8 shadow-2xl space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-7 h-7 text-rose-400" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30">
              <Lock className="w-3 h-3" />
              {isAutoBan ? 'WAF Auto-Ban' : 'IP Access Rule'}
            </span>
            <h1 className="text-2xl font-black text-white mt-1.5">
              Access Blocked
            </h1>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
          <p className="text-sm text-slate-200 leading-relaxed">
            {info.message || 'Your current IP address is not permitted to access this platform.'}
          </p>
          {info.expires_at && (
            <p className="text-xs text-amber-300 font-medium">
              Restriction expires at: {new Date(info.expires_at).toLocaleString()}
            </p>
          )}
          <p className="text-xs text-slate-400 pt-1">
            For your security, your active session has been signed out automatically.
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2">
          <span className="text-xs font-mono text-slate-500">
            Code: {info.code || 'IP_RULE_BLOCKED'}
          </span>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 text-sm font-bold hover:bg-slate-100 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
