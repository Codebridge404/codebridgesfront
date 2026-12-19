/**
 * Author: Antigravity Team
 * Date: 2026-12-18
 * Task: FE #28 - Add Feature Flags & Beta Canary Console Tab to Platform Modules View
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Layers, Sliders, Plus, Edit3, Trash2, Building2, CheckCircle2,
  Lock, Loader2, Search, Power, Activity, ShieldAlert, X, Flag
} from 'lucide-react';
import { ModuleCard } from '@/components/ui';
import { ConfirmDialog, useToast, useTranslation } from '@/components/common';
import { apiFetch } from '@/lib/api/client';
import {
  ModuleDiagnosticsData,
  PlatformModuleRecord,
  deletePlatformModuleApi,
  getPlatformModuleDiagnosticsApi,
  getSuperAdminModulesApi,
  updatePlatformModuleApi,
} from '@/lib/api/modules';
import { PlatformModuleModal, ICON_MAP } from './PlatformModuleModal';
import { FeatureFlagsConsole } from './FeatureFlagsConsole';

export function SuperAdminModulesView() {
  const { translateText } = useTranslation();
  const toast = useToast();
  const [sectionTab, setSectionTab] = useState<'modules' | 'flags'>('modules');
  const [activeTab, setActiveTab] = useState<'catalog' | 'licensing' | 'matrix'>('catalog');
  const [modules, setModules] = useState<PlatformModuleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedModule, setSelectedModule] = useState<PlatformModuleRecord | null>(null);
  const [killSwitchTarget, setKillSwitchTarget] = useState<PlatformModuleRecord | null>(null);
  const [diagnosticsData, setDiagnosticsData] = useState<ModuleDiagnosticsData | null>(null);
  const [loadingDiagnostics, setLoadingDiagnostics] = useState(false);
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);

  // Tenant Entitlements State
  const [tenants, setTenants] = useState<any[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState('');
  const [tenantModules, setTenantModules] = useState<string[]>([]);
  const [loadingTenants, setLoadingTenants] = useState(false);
  const [syncingLicense, setSyncingLicense] = useState(false);

  const loadModules = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getSuperAdminModulesApi({ search });
      setModules(data);
    } catch {
      toast.error('Failed to load platform modules catalog.', 'Catalog Error');
    } finally {
      setLoading(false);
    }
  }, [search, toast]);

  const loadTenants = useCallback(async () => {
    try {
      setLoadingTenants(true);
      const res = await apiFetch('/super-admin/tenants');
      const list = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
      setTenants(list);
      if (list.length > 0 && !selectedTenantId) {
        setSelectedTenantId(list[0].id);
      }
    } catch {
      toast.error('Failed to load tenants list.', 'Tenant Error');
    } finally {
      setLoadingTenants(false);
    }
  }, [selectedTenantId, toast]);

  const loadTenantLicenses = useCallback(async (tenantId: string) => {
    if (!tenantId) return;
    try {
      const res = await apiFetch(`/tenants/modules?tenant_id=${tenantId}`);
      setTenantModules(res?.success && Array.isArray(res.modules) ? res.modules : []);
    } catch {
      setTenantModules([]);
    }
  }, []);

  useEffect(() => {
    loadModules();
    loadTenants();
  }, [loadModules, loadTenants]);

  useEffect(() => {
    if (selectedTenantId) loadTenantLicenses(selectedTenantId);
  }, [selectedTenantId, loadTenantLicenses]);

  const handleDelete = async (mod: PlatformModuleRecord) => {
    if (mod.is_core) {
      toast.warning(`Core system module "${mod.name}" is protected and cannot be deleted.`, 'Protected Module');
      return;
    }
    if (!window.confirm(`Are you sure you want to delete module "${mod.name}"? This action cannot be undone.`)) return;

    try {
      const res = await deletePlatformModuleApi(mod.id);
      if (res?.success) {
        toast.success(`Module "${mod.name}" was permanently removed from the catalog.`, 'Module Deleted');
        loadModules();
      } else {
        toast.error(res?.message || 'Failed to delete module.', 'Delete Failed');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Error deleting module.', 'Error');
    }
  };

  const handleToggleLicense = async (modId: string) => {
    if (!selectedTenantId) return;
    const isCurrentlyActive = tenantModules.includes(modId);
    const next = isCurrentlyActive ? tenantModules.filter((m) => m !== modId) : [...tenantModules, modId];
    setTenantModules(next);
    setSyncingLicense(true);

    try {
      const res = await apiFetch('/tenants/modules', {
        method: 'PUT',
        body: JSON.stringify({ tenant_id: selectedTenantId, modules: next }),
      });
      if (res?.success) {
        toast.success(
          `Module "${modId}" license ${isCurrentlyActive ? 'revoked from' : 'granted to'} tenant.`,
          isCurrentlyActive ? 'License Revoked' : 'License Granted'
        );
        loadModules();
      } else {
        setTenantModules(tenantModules);
        toast.error(res?.message || 'Failed to update license.', 'License Error');
      }
    } catch (err: any) {
      setTenantModules(tenantModules);
      toast.error(err?.message || 'Network error updating license.', 'Network Error');
    } finally {
      setSyncingLicense(false);
    }
  };

  const categories = ['All', ...Array.from(new Set(modules.map((m) => m.category)))];
  const filteredModules = modules.filter((m) => {
    const matchCat = selectedCategory === 'All' || m.category === selectedCategory;
    const matchSearch = !search || m.name.toLowerCase().includes(search.toLowerCase()) || m.description.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="space-y-4 max-w-7xl mx-auto font-sans pb-6">
      {/* Header Bar */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-xs hover:border-slate-300/80 transition-all flex flex-col md:flex-row md:items-center justify-between gap-5 relative overflow-hidden">
        <div className="space-y-1 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-subtle text-brand text-[11px] font-extrabold uppercase tracking-wider mb-1">
            <Layers className="w-3.5 h-3.5" />
            <span>{translateText('Platform Ecosystem Management')}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
            {translateText('Platform Modules Catalog')}
          </h1>
          <p className="text-xs text-slate-500 font-medium">{translateText('Create, edit, delete, and license dynamic modules across tenant workspaces.')}</p>
        </div>

        <div className="flex items-center gap-2.5 relative z-10">
          {sectionTab === 'modules' && (
            <button
              type="button"
              onClick={() => { setSelectedModule(null); setModalOpen(true); }}
              className="px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover active:scale-98 text-white text-xs font-black shadow-md shadow-brand/20 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{translateText('Register New Module')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Top Section Switch: Platform Modules | Feature Flags & Beta */}
      <div className="inline-flex p-1 bg-white border border-slate-200/80 rounded-2xl text-xs font-bold gap-1 shadow-xs">
        <button
          type="button"
          onClick={() => setSectionTab('modules')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            sectionTab === 'modules'
              ? 'bg-brand text-white shadow-xs font-extrabold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Layers className={`w-4 h-4 ${sectionTab === 'modules' ? 'text-white' : 'text-brand'}`} />
          <span>{translateText('Platform Modules')}</span>
        </button>
        <button
          type="button"
          onClick={() => setSectionTab('flags')}
          className={`px-4 py-2 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            sectionTab === 'flags'
              ? 'bg-brand text-white shadow-xs font-extrabold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Flag className={`w-4 h-4 ${sectionTab === 'flags' ? 'text-white' : 'text-brand'}`} />
          <span>{translateText('Feature Flags & Beta')}</span>
        </button>
      </div>

      {sectionTab === 'flags' ? (
        <FeatureFlagsConsole />
      ) : (
        <>
      {/* Tabs & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex p-1 bg-white border border-slate-200/80 rounded-2xl text-xs font-bold gap-1 shadow-2xs self-start">
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${activeTab === 'catalog' ? 'bg-brand text-white shadow-xs font-extrabold' : 'text-slate-500 hover:text-slate-900'}`}
          >
            <Layers className={`w-3.5 h-3.5 ${activeTab === 'catalog' ? 'text-white' : 'text-brand'}`} />
            <span>{translateText('Ecosystem Catalog')} ({modules.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('licensing')}
            className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${activeTab === 'licensing' ? 'bg-brand text-white shadow-xs font-extrabold' : 'text-slate-500 hover:text-slate-900'}`}
          >
            <Sliders className={`w-3.5 h-3.5 ${activeTab === 'licensing' ? 'text-white' : 'text-brand'}`} />
            <span>{translateText('Tenant Licensing')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('matrix')}
            className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer ${activeTab === 'matrix' ? 'bg-brand text-white shadow-xs font-extrabold' : 'text-slate-500 hover:text-slate-900'}`}
          >
            <ShieldAlert className={`w-3.5 h-3.5 ${activeTab === 'matrix' ? 'text-white' : 'text-brand'}`} />
            <span>{translateText('Control Matrix')}</span>
          </button>
        </div>

        {activeTab === 'catalog' ? (
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={translateText('Search modules...')}
                className="pl-8 pr-3 py-1.5 bg-white border border-slate-200/80 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-brand outline-hidden shadow-2xs"
              />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200/80 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-brand outline-hidden cursor-pointer shadow-2xs"
            >
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200/80 shadow-2xs">
            <Building2 className="w-4 h-4 text-slate-400" />
            <select
              value={selectedTenantId}
              onChange={(e) => setSelectedTenantId(e.target.value)}
              className="bg-transparent text-xs font-bold text-slate-800 focus:ring-2 focus:ring-brand outline-hidden cursor-pointer max-w-[260px] truncate"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>{t.name} ({t.client_tier?.replace('_', ' ') || 'standard'})</option>
              ))}
            </select>
            {syncingLicense && <Loader2 className="w-4 h-4 animate-spin text-brand" />}
          </div>
        )}
      </div>

      {/* Grid of Dynamic Module Cards */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-2 text-slate-400">
          <Loader2 className="w-6 h-6 animate-spin text-brand" />
          <span className="text-xs font-bold">{translateText('Loading modules from database...')}</span>
        </div>
      ) : activeTab === 'matrix' ? (
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200 text-[10px] uppercase font-black text-slate-500">
                  <th className="px-4 py-3">{translateText('Module')}</th>
                  <th className="px-4 py-3">{translateText('Category')}</th>
                  <th className="px-4 py-3">{translateText('Active Tenants')}</th>
                  <th className="px-4 py-3">{translateText('Status')}</th>
                  <th className="px-4 py-3 text-right">{translateText('Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {modules.map((mod) => (
                  <tr key={mod.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-extrabold text-slate-900">{translateText(mod.name)}</div>
                      <code className="text-[10px] text-slate-500">{mod.id}</code>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-600">{mod.category}</td>
                    <td className="px-4 py-3 font-bold text-slate-800">{mod.adoption_count ?? 0}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                          mod.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {mod.is_active ? translateText('Active') : translateText('Kill-Switch Off')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            setDiagnosticsOpen(true);
                            setLoadingDiagnostics(true);
                            try {
                              const res = await getPlatformModuleDiagnosticsApi(mod.id);
                              setDiagnosticsData(res?.data ?? null);
                            } catch {
                              setDiagnosticsData(null);
                            } finally {
                              setLoadingDiagnostics(false);
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Activity className="w-3.5 h-3.5 text-brand" />
                          <span>{translateText('Diagnostics')}</span>
                        </button>
                        {!mod.is_core && (
                          <button
                            type="button"
                            onClick={() => setKillSwitchTarget(mod)}
                            className={`px-2.5 py-1.5 rounded-xl font-bold inline-flex items-center gap-1 cursor-pointer ${
                              mod.is_active
                                ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span>{mod.is_active ? translateText('Kill-Switch') : translateText('Enable')}</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredModules.map((mod) => {
            const IconComp = ICON_MAP[mod.icon] || Layers;
            const isLicensed = tenantModules.includes(mod.id);

            return (
              <ModuleCard
                key={mod.id}
                name={mod.name}
                category={mod.category}
                icon={IconComp}
                logoUrl={mod.logo_url || undefined}
                description={mod.description}
                cardBg={mod.card_bg || undefined}
                size={activeTab === 'catalog' ? 'standard' : 'compact'}
                statusDot={mod.is_active}
                isSelected={activeTab === 'licensing' && isLicensed}
                onClick={activeTab === 'licensing' ? () => handleToggleLicense(mod.id) : () => { setSelectedModule(mod); setModalOpen(true); }}
                actionSlot={
                  activeTab === 'catalog' ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={async (e) => {
                          e.stopPropagation();
                          setDiagnosticsOpen(true);
                          setLoadingDiagnostics(true);
                          try {
                            const res = await getPlatformModuleDiagnosticsApi(mod.id);
                            setDiagnosticsData(res?.data ?? null);
                          } catch {
                            setDiagnosticsData(null);
                          } finally {
                            setLoadingDiagnostics(false);
                          }
                        }}
                        title={translateText('Module Diagnostics')}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-brand hover:bg-white/80 transition-colors cursor-pointer border border-transparent hover:border-slate-200"
                      >
                        <Activity className="w-3.5 h-3.5" />
                      </button>
                      {!mod.is_core && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setKillSwitchTarget(mod); }}
                          title={mod.is_active ? translateText('Emergency Kill-Switch') : translateText('Activate Module')}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer border border-transparent ${
                            mod.is_active
                              ? 'text-emerald-600 hover:text-rose-600 hover:bg-rose-50/80'
                              : 'text-rose-600 hover:text-emerald-600 hover:bg-emerald-50/80'
                          }`}
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setSelectedModule(mod); setModalOpen(true); }}
                        title={translateText('Edit Module Details')}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-brand hover:bg-white/80 transition-colors cursor-pointer border border-transparent hover:border-slate-200"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {!mod.is_core && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleDelete(mod); }}
                          title={translateText('Delete Module')}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50/80 transition-colors cursor-pointer border border-transparent hover:border-rose-200"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ) : (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold flex items-center gap-1 border ${isLicensed ? 'bg-brand text-white border-transparent' : 'bg-slate-200 text-slate-500 border-slate-200'}`}>
                      {isLicensed ? <><CheckCircle2 className="w-2.5 h-2.5" />{translateText('Active')}</> : <><Lock className="w-2.5 h-2.5" />{translateText('Off')}</>}
                    </span>
                  )
                }
                footerSlot={
                  activeTab === 'catalog' ? (
                    <div className="flex items-center justify-between w-full text-[10px] font-bold">
                      <span className={`px-2 py-0.5 rounded-full ${mod.bg_pill || 'bg-slate-100 text-slate-700'}`}>{mod.monogram}</span>
                      <span className="text-slate-400">{mod.adoption_count ?? 0} {translateText('active tenants')}</span>
                    </div>
                  ) : undefined
                }
              />
            );
          })}
        </div>
      )}

      {/* Modal for Creating & Editing Modules */}
      <PlatformModuleModal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); setSelectedModule(null); }}
        module={selectedModule}
        onSaved={loadModules}
      />

      <ConfirmDialog
        isOpen={Boolean(killSwitchTarget)}
        onClose={() => setKillSwitchTarget(null)}
        onConfirm={async () => {
          if (!killSwitchTarget) return;
          try {
            const nextActive = !killSwitchTarget.is_active;
            await updatePlatformModuleApi(killSwitchTarget.id, { is_active: nextActive });
            toast.success(
              nextActive
                ? translateText('Module activated across platform.')
                : translateText('Emergency kill-switch enabled for module.')
            );
            setKillSwitchTarget(null);
            await loadModules();
          } catch (err: any) {
            toast.error(err?.message || translateText('Operation failed.'));
            setKillSwitchTarget(null);
          }
        }}
        variant={killSwitchTarget?.is_active ? 'danger' : 'info'}
        title={killSwitchTarget?.is_active ? translateText('Activate Emergency Kill-Switch') : translateText('Re-enable Module')}
        description={
          killSwitchTarget
            ? `${killSwitchTarget.name} (${killSwitchTarget.adoption_count ?? 0} active tenants)`
            : ''
        }
        confirmText={killSwitchTarget?.is_active ? translateText('Disable Module') : translateText('Enable Module')}
      />

      {diagnosticsOpen && (
        <div className="fixed inset-0 z-[9999] flex justify-end bg-slate-900/40 backdrop-blur-xs font-sans">
          <div className="bg-white w-full max-w-md h-full p-6 shadow-2xl border-l border-slate-200 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-brand" />
                  <h3 className="text-base font-black text-slate-900">{translateText('Module Diagnostics')}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDiagnosticsOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {loadingDiagnostics ? (
                <div className="py-16 flex justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-brand" />
                </div>
              ) : diagnosticsData ? (
                <div className="space-y-3 text-xs">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="font-black text-sm text-slate-900">{diagnosticsData.name}</div>
                    <div className="text-slate-500 font-semibold mt-0.5">
                      {diagnosticsData.module_id} • {diagnosticsData.category}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-2xl border border-slate-200">
                      <div className="text-[10px] font-bold text-slate-500 uppercase">{translateText('Active Tenants')}</div>
                      <div className="text-xl font-black text-slate-900 mt-1">{diagnosticsData.active_tenants}</div>
                    </div>
                    <div className="p-3 rounded-2xl border border-slate-200">
                      <div className="text-[10px] font-bold text-slate-500 uppercase">{translateText('24h 5xx Errors')}</div>
                      <div className="text-xl font-black text-rose-600 mt-1">{diagnosticsData.errors_24h}</div>
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl border border-slate-200 space-y-1.5">
                    <div className="text-[10px] font-bold text-slate-500 uppercase">{translateText('Prerequisites')}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {diagnosticsData.prerequisites.map((p) => (
                        <span key={p} className="px-2 py-0.5 rounded-md bg-brand-subtle text-brand font-bold">
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-xs text-slate-400 font-semibold">{translateText('No diagnostics available.')}</div>
              )}
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
