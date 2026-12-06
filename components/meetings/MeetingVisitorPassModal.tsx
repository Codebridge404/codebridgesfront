/**
 * Author: Antigravity Team
 * Date: 2026-12-05
 * Task: Meeting Management Phase 4 #21 - External Visitor Pass & Printable Lobby QR Badge
 */

'use client';

import React, { useEffect, useState } from 'react';
import {
  X,
  QrCode,
  UserPlus,
  Printer,
  CheckCircle2,
  Building2,
  Mail,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import {
  getVisitorPassesApi,
  issueVisitorPassApi,
  checkInVisitorPassApi,
  VisitorPassItem,
} from '@/lib/api/meetings';
import { useToast, useTranslation } from '@/components/common';
import { Portal } from '@/components/ui/Portal';

interface MeetingVisitorPassModalProps {
  isOpen: boolean;
  meetingId: number | null;
  meetingTitle?: string;
  meetingTime?: string;
  roomName?: string;
  onClose: () => void;
}

export function MeetingVisitorPassModal({
  isOpen,
  meetingId,
  meetingTitle,
  meetingTime,
  roomName,
  onClose,
}: MeetingVisitorPassModalProps) {
  const toast = useToast();
  const { translateText } = useTranslation();

  const [passes, setPasses] = useState<VisitorPassItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [issuing, setIssuing] = useState(false);
  const [checkingInCode, setCheckingInCode] = useState<string | null>(null);

  const [form, setForm] = useState({
    visitor_name: '',
    visitor_email: '',
    visitor_company: '',
    visitor_phone: '',
  });

  const loadPasses = async () => {
    if (!meetingId) return;
    setLoading(true);
    try {
      const res = await getVisitorPassesApi(meetingId);
      setPasses(Array.isArray(res?.data) ? res.data : []);
    } catch {
      setPasses([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && meetingId) {
      loadPasses();
    }
  }, [isOpen, meetingId]);

  if (!isOpen || !meetingId) return null;

  const handleIssuePass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.visitor_name.trim()) {
      toast.error(translateText('Please enter the visitor name.'));
      return;
    }
    setIssuing(true);
    try {
      const res = await issueVisitorPassApi(meetingId, {
        visitor_name: form.visitor_name.trim(),
        visitor_email: form.visitor_email.trim() || undefined,
        visitor_company: form.visitor_company.trim() || undefined,
        visitor_phone: form.visitor_phone.trim() || undefined,
      });
      if (res?.status === 'success') {
        toast.success(res.message || translateText('Visitor pass issued!'));
        setForm({ visitor_name: '', visitor_email: '', visitor_company: '', visitor_phone: '' });
        loadPasses();
      } else {
        throw new Error(res?.message || 'Failed to issue visitor pass.');
      }
    } catch (err: any) {
      toast.error(err?.message || translateText('Could not issue visitor pass.'));
    } finally {
      setIssuing(false);
    }
  };

  const handleCheckIn = async (passCode: string) => {
    setCheckingInCode(passCode);
    try {
      const res = await checkInVisitorPassApi(passCode);
      if (res?.status === 'success') {
        toast.success(res.message || translateText('Visitor checked in at lobby.'));
        loadPasses();
      }
    } catch {
      toast.error(translateText('Failed to check in visitor.'));
    } finally {
      setCheckingInCode(null);
    }
  };

  const escapeHtml = (value?: string | null) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const handlePrintPass = (pass: VisitorPassItem) => {
    const qrPayload = encodeURIComponent(
      JSON.stringify({
        type: 'codebridges_visitor_pass',
        code: pass.pass_code,
        meeting_id: pass.meeting_id,
        visitor: pass.visitor_name,
      })
    );
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${qrPayload}`;
    const safeName = escapeHtml(pass.visitor_name);
    const safeCompany = escapeHtml(pass.visitor_company || 'External Guest');
    const safeCode = escapeHtml(pass.pass_code);
    const safeTitle = escapeHtml(meetingTitle || `Session #${pass.meeting_id}`);
    const safeRoom = escapeHtml(roomName);
    const safeTime = escapeHtml(meetingTime);
    const win = window.open('', '_blank', 'width=440,height=580');
    if (!win) {
      toast.error(translateText('Please allow pop-ups to print the visitor badge.'));
      return;
    }
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Visitor Pass — ${safeCode}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; margin: 0; padding: 24px; background: #f8fafc; color: #0f172a; }
            .badge { max-width: 340px; margin: 0 auto; background: #fff; border: 2px solid #e2e8f0; border-radius: 20px; padding: 24px; text-align: center; }
            .tag { display: inline-block; padding: 4px 12px; border-radius: 999px; background: #eef2ff; color: #4338ca; font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; }
            h1 { font-size: 20px; margin: 12px 0 4px; }
            .sub { font-size: 12px; color: #64748b; margin: 0 0 16px; }
            .qr { margin: 12px auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 8px; display: inline-block; }
            .code { font-family: monospace; font-size: 15px; font-weight: 800; letter-spacing: 0.1em; color: #0f172a; margin: 8px 0 14px; }
            .meta { text-align: left; font-size: 12px; background: #f8fafc; border-radius: 12px; padding: 12px; line-height: 1.6; }
            @media print { body { background: #fff; padding: 0; } .no-print { display: none; } }
          </style>
        </head>
        <body>
          <div class="badge">
            <span class="tag">Visitor Lobby Pass</span>
            <h1>${safeName}</h1>
            <p class="sub">${safeCompany}</p>
            <div class="qr"><img src="${qrUrl}" alt="Visitor QR Code" width="160" height="160" /></div>
            <div class="code">${safeCode}</div>
            <div class="meta">
              <div><strong>Meeting:</strong> ${safeTitle}</div>
              ${safeRoom ? `<div><strong>Room:</strong> ${safeRoom}</div>` : ''}
              ${safeTime ? `<div><strong>Time:</strong> ${safeTime}</div>` : ''}
            </div>
            <p class="no-print" style="margin-top:16px;">
              <button onclick="window.print()" style="padding:8px 18px;border-radius:10px;border:none;background:#4f46e5;color:#fff;font-weight:700;cursor:pointer;">Print Pass</button>
            </p>
          </div>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 cb-modal-backdrop animate-in fade-in duration-150">
        <div className="w-full max-w-2xl max-h-[90vh] rounded-3xl bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="p-5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 shrink-0">
                <QrCode className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-black text-slate-900 truncate">
                  {translateText('External Visitor Passes & Lobby QR')}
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

          {/* Body */}
          <div className="p-5 overflow-y-auto space-y-5">
            {/* Issue New Pass Form */}
            <form
              onSubmit={handleIssuePass}
              className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-black text-slate-800">
                <UserPlus className="w-4 h-4 text-indigo-600" />
                <span>{translateText('Issue New Guest Lobby Pass')}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={form.visitor_name}
                  onChange={(e) => setForm({ ...form, visitor_name: e.target.value })}
                  placeholder={translateText('Visitor Full Name *')}
                  className="p-2.5 rounded-xl border border-slate-200 bg-white text-xs outline-hidden focus:border-indigo-500"
                />
                <input
                  type="text"
                  value={form.visitor_company}
                  onChange={(e) => setForm({ ...form, visitor_company: e.target.value })}
                  placeholder={translateText('Company / Organization')}
                  className="p-2.5 rounded-xl border border-slate-200 bg-white text-xs outline-hidden focus:border-indigo-500"
                />
                <input
                  type="email"
                  value={form.visitor_email}
                  onChange={(e) => setForm({ ...form, visitor_email: e.target.value })}
                  placeholder={translateText('Email Address (Optional)')}
                  className="p-2.5 rounded-xl border border-slate-200 bg-white text-xs outline-hidden focus:border-indigo-500"
                />
                <input
                  type="tel"
                  value={form.visitor_phone}
                  onChange={(e) => setForm({ ...form, visitor_phone: e.target.value })}
                  placeholder={translateText('Phone Number (Optional)')}
                  className="p-2.5 rounded-xl border border-slate-200 bg-white text-xs outline-hidden focus:border-indigo-500"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={issuing}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>{issuing ? translateText('Generating...') : translateText('Generate QR Pass')}</span>
                </button>
              </div>
            </form>

            {/* Issued Passes List */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-800">
                  {translateText('Issued Visitor Passes')} ({passes.length})
                </span>
              </div>

              {loading ? (
                <div className="py-8 text-center text-xs text-slate-400 font-semibold">
                  {translateText('Loading visitor passes...')}
                </div>
              ) : passes.length === 0 ? (
                <div className="py-8 text-center rounded-2xl border border-dashed border-slate-200 text-xs text-slate-400">
                  {translateText('No external guest passes issued for this session yet.')}
                </div>
              ) : (
                <div className="space-y-2">
                  {passes.map((pass) => (
                    <div
                      key={pass.id}
                      className="p-3.5 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-black text-slate-900">{pass.visitor_name}</span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[10px] font-bold">
                            {pass.pass_code}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                              pass.status === 'checked_in'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-indigo-50 text-indigo-700'
                            }`}
                          >
                            {pass.status === 'checked_in'
                              ? translateText('Checked In')
                              : translateText('Issued')}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                          {pass.visitor_company && (
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="w-3 h-3 text-slate-400" />
                              {pass.visitor_company}
                            </span>
                          )}
                          {pass.visitor_email && (
                            <span className="inline-flex items-center gap-1">
                              <Mail className="w-3 h-3 text-slate-400" />
                              {pass.visitor_email}
                            </span>
                          )}
                          {pass.visitor_phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3 h-3 text-slate-400" />
                              {pass.visitor_phone}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {pass.status !== 'checked_in' && (
                          <button
                            type="button"
                            disabled={checkingInCode === pass.pass_code}
                            onClick={() => handleCheckIn(pass.pass_code)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            <span>
                              {checkingInCode === pass.pass_code
                                ? '...'
                                : translateText('Lobby Check-In')}
                            </span>
                          </button>
                        )}
                        {pass.status === 'checked_in' && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {translateText('In Lobby')}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handlePrintPass(pass)}
                          className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>{translateText('Print QR')}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Portal>
  );
}
