/**
 * Author: Antigravity Team
 * Date: 2026-12-05
 * Task: Meeting Management Phase 2 #17 - Post-Meeting Attendee Feedback Modal
 */

'use client';

import React, { useEffect, useState } from 'react';
import { X, Star, MessageSquare, Sparkles, CheckCircle2 } from 'lucide-react';
import {
  getMeetingFeedbackApi,
  submitMeetingFeedbackApi,
  MeetingFeedbackSummary,
} from '@/lib/api/meetings';
import { useToast, useTranslation } from '@/components/common';
import { Portal } from '@/components/ui/Portal';

interface MeetingFeedbackModalProps {
  isOpen: boolean;
  meetingId: number | null;
  meetingTitle?: string;
  onClose: () => void;
  onSubmitted?: () => void;
}

function StarRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-xs font-bold text-slate-700">{label}</span>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            className="p-1 rounded-lg hover:bg-amber-50 transition-colors cursor-pointer"
            aria-label={`${label}: ${star}`}
          >
            <Star
              className={`w-5 h-5 transition-colors ${
                star <= value
                  ? 'fill-amber-400 text-amber-500'
                  : 'text-slate-300 hover:text-amber-300'
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export function MeetingFeedbackModal({
  isOpen,
  meetingId,
  meetingTitle,
  onClose,
  onSubmitted,
}: MeetingFeedbackModalProps) {
  const toast = useToast();
  const { translateText } = useTranslation();

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState<MeetingFeedbackSummary | null>(null);

  const [rating, setRating] = useState<number>(5);
  const [roomRating, setRoomRating] = useState<number>(5);
  const [avRating, setAvRating] = useState<number>(5);
  const [comments, setComments] = useState<string>('');

  useEffect(() => {
    if (!isOpen || !meetingId) return;
    let active = true;
    setLoading(true);
    getMeetingFeedbackApi(meetingId)
      .then((res) => {
        if (!active) return;
        const data: MeetingFeedbackSummary | undefined = res?.data;
        if (data) {
          setSummary(data);
          if (data.my_feedback) {
            setRating(data.my_feedback.rating || 5);
            setRoomRating(data.my_feedback.room_rating || 5);
            setAvRating(data.my_feedback.av_rating || 5);
            setComments(data.my_feedback.comments || '');
          } else {
            setRating(5);
            setRoomRating(5);
            setAvRating(5);
            setComments('');
          }
        }
      })
      .catch(() => {
        if (active) setSummary(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, meetingId]);

  if (!isOpen || !meetingId) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await submitMeetingFeedbackApi(meetingId, {
        rating,
        room_rating: roomRating,
        av_rating: avRating,
        comments: comments.trim() || undefined,
      });
      if (res?.status === 'success') {
        toast.success(translateText('Feedback submitted. Thank you!'));
        onSubmitted?.();
        onClose();
      } else {
        throw new Error(res?.message || 'Failed to save feedback.');
      }
    } catch (err: any) {
      toast.error(err?.message || translateText('Could not submit feedback.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 cb-modal-backdrop animate-in fade-in duration-150">
        <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden">
          <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-black text-slate-900 truncate">
                  {translateText('Post-Meeting Feedback')}
                </h3>
                <p className="text-[11px] font-medium text-slate-500 truncate">
                  {meetingTitle || `${translateText('Meeting')} #${meetingId}`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {summary && summary.total_responses > 0 && (
              <div className="p-3 rounded-2xl bg-amber-50/60 border border-amber-200/80 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                  <span className="font-extrabold text-slate-900">
                    {summary.average_rating.toFixed(1)} / 5.0
                  </span>
                  <span className="text-[11px] text-slate-500">
                    ({summary.total_responses} {translateText('responses')})
                  </span>
                </div>
                <span className="text-[10px] font-bold text-amber-800">
                  {translateText('Room')}: {summary.average_room_rating.toFixed(1)} • AV:{' '}
                  {summary.average_av_rating.toFixed(1)}
                </span>
              </div>
            )}

            {loading ? (
              <div className="py-8 text-center text-xs text-slate-400 font-semibold">
                {translateText('Loading feedback...')}
              </div>
            ) : (
              <>
                <div className="p-3.5 rounded-2xl border border-slate-200/90 bg-slate-50/40 divide-y divide-slate-100">
                  <StarRow
                    label={translateText('Overall Session Effectiveness')}
                    value={rating}
                    onChange={setRating}
                  />
                  <StarRow
                    label={translateText('Room Comfort & Cleanliness')}
                    value={roomRating}
                    onChange={setRoomRating}
                  />
                  <StarRow
                    label={translateText('Audio / Video & Connectivity')}
                    value={avRating}
                    onChange={setAvRating}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                    {translateText('Comments or Facility Suggestions (Optional)')}
                  </label>
                  <textarea
                    rows={3}
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    placeholder={translateText('Share what went well or any room/AV improvements...')}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 outline-hidden resize-none"
                  />
                </div>
              </>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
              >
                {translateText('Cancel')}
              </button>
              <button
                type="submit"
                disabled={submitting || loading}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {submitting
                    ? translateText('Saving...')
                    : summary?.my_feedback
                    ? translateText('Update Rating')
                    : translateText('Submit Feedback')}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Portal>
  );
}
