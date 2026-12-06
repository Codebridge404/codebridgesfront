/**
 * Author: Antigravity Team
 * Date: 2026-11-04
 * Task: Meeting iCalendar (.ics) Export & RSVP (BD-0132)
 */
'use client';

import React, { useState, useEffect } from 'react';
import { SYSTEM_VERSION_DISPLAY } from '@/lib/version';
import {
  CalendarClock,
  DoorOpen,
  Users,
  Video,
  Clock,
  CheckCircle2,
  PlusCircle,
  Calendar,
  ExternalLink,
  BookOpen,
  Trash2,
  StopCircle,
  ShieldAlert,
  ShieldCheck,
  HelpCircle,
  Check,
  X,
  Filter,
  Star,
  Sparkles,
  Receipt,
  QrCode,
} from 'lucide-react';
import {
  getMeetingsApi,
  getMeetingStatsApi,
  checkInMeetingApi,
  endEarlyMeetingApi,
  rsvpMeetingApi,
  provisionVideoLinkApi,
  postMeetingExpenseApi,
  MeetingItem,
} from '@/lib/api/meetings';

import { MeetingBookingModal } from './MeetingBookingModal';
import { MeetingTourModal } from './MeetingTourModal';
import { AttendeeRsvpAvatarStack } from './AttendeeRsvpAvatarStack';
import { MeetingCancelModal } from './MeetingCancelModal';
import { MeetingFeedbackModal } from './MeetingFeedbackModal';
import { MeetingVisitorPassModal } from './MeetingVisitorPassModal';
import { CalendarSyncDropdown } from './CalendarSyncDropdown';
import { cardStyles } from '@/lib/theme';
import { useToast, useTranslation } from '@/components/common';

