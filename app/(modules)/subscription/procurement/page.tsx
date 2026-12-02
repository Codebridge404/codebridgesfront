/**
 * Author: Antigravity Team
 * Date: 2026-12-01
 * Task: Subscription Phase 5 (#31) - Procurement Requisition & Approval Kanban
 */

'use client';

import React, { useEffect, useState } from 'react';
import { Kanban, Plus, ArrowRight } from 'lucide-react';
import { approveProcurementRequestApi, createProcurementRequestApi, getProcurementRequestsApi } from '@/lib/api/subscriptions';
import { useTranslation } from '@/components/common';

const STAGES = [
  { key: 'department_manager', label: 'Dept Manager' },
  { key: 'it_security', label: 'IT Security' },
  { key: 'finance_director', label: 'Finance Director' },
  { key: 'approved', label: 'Approved' },
];

export default function ProcurementKanbanPage() {
  const { translateText } = useTranslation();
  const [items, setItems] = useState<any[]>([]);
  const [tool, setTool] = useState('');
  const [cost, setCost] = useState('');

  const load = async () => {
    const res = await getProcurementRequestsApi().catch(() => null);
    if (res?.success) setItems(res.data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tool) return;
    await createProcurementRequestApi({ tool_name: tool, estimated_monthly_cost: parseFloat(cost) || 0 });
    setTool('');
    setCost('');
    await load();
  };

  return (
    <div className="space-y-5 font-sans">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Kanban className="w-5 h-5 text-brand" />
          <h1 className="text-xl font-black text-slate-900">{translateText('SaaS Procurement Kanban')}</h1>
        </div>
        <form onSubmit={handleSubmit} className="flex gap-2 text-xs">
          <input type="text" value={tool} onChange={(e) => setTool(e.target.value)} placeholder="Request tool..." className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white" />
          <input type="number" value={cost} onChange={(e) => setCost(e.target.value)} placeholder="$/mo" className="w-24 px-3 py-1.5 rounded-xl border border-slate-200 bg-white" />
          <button type="submit" className="px-3.5 py-1.5 rounded-xl bg-brand text-white font-bold inline-flex items-center gap-1 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> Request
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
        {STAGES.map((stage) => {
          const stageItems = items.filter((i) => i.stage === stage.key);
          return (
            <div key={stage.key} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 min-h-52">
              <div className="font-extrabold text-slate-800 flex justify-between">
                <span>{stage.label}</span>
                <span className="px-2 py-0.5 rounded-full bg-white text-[10px]">{stageItems.length}</span>
              </div>
              {stageItems.map((it) => (
                <div key={it.uuid} className="p-3 rounded-xl bg-white border border-slate-200 space-y-2">
                  <div className="font-bold text-slate-900">{it.tool_name}</div>
                  <div className="text-[11px] text-slate-500">${Number(it.estimated_monthly_cost).toFixed(2)}/mo</div>
                  {stage.key !== 'approved' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await approveProcurementRequestApi(it.uuid);
                        await load();
                      }}
                      className="w-full py-1.5 rounded-lg bg-indigo-50 text-indigo-700 font-bold inline-flex items-center justify-center gap-1 hover:bg-indigo-100 cursor-pointer"
                    >
                      <span>Approve</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
