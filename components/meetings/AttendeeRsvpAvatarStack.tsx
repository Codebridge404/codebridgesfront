/**
 * Author: Antigravity Team
 * Date: 2026-12-05
 * Task: Meeting Attendee Live RSVP Status Avatars Stack (#8)
 */

'use client';

import React from 'react';
import { Check, X, HelpCircle, Clock } from 'lucide-react';

export interface AttendeeRsvpItem {
  id?: number | string;
  name?: string;
  email?: string;
  rsvp_status?: 'accepted' | 'declined' | 'tentative' | 'pending' | string;
}

interface AttendeeRsvpAvatarStackProps {
  attendees?: AttendeeRsvpItem[];
  maxVisible?: number;
}

export function AttendeeRsvpAvatarStack({
  attendees = [],
  maxVisible = 5,
}: AttendeeRsvpAvatarStackProps) {
  if (!Array.isArray(attendees) || attendees.length === 0) {
    return null;
  }

  const visible = attendees.slice(0, maxVisible);
  const extra = attendees.length - visible.length;

  const getInitials = (a: AttendeeRsvpItem) => {
    const label = (a.name || a.email || '?').trim();
    const parts = label.split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return label.slice(0, 2).toUpperCase();
  };

  const renderStatusDot = (status?: string) => {
    const normalized = String(status || 'pending').toLowerCase();
    if (normalized === 'accepted') {
      return (
        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 text-white border border-white flex items-center justify-center">
          <Check className="w-2 h-2 stroke-[3]" />
        </span>
      );
    }
    if (normalized === 'declined') {
      return (
        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-rose-500 text-white border border-white flex items-center justify-center">
          <X className="w-2 h-2 stroke-[3]" />
        </span>
      );
    }
    if (normalized === 'tentative') {
      return (
        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-amber-500 text-white border border-white flex items-center justify-center">
          <HelpCircle className="w-2 h-2 stroke-[3]" />
        </span>
      );
    }
    return (
      <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-slate-400 text-white border border-white flex items-center justify-center">
        <Clock className="w-2 h-2 stroke-[3]" />
      </span>
    );
  };

  return (
    <div className="inline-flex items-center -space-x-1.5">
      {visible.map((a, idx) => (
        <div
          key={a.id ?? a.email ?? idx}
          title={`${a.name || a.email || 'Attendee'} — ${String(a.rsvp_status || 'pending')}`}
          className="relative w-7 h-7 rounded-full bg-brand-subtle text-brand border-2 border-white flex items-center justify-center text-[10px] font-black shadow-2xs"
        >
          {getInitials(a)}
          {renderStatusDot(a.rsvp_status)}
        </div>
      ))}
      {extra > 0 && (
        <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-600 border-2 border-white flex items-center justify-center text-[10px] font-bold">
          +{extra}
        </div>
      )}
    </div>
  );
}