export function MeetingDashboardView() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [meetings, setMeetings] = useState<MeetingItem[]>([]);
  const [stats, setStats] = useState({
    today_count: 0,
    upcoming_count: 0,
    completed_count: 0,
    total_rooms: 0,
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'pending_approval' | 'in_progress' | 'scheduled'>('all');

  // Modals & Drawers
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [tourModalOpen, setTourModalOpen] = useState(false);

  // Cancel & Feedback Modal State
  const [cancelMeeting, setCancelMeeting] = useState<MeetingItem | null>(null);
  const [feedbackMeeting, setFeedbackMeeting] = useState<MeetingItem | null>(null);
  const [visitorMeeting, setVisitorMeeting] = useState<MeetingItem | null>(null);
  const [provisioningId, setProvisioningId] = useState<number | null>(null);
  const [postingExpenseId, setPostingExpenseId] = useState<number | null>(null);

  const handlePostExpense = async (m: MeetingItem) => {
    setPostingExpenseId(m.id);
    try {
      const res = await postMeetingExpenseApi(m.id, {
        cost_center: m.cost_center || 'General Administration',
      });
      if (res?.status === 'success') {
        toast.success(translateText('Expense synced to Financial Accounting!'));
        loadData();
      }
    } catch {
      toast.error(translateText('Failed to post meeting expense.'));
    } finally {
      setPostingExpenseId(null);
    }
  };

  const handleProvisionVideo = async (meetingId: number) => {
    setProvisioningId(meetingId);
    try {
      const res = await provisionVideoLinkApi(meetingId, 'google_meet');
      if (res?.status === 'success') {
        toast.success(translateText('Video bridge link provisioned!'));
        loadData();
      }
    } catch {
      toast.error(translateText('Failed to provision video link.'));
    } finally {
      setProvisioningId(null);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const [meetingsRes, statsRes] = await Promise.allSettled([
        getMeetingsApi(todayStr),
        getMeetingStatsApi(),
      ]);

      if (meetingsRes.status === 'fulfilled') {
        const d = meetingsRes.value?.data ?? meetingsRes.value;
        setMeetings(Array.isArray(d) ? d : []);
      }
      if (statsRes.status === 'fulfilled') {
        const d = statsRes.value?.data ?? statsRes.value;
        if (d) setStats(d);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const formatTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return isoString;
    }
  };

  const handleEndEarly = async (id: number) => {
    if (!confirm('End meeting early? This will release the room immediately and restore all equipment inventory.')) {
      return;
    }
    try {
      const res = await endEarlyMeetingApi(id);
      if (res?.status === 'success') {
        toast.success('Meeting ended early. Equipment restocked and room released.');
        loadData();
      }
    } catch {
      toast.error('Failed to end meeting.');
    }
  };

  const handleRsvp = async (id: number, status: 'accepted' | 'declined' | 'tentative') => {
    try {
      await rsvpMeetingApi(id, status);
      toast.success(`RSVP response saved: ${status}.`);
      loadData();
    } catch {
      toast.error('Failed to save RSVP.');
    }
  };

  const filteredMeetings = meetings.filter((m) => {
    if (activeTab === 'all') return true;
    if (activeTab === 'pending_approval') return m.status === 'pending_approval';
    if (activeTab === 'in_progress') return m.status === 'in_progress';
    if (activeTab === 'scheduled') return m.status === 'scheduled';
    return true;
  });

  return (
    <div className="space-y-5 w-full pb-10 font-sans">
      {/* 1. Header Banner & Quick Action */}
      <div className={`${cardStyles.base} p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200">
              MMS Corporate Suite {SYSTEM_VERSION_DISPLAY}
            </span>
            <span className="text-xs text-slate-400 font-semibold">• {translateText('Zero-Conflict Engine')}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {translateText('Meeting & Space Intelligence')}
          </h1>
          <p className="text-xs text-slate-500 font-medium">
            {translateText('Manage reservations, boardroom approvals, equipment logistics, and live room occupancy.')}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTourModalOpen(true)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-indigo-600" />
            <span className="hidden sm:inline">{translateText('Guidelines & SOPs')}</span>
          </button>
          <button
            type="button"
            onClick={() => setBookingModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs hover:shadow-indigo-200 transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{translateText('New Meeting')}</span>
          </button>
        </div>
      </div>

      {/* 2. Key Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-1">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{translateText("Today's Meetings")}</p>
          <p className="text-2xl font-black text-slate-900">{stats.today_count}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-1">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{translateText('Upcoming Schedule')}</p>
          <p className="text-2xl font-black text-indigo-600">{stats.upcoming_count}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-1">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{translateText('Conference Rooms')}</p>
          <p className="text-2xl font-black text-emerald-600">{stats.total_rooms}</p>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-1">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{translateText('Completed Sessions')}</p>
          <p className="text-2xl font-black text-slate-700">{stats.completed_count}</p>
        </div>
      </div>

      {/* 3. Filter Pills Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
            activeTab === 'all'
              ? 'bg-brand text-white shadow-2xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          {translateText('All Sessions')} ({meetings.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('in_progress')}
          className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
            activeTab === 'in_progress'
              ? 'bg-amber-600 text-white shadow-2xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          {translateText('In Progress')} ({meetings.filter((m) => m.status === 'in_progress').length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('pending_approval')}
          className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
            activeTab === 'pending_approval'
              ? 'bg-indigo-600 text-white shadow-2xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          {translateText('Pending Boardroom Approval')} ({meetings.filter((m) => m.status === 'pending_approval').length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('scheduled')}
          className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
            activeTab === 'scheduled'
              ? 'bg-emerald-600 text-white shadow-2xs'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          {translateText('Scheduled')} ({meetings.filter((m) => m.status === 'scheduled').length})
        </button>
      </div>

      {/* 4. Today's Agenda Timeline */}
      <div className={`${cardStyles.base} p-5 space-y-4`}>
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-indigo-600" />
            {translateText("Today's Meeting Schedule")}
          </h2>
          <span className="text-xs text-slate-500 font-semibold">
            {new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
          </span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-400 text-xs font-semibold">{translateText('Loading agenda...')}</div>
        ) : filteredMeetings.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mx-auto text-indigo-600">
              <Calendar className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">{translateText('No Meetings Match Selection')}</p>
            <p className="text-xs text-slate-500">{translateText('All conference rooms are open or no sessions found in this filter.')}</p>
            <button
              onClick={() => setBookingModalOpen(true)}
              className="mt-3 px-3.5 py-1.5 rounded-xl bg-indigo-600 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" /> {translateText('Book Session')}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredMeetings.map((m) => (
              <div
                key={m.id}
                className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  m.status === 'in_progress'
                    ? 'bg-amber-50/60 border-amber-300 ring-2 ring-amber-400/20'
                    : m.status === 'pending_approval'
                    ? 'bg-indigo-50/40 border-indigo-200'
                    : 'bg-slate-50/80 border-slate-200/80 hover:border-indigo-300'
                }`}
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-black text-slate-900 truncate">{m.title}</p>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-indigo-100/70 text-indigo-700">
                      {m.meeting_type}
                    </span>
                    {m.status === 'pending_approval' && (
                      <span className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 flex items-center gap-1">
                        <ShieldAlert className="w-3 h-3 text-amber-600" />
                        {translateText('Boardroom Approval Gate')}
                      </span>
                    )}
                    {m.recurrence_type && m.recurrence_type !== 'none' && (
                      <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-slate-200/80 text-slate-700">
                        {translateText('Recurring')}: {m.recurrence_type}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 font-medium">
                    <span className="flex items-center gap-1 font-semibold text-slate-700">
                      <Clock className="w-3.5 h-3.5 text-indigo-500" />
                      {formatTime(m.start_time)} &mdash; {formatTime(m.end_time)}
                    </span>
                    <span className="flex items-center gap-1">
                      <DoorOpen className="w-3.5 h-3.5 text-slate-400" />
                      {m.room_name || translateText('Room #1')} ({translateText('Floor')}: {m.room_floor || translateText('Main')})
                    </span>
                    {m.attendees_count !== undefined && (
                      <span className="flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>{m.attendees_count} {translateText('Attendees')}</span>
                        <AttendeeRsvpAvatarStack attendees={(m as any).attendees} />
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions Bar */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {/* Virtual Link (#16 1-Click Join Launcher or Auto-Provision) */}
                  {m.meeting_link ? (
                    <a
                      href={m.meeting_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-colors"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>
                        {m.video_provider === 'zoom'
                          ? translateText('Join Zoom')
                          : m.video_provider === 'ms_teams'
                          ? translateText('Join Teams')
                          : m.video_provider === 'google_meet'
                          ? translateText('Join Meet')
                          : translateText('Join')}
                      </span>
                    </a>
                  ) : (
                    (m.status === 'scheduled' || m.status === 'in_progress') && (
                      <button
                        type="button"
                        disabled={provisioningId === m.id}
                        onClick={() => handleProvisionVideo(m.id)}
                        className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-300 font-bold text-[11px] flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                        title={translateText('Auto-Generate Video Bridge')}
                      >
                        <Sparkles className="w-3 h-3 text-indigo-500" />
                        <span>{provisioningId === m.id ? '...' : translateText('Auto-Link')}</span>
                      </button>
                    )
                  )}

                  {/* Financial Cost-Center Sync (#19) */}
                  {m.expense_synced_at ? (
                    <span
                      className="px-2 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-[10px] inline-flex items-center gap-1"
                      title={m.cost_center || translateText('Synced to Finance')}
                    >
                      <Receipt className="w-3 h-3" />
                      <span>{translateText('Finance Synced')}</span>
                    </span>
                  ) : (
                    Number(m.catering_budget || 0) > 0 && (
                      <button
                        type="button"
                        disabled={postingExpenseId === m.id}
                        onClick={() => handlePostExpense(m)}
                        className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-emerald-700 hover:border-emerald-300 font-bold text-[10px] inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                        title={translateText('Post catering chargeback to Finance')}
                      >
                        <Receipt className="w-3 h-3 text-emerald-600" />
                        <span>
                          {postingExpenseId === m.id
                            ? '...'
                            : `${translateText('Post')} $${Number(m.catering_budget).toFixed(0)}`}
                        </span>
                      </button>
                    )
                  )}

                  {/* External Visitor Pass & Lobby QR (#21) */}
                  {(m.status === 'scheduled' || m.status === 'in_progress') && (
                    <button
                      type="button"
                      onClick={() => setVisitorMeeting(m)}
                      className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 text-slate-700 hover:text-indigo-700 font-bold text-[10px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                      title={translateText('Issue External Visitor Lobby QR Pass')}
                    >
                      <QrCode className="w-3 h-3 text-indigo-600" />
                      <span>{translateText('Visitor Pass')}</span>
                    </button>
                  )}

                  {/* Post-Meeting Feedback (#17) */}
                  {(m.status === 'completed' || m.status === 'in_progress') && (
                    <button
                      type="button"
                      onClick={() => setFeedbackMeeting(m)}
                      className="px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-bold text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
                      title={translateText('Rate this meeting')}
                    >
                      <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                      <span>{translateText('Rate')}</span>
                    </button>
                  )}

                  {/* Calendar Sync Dropdown */}
                  <CalendarSyncDropdown meeting={m} />

                  {/* Live RSVP Response Actions */}
                  {m.status === 'scheduled' && (
                    <div className="flex items-center gap-1 bg-slate-100/90 p-0.5 rounded-xl border border-slate-200 text-[10px] font-bold">
                      <button
                        type="button"
                        onClick={() => handleRsvp(m.id, 'accepted')}
                        className={`px-2 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                          m.my_rsvp === 'accepted'
                            ? 'bg-emerald-600 text-white shadow-2xs font-extrabold'
                            : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50'
                        }`}
                        title={translateText('Accept Invitation')}
                      >
                        <Check className="w-3 h-3" />
                        <span>{translateText('Accept')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRsvp(m.id, 'tentative')}
                        className={`px-1.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                          m.my_rsvp === 'tentative'
                            ? 'bg-amber-500 text-white shadow-2xs font-extrabold'
                            : 'text-slate-600 hover:text-amber-700 hover:bg-amber-50'
                        }`}
                        title={translateText('Tentative')}
                      >
                        <HelpCircle className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRsvp(m.id, 'declined')}
                        className={`px-1.5 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${
                          m.my_rsvp === 'declined'
                            ? 'bg-rose-600 text-white shadow-2xs font-extrabold'
                            : 'text-slate-600 hover:text-rose-700 hover:bg-rose-50'
                        }`}
                        title={translateText('Decline Invitation')}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {/* Check-In */}
                  {m.status === 'scheduled' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await checkInMeetingApi(m.id);
                        toast.success(translateText('Room marked in progress!'));
                        loadData();
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-[10px] font-extrabold transition-colors cursor-pointer"
                      title={translateText('Check in to room')}
                    >
                      {translateText('Check In')}
                    </button>
                  )}

                  {/* End Early Button */}
                  {m.status === 'in_progress' && (
                    <button
                      type="button"
                      onClick={() => handleEndEarly(m.id)}
                      className="px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 text-[10px] font-extrabold flex items-center gap-1 transition-colors cursor-pointer"
                      title={translateText('Release Room & Auto-Restock')}
                    >
                      <StopCircle className="w-3 h-3 text-rose-600" />
                      <span>{translateText('End Early')}</span>
                    </button>
                  )}

                  {/* Status Badge */}
                  <span
                    className={`px-2.5 py-1 rounded-xl text-[10px] font-bold uppercase ${
                      m.status === 'scheduled'
                        ? 'bg-emerald-100 text-emerald-800'
                        : m.status === 'in_progress'
                        ? 'bg-amber-100 text-amber-800'
                        : m.status === 'pending_approval'
                        ? 'bg-indigo-100 text-indigo-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {translateText(m.status.replace('_', ' '))}
                  </span>

                  {/* Cancel Button */}
                  {m.status !== 'cancelled' && m.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => setCancelMeeting(m)}
                      className="p-1.5 rounded-xl hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                      title={translateText('Cancel Meeting')}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Booking Wizard Modal */}
      <MeetingBookingModal
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        onSuccess={loadData}
      />

      {/* Tour Modal */}
      <MeetingTourModal
        isOpen={tourModalOpen}
        onClose={() => setTourModalOpen(false)}
      />

      {/* Cancel with Reason & Equipment Restock Modal */}
      <MeetingCancelModal
        isOpen={!!cancelMeeting}
        meeting={cancelMeeting}
        onClose={() => setCancelMeeting(null)}
        onSuccess={loadData}
      />

      {/* Post-Meeting Attendee Feedback Modal (#17) */}
      <MeetingFeedbackModal
        isOpen={!!feedbackMeeting}
        meetingId={feedbackMeeting?.id ?? null}
        meetingTitle={feedbackMeeting?.title}
        onClose={() => setFeedbackMeeting(null)}
      />

      {/* External Visitor Pass & Lobby QR Modal (#21) */}
      <MeetingVisitorPassModal
        isOpen={!!visitorMeeting}
        meetingId={visitorMeeting?.id ?? null}
        meetingTitle={visitorMeeting?.title}
        meetingTime={
          visitorMeeting
            ? `${formatTime(visitorMeeting.start_time)} - ${formatTime(visitorMeeting.end_time)}`
            : undefined
        }
        roomName={visitorMeeting?.room_name}
        onClose={() => setVisitorMeeting(null)}
      />
    </div>
  );
}
