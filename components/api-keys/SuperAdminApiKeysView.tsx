/**
 * Author: Antigravity Team
 * Date: 2026-12-08
 * Task: Redesign Developer API Keys to compact OONE Enterprise Light Mode with pinned sections and table columns
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Key,
  Plus,
  Trash2,
  Power,
  RefreshCw,
  Smartphone,
  Laptop,
  Store,
  Boxes,
  Server,
  Sparkles,
  Copy,
  Check,
  ShieldCheck,
  Layers,
  Users,
  Code2,
  Activity,
} from 'lucide-react';
import {
  getApiKeysApi,
  createApiKeyApi,
  deleteApiKeyApi,
  toggleApiKeyApi,
} from '@/lib/api/auth';
import {
  getApiClientsApi,
  createApiClientApi,
  deleteApiClientApi,
  toggleApiClientApi,
  regenerateApiClientKeyApi,
  ApiClientItem,
  ApiClientType,
} from '@/lib/api/apiClients';
import { ApiRequestLogsStudioView } from '@/components/telemetry';
import { CreateApiKeyModal } from './CreateApiKeyModal';
import { RevealApiKeyModal, NewKeyData } from './RevealApiKeyModal';
import { ApiQuickstartSnippet } from './ApiQuickstartSnippet';
import { CreateApiClientModal } from './CreateApiClientModal';
import { RevealClientKeyModal } from './RevealClientKeyModal';
import { useToast, useConfirm, useTranslation } from '@/components/common';
import { StudioSubSidebar } from '@/components/common/StudioSubSidebar';

export interface ApiKeyItem {
  id: string;
  name: string;
  key_prefix: string;
  permissions?: string[];
  last_used_at?: string;
  expires_at?: string;
  is_active: boolean;
}

export function SuperAdminApiKeysView() {
  const toast = useToast();
  const confirm = useConfirm();
  const { translateText } = useTranslation();

  // Active Main Tab: Client Apps (X-App-Key) vs Personal Secret Keys vs Telemetry
  const [activeTab, setActiveTab] = useState<'clients' | 'personal' | 'telemetry'>('clients');

  // Tab 1: API Clients State
  const [clients, setClients] = useState<ApiClientItem[]>([]);
  const [loadingClients, setLoadingClients] = useState(true);
  const [showCreateClientModal, setShowCreateClientModal] = useState(false);
  const [creatingClient, setCreatingClient] = useState(false);
  const [revealedClient, setRevealedClient] = useState<ApiClientItem | null>(null);

  // Tab 2: Personal Secret API Keys State
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [loadingKeys, setLoadingKeys] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [expiryDays, setExpiryDays] = useState('90');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>(['*']);
  const [creating, setCreating] = useState(false);
  const [newKeyData, setNewKeyData] = useState<NewKeyData | null>(null);
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);

  const fetchClients = useCallback(async () => {
    try {
      setLoadingClients(true);
      const res = await getApiClientsApi();
      if (res?.data && Array.isArray(res.data)) {
        setClients(res.data);
      } else {
        setClients([]);
      }
    } catch (err: any) {
      console.error('Failed to load API clients:', err);
      toast.error(err?.message || 'Failed to load client applications.');
      setClients([]);
    } finally {
      setLoadingClients(false);
    }
  }, [toast]);

  const fetchKeys = useCallback(async () => {
    try {
      setLoadingKeys(true);
      const res = await getApiKeysApi();
      if (res.status === 'success' && res.data) {
        setKeys(res.data);
      } else {
        setKeys([]);
      }
    } catch (err: any) {
      console.error('Failed to load API keys:', err);
      setKeys([]);
    } finally {
      setLoadingKeys(false);
    }
  }, []);

  useEffect(() => {
    fetchClients();
    fetchKeys();
  }, [fetchClients, fetchKeys]);

  // Client App Handlers
  const handleCreateClient = async (data: { name: string; client_type: ApiClientType; client_key?: string }) => {
    try {
      setCreatingClient(true);
      const res = await createApiClientApi(data);
      if (res?.data) {
        toast.success(`Client application "${res.data.name}" registered successfully.`);
        setShowCreateClientModal(false);
        setRevealedClient(res.data);
        await fetchClients();
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to register client application.');
    } finally {
      setCreatingClient(false);
    }
  };

  const handleToggleClient = async (id: number) => {
    try {
      const res = await toggleApiClientApi(id);
      toast.success(res?.message || 'Client status toggled.');
      await fetchClients();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to toggle client status.');
    }
  };

  const handleRegenerateClientKey = async (client: ApiClientItem) => {
    const confirmed = await confirm({
      title: translateText('Regenerate App Key'),
      description: `${translateText('Are you sure you want to regenerate the client key for')} "${client.name}"? ${translateText('Active terminals using the old key will be required to update their X-App-Key header immediately.')}`,
      variant: 'warning',
      confirmText: translateText('Regenerate Key'),
      cancelText: translateText('Cancel'),
    });

    if (!confirmed) return;

    try {
      const res = await regenerateApiClientKeyApi(client.id);
      if (res?.data) {
        toast.success(`Key regenerated for "${client.name}".`);
        setRevealedClient(res.data);
        await fetchClients();
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to regenerate client key.');
    }
  };

  const handleDeleteClient = async (client: ApiClientItem) => {
    const confirmed = await confirm({
      title: translateText('Delete Client Application'),
      description: `${translateText('Are you sure you want to permanently delete')} "${client.name}"? ${translateText('All associated device tokens and X-App-Key credentials will be revoked immediately.')}`,
      variant: 'danger',
      confirmText: translateText('Delete Client'),
      cancelText: translateText('Cancel'),
    });

    if (!confirmed) return;

    try {
      const res = await deleteApiClientApi(client.id);
      toast.success(res?.message || `Client "${client.name}" deleted.`);
      await fetchClients();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete client application.');
    }
  };

  // Personal Key Handlers
  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyName.trim()) return;

    setCreating(true);
    try {
      const res = await createApiKeyApi({
        name: keyName,
        permissions: selectedPermissions,
        expires_in_days: expiryDays === 'never' ? undefined : Number(expiryDays),
      });

      if (res.status === 'success') {
        setNewKeyData({
          key: res.plain_text_key,
          name: res.data.name,
          expires_at: res.data.expires_at,
        });
        setShowCreateModal(false);
        setKeyName('');
        setSelectedPermissions(['*']);
        fetchKeys();
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to generate API Key.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleKey = async (id: string) => {
    try {
      await toggleApiKeyApi(id);
      fetchKeys();
    } catch (err: any) {
      toast.error(err.message || 'Failed to toggle API Key.');
    }
  };

  const handleDeleteKey = async (id: string, name: string) => {
    const confirmed = await confirm({
      title: translateText('Revoke Secret Key'),
      description: `${translateText('Are you sure you want to permanently revoke and delete the API Key')} "${name}"? ${translateText('External integrations using this key will immediately lose access.')}`,
      variant: 'danger',
      confirmText: translateText('Revoke Key'),
      cancelText: translateText('Cancel'),
    });
    if (!confirmed) return;

    try {
      await deleteApiKeyApi(id);
      toast.success(`Key "${name}" deleted successfully.`);
      fetchKeys();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete API Key.');
    }
  };

  const handleCopyText = (text: string, id: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedKeyId(id);
      setTimeout(() => setCopiedKeyId(null), 2000);
      toast.success('Copied to clipboard!');
    }
  };

  const getClientTypeBadge = (type: ApiClientType) => {
    switch (type) {
      case 'mobile_pos':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Store className="w-3 h-3 text-emerald-600" />
            <span>Flutter POS</span>
          </span>
        );
      case 'web':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-blue-50 text-blue-700 border border-blue-200">
            <Laptop className="w-3 h-3 text-blue-600" />
            <span>Web Console</span>
          </span>
        );
      case 'kiosk':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-purple-50 text-purple-700 border border-purple-200">
            <Smartphone className="w-3 h-3 text-purple-600" />
            <span>Kiosk Terminal</span>
          </span>
        );
      case 'integration':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-amber-50 text-amber-700 border border-amber-200">
            <Boxes className="w-3 h-3 text-amber-600" />
            <span>ERP Integration</span>
          </span>
        );
      case 'service':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-slate-100 text-slate-700 border border-slate-200">
            <Server className="w-3 h-3 text-slate-600" />
            <span>Microservice</span>
          </span>
        );
    }
  };

  const totalConnectedSessions = clients.reduce((acc, c) => acc + (c.user_sessions_count || 0), 0);
  const activeClientsCount = clients.filter((c) => c.is_active).length;

  const sampleKey = newKeyData?.key || 'cb_live_e9a8f7c6b5a4d3e2f1029384756abcdef1234567';
  const baseApiUrl = typeof window !== 'undefined' ? (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1') : 'http://localhost:8080/api/v1';

  return (
    <div className="flex flex-col gap-3 w-full font-sans text-slate-800 md:h-[calc(100vh-5.5rem)] md:overflow-hidden pb-4 md:pb-0">
      {/* 1. Pinned Top Section: Compact OONE Command Header + KPI Strip */}
      <div className="shrink-0 space-y-2.5">
        <div className="bg-white border border-slate-200/80 rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-subtle text-brand border border-brand-border/60 flex items-center justify-center shrink-0">
              <Key className="w-4.5 h-4.5 text-brand" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-black text-slate-900 tracking-tight">
                  {translateText('Developer API Keys')}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[0.6875rem] font-extrabold bg-brand-subtle text-brand border border-brand-border/60 inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-brand" />
                  <span>{translateText('Platform Cryptography')}</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5 truncate">
                {translateText('Register authorized client applications, issue public')} <code>X-App-Key</code> {translateText('gateway credentials, and manage personal merchant secret tokens.')}
              </p>
            </div>
          </div>

          {/* Action Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (activeTab === 'clients') fetchClients();
                if (activeTab === 'personal') fetchKeys();
              }}
              disabled={loadingClients || loadingKeys}
              className="p-2 rounded-xl bg-slate-50 border border-slate-200/80 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
              title={translateText('Refresh API Credentials')}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingClients || loadingKeys ? 'animate-spin text-brand' : ''}`} />
            </button>

            {activeTab === 'clients' ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowCreateClientModal(true)}
                className="px-3.5 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-xs transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{translateText('Register Client App')}</span>
              </motion.button>
            ) : activeTab === 'personal' ? (
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowCreateModal(true)}
                className="px-3.5 py-1.5 rounded-xl bg-brand hover:bg-brand-hover text-white font-bold text-xs transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{translateText('Generate Secret Key')}</span>
              </motion.button>
            ) : null}
          </div>
        </div>

        {/* 2. Pinned Compact 4-Column KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {/* Metric 1: Registered Client Apps */}
          <motion.div
            whileHover={{ y: -2 }}
            className="bg-white px-3 py-2 rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:border-brand-border transition-colors flex items-center justify-between gap-2 select-none"
          >
            <div className="min-w-0">
              <p className="text-[0.6875rem] font-bold text-slate-500 truncate">
                {translateText('Registered Client Apps')}
              </p>
              <p className="font-black text-slate-900 tracking-tight text-lg leading-snug truncate">
                {loadingClients ? '...' : clients.length}{' '}
                <span className="text-xs font-semibold text-slate-400">{translateText('Apps')}</span>
              </p>
            </div>
            <div className="w-8 h-8 rounded-xl bg-brand-subtle border border-brand-border/60 text-brand flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
          </motion.div>

          {/* Metric 2: Active Apps */}
          <motion.div
            whileHover={{ y: -2 }}
            className="bg-white px-3 py-2 rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:border-emerald-300 transition-colors flex items-center justify-between gap-2 select-none"
          >
            <div className="min-w-0">
              <p className="text-[0.6875rem] font-bold text-slate-500 truncate">
                {translateText('Active Authorized Apps')}
              </p>
              <p className="font-black text-slate-900 tracking-tight text-lg leading-snug truncate">
                {loadingClients ? '...' : activeClientsCount}{' '}
                <span className="text-xs font-semibold text-emerald-600">{translateText('Online')}</span>
              </p>
            </div>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200/70 text-emerald-600 flex items-center justify-center shrink-0">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
              </span>
            </div>
          </motion.div>

          {/* Metric 3: Connected Sessions */}
          <motion.div
            whileHover={{ y: -2 }}
            className="bg-white px-3 py-2 rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:border-sky-300 transition-colors flex items-center justify-between gap-2 select-none"
          >
            <div className="min-w-0">
              <p className="text-[0.6875rem] font-bold text-slate-500 truncate">
                {translateText('Active Device Sessions')}
              </p>
              <p className="font-black text-slate-900 tracking-tight text-lg leading-snug truncate">
                {loadingClients ? '...' : totalConnectedSessions}{' '}
                <span className="text-xs font-semibold text-slate-400">{translateText('Devices')}</span>
              </p>
            </div>
            <div className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-200/70 text-sky-600 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </motion.div>

          {/* Metric 4: Gateway Security Scheme */}
          <motion.div
            whileHover={{ y: -2 }}
            className="bg-white px-3 py-2 rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] hover:border-violet-300 transition-colors flex items-center justify-between gap-2 select-none"
          >
            <div className="min-w-0">
              <p className="text-[0.6875rem] font-bold text-slate-500 truncate">
                {translateText('Gateway Validation')}
              </p>
              <p className="font-black text-slate-900 tracking-tight text-lg leading-snug truncate">
                SHA-256{' '}
                <span className="text-xs font-semibold text-emerald-600">{translateText('Enforced')}</span>
              </p>
            </div>
            <div className="w-8 h-8 rounded-xl bg-violet-50 border border-violet-200/70 text-violet-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </motion.div>
        </div>
      </div>

      {/* 3. Pinned Sub-Sidebar + Independently Scrollable Tab Content */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row gap-3.5 items-stretch md:overflow-hidden">
        <div className="shrink-0 md:overflow-y-auto custom-scrollbar">
          <StudioSubSidebar
            title="API Keys Studio"
            subtitle="Credentials & Request Telemetry"
            activeId={activeTab}
            onChange={setActiveTab}
            items={[
              {
                id: 'clients',
                label: 'Platform Client Apps',
                description: 'Public X-App-Key gateway apps',
                icon: Layers,
                badge: clients.length,
              },
              {
                id: 'personal',
                label: 'Personal Secret Keys',
                description: 'Merchant & developer API tokens',
                icon: Key,
                badge: keys.length,
              },
              {
                id: 'telemetry',
                label: 'API Traffic & Telemetry',
                description: 'Latency & gateway traffic logs',
                icon: Activity,
                badge: translateText('Live'),
              },
            ]}
          />
        </div>

        <div className="flex-1 min-w-0 min-h-0 w-full md:overflow-y-auto custom-scrollbar md:pr-1 pb-4 space-y-4">

      {/* 4. Tab 1: Platform Client Apps Directory */}
      {activeTab === 'clients' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wider">
                {translateText('Registered Application Clients')}
              </h2>
              <p className="text-xs text-slate-500 font-medium truncate">
                {translateText('Each client application receives a unique 64-character SHA-256 client key verified at the Nginx Gateway layer.')}
              </p>
            </div>
            <button
              onClick={fetchClients}
              className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-600 transition-colors cursor-pointer shrink-0"
              title={translateText('Refresh Client Apps')}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingClients ? 'animate-spin text-brand' : ''}`} />
            </button>
          </div>

          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full min-w-[1040px] text-left text-xs border-collapse">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-400 font-black uppercase text-[0.6875rem] tracking-wider">
                <tr>
                  <th className="sticky left-0 z-30 bg-slate-50 w-[280px] min-w-[280px] max-w-[280px] py-2.5 px-4 whitespace-nowrap border-r border-slate-200/80 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.04)]">
                    {translateText('Application Name')}
                  </th>
                  <th className="sticky left-[280px] z-30 bg-slate-50 w-[160px] min-w-[160px] max-w-[160px] py-2.5 px-4 text-center whitespace-nowrap border-r border-slate-200 shadow-[4px_0_10px_-3px_rgba(0,0,0,0.06)]">
                    {translateText('Actions')}
                  </th>
                  <th className="py-2.5 px-4 min-w-[155px] whitespace-nowrap">{translateText('Architecture Type')}</th>
                  <th className="py-2.5 px-4 min-w-[240px] whitespace-nowrap">{translateText('Public App Key')} (X-App-Key)</th>
                  <th className="py-2.5 px-4 min-w-[130px] whitespace-nowrap">{translateText('Active Sessions')}</th>
                  <th className="py-2.5 px-4 min-w-[115px] whitespace-nowrap">{translateText('Status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingClients ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400 font-bold">
                      <RefreshCw className="w-5 h-5 animate-spin mx-auto text-brand mb-2" />
                      {translateText('Loading authorized client applications...')}
                    </td>
                  </tr>
                ) : clients.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center space-y-2.5">
                      <div className="w-10 h-10 rounded-xl bg-brand-subtle text-brand flex items-center justify-center mx-auto">
                        <Layers className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-bold text-slate-700">{translateText('No Client Applications Registered Yet')}</p>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto">
                        {translateText('Click "+ Register Client App" to issue public credentials for Flutter POS registers, mobile apps, or headless webhooks.')}
                      </p>
                    </td>
                  </tr>
                ) : (
                  clients.map((client) => (
                    <tr key={client.id} className="group hover:bg-slate-50/80 transition-colors">
                      {/* PINNED LEFT 1: Name & UUID */}
                      <td className="sticky left-0 z-20 bg-white group-hover:bg-slate-50 w-[280px] min-w-[280px] max-w-[280px] py-2.5 px-4 whitespace-nowrap border-r border-slate-200/80 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.04)] transition-colors">
                        <div className="space-y-0.5 min-w-0">
                          <p className="font-extrabold text-slate-900 text-xs truncate" title={client.name}>{client.name}</p>
                          <p className="font-mono text-[0.6875rem] text-slate-400 truncate" title={client.uuid}>UUID: {client.uuid}</p>
                        </div>
                      </td>

                      {/* PINNED LEFT 2: Actions */}
                      <td className="sticky left-[280px] z-20 bg-white group-hover:bg-slate-50 w-[160px] min-w-[160px] max-w-[160px] py-2.5 px-4 text-center whitespace-nowrap border-r border-slate-200 shadow-[4px_0_10px_-3px_rgba(0,0,0,0.06)] transition-colors">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setRevealedClient(client)}
                            className="p-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
                            title="View Snippets &amp; Credentials"
                          >
                            <Code2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRegenerateClientKey(client)}
                            className="p-1.5 rounded-xl border border-slate-200 hover:bg-amber-50 text-amber-700 transition-colors cursor-pointer"
                            title="Regenerate Client Key"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleClient(client.id)}
                            className={`p-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              client.is_active ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-emerald-50 text-emerald-700'
                            }`}
                            title={client.is_active ? 'Suspend Client' : 'Activate Client'}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteClient(client)}
                            className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-all cursor-pointer"
                            title="Delete Client Application"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>

                      {/* Architecture Type */}
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        {getClientTypeBadge(client.client_type)}
                      </td>

                      {/* Public Client Key */}
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-mono text-xs">
                          <span className="bg-slate-50 border border-slate-200/80 px-2 py-0.5 rounded-lg text-slate-800 font-bold" title={client.client_key}>
                            {client.client_key.length > 24 ? `${client.client_key.substring(0, 20)}...` : client.client_key}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(client.client_key, `client-${client.id}`)}
                            className="text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                            title="Copy App Key"
                          >
                            {copiedKeyId === `client-${client.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Active Sessions */}
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold text-slate-700 bg-slate-50 border border-slate-200/80 px-2 py-0.5 rounded-lg">
                          <Users className="w-3 h-3 text-slate-400" />
                          <span>{client.user_sessions_count ?? 0}</span>
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        {client.is_active ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[0.6875rem] font-extrabold uppercase">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span>Active</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200 text-[0.6875rem] font-extrabold uppercase">
                            <span>Suspended</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Tab 2: Personal Secret API Keys Table Card */}
      {activeTab === 'personal' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wider">{translateText('Active Secret API Keys')}</h2>
                <p className="text-xs text-slate-500 font-medium truncate">{translateText('Keep your keys private and never expose them in client-side public code.')}</p>
              </div>
              <button
                onClick={fetchKeys}
                className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 text-slate-600 transition-colors cursor-pointer shrink-0"
                title={translateText('Refresh')}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingKeys ? 'animate-spin text-brand' : ''}`} />
              </button>
            </div>

            {loadingKeys ? (
              <div className="p-10 text-center text-xs text-slate-400 font-bold">{translateText('Loading Merchant API Keys...')}</div>
            ) : keys.length === 0 ? (
              <div className="p-10 text-center space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-brand-subtle text-brand flex items-center justify-center mx-auto">
                  <Key className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-slate-700">{translateText('No Merchant API Keys Generated Yet')}</p>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  {translateText('Create an API key to securely connect external webhooks, headless e-commerce storefronts, or backend inventory scripts.')}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full min-w-[960px] text-left text-xs border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-400 font-black uppercase text-[0.6875rem] tracking-wider">
                    <tr>
                      <th className="sticky left-0 z-30 bg-slate-50 min-w-[210px] py-2.5 px-4 whitespace-nowrap border-r border-slate-200 shadow-[4px_0_10px_-3px_rgba(0,0,0,0.06)]">
                        {translateText('Key Name')}
                      </th>
                      <th className="py-2.5 px-4 min-w-[160px] whitespace-nowrap">{translateText('Key Token Prefix')}</th>
                      <th className="py-2.5 px-4 min-w-[210px] whitespace-nowrap">{translateText('Permission Scopes')}</th>
                      <th className="py-2.5 px-4 min-w-[120px] whitespace-nowrap">{translateText('Last Used')}</th>
                      <th className="py-2.5 px-4 min-w-[120px] whitespace-nowrap">{translateText('Expires')}</th>
                      <th className="py-2.5 px-4 min-w-[100px] whitespace-nowrap">{translateText('Status')}</th>
                      <th className="sticky right-0 z-30 bg-slate-50 min-w-[110px] py-2.5 px-4 text-right whitespace-nowrap border-l border-slate-200 shadow-[-4px_0_10px_-3px_rgba(0,0,0,0.06)]">
                        {translateText('Actions')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {keys.map((k) => (
                      <tr key={k.id} className="group hover:bg-slate-50/80 transition-colors">
                        <td className="sticky left-0 z-20 bg-white group-hover:bg-slate-50 min-w-[210px] py-2.5 px-4 font-bold text-slate-900 whitespace-nowrap border-r border-slate-200/80 shadow-[4px_0_10px_-3px_rgba(0,0,0,0.06)] transition-colors">
                          {k.name}
                        </td>
                        <td className="py-2.5 px-4 font-mono font-bold text-slate-600 whitespace-nowrap">
                          <code className="px-2 py-0.5 rounded-lg bg-slate-50 border border-slate-200/80">{k.key_prefix}</code>
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <div className="flex flex-wrap gap-1">
                            {Array.isArray(k.permissions) && k.permissions.includes('*') ? (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[0.6875rem] font-extrabold">
                                Full Admin Access (*)
                              </span>
                            ) : (
                              k.permissions?.map((p: string) => (
                                <span key={p} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[0.6875rem] font-bold">
                                  {p}
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-slate-500 font-medium whitespace-nowrap">
                          {k.last_used_at ? new Date(k.last_used_at).toLocaleDateString() : 'Never'}
                        </td>
                        <td className="py-2.5 px-4 text-slate-500 font-medium whitespace-nowrap">
                          {k.expires_at ? new Date(k.expires_at).toLocaleDateString() : 'Never'}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          {k.is_active ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[0.6875rem] font-extrabold uppercase">
                              Active
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200 text-[0.6875rem] font-extrabold uppercase">
                              Disabled
                            </span>
                          )}
                        </td>
                        <td className="sticky right-0 z-20 bg-white group-hover:bg-slate-50 min-w-[110px] py-2.5 px-4 text-right whitespace-nowrap border-l border-slate-200/80 shadow-[-4px_0_10px_-3px_rgba(0,0,0,0.06)] transition-colors">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleToggleKey(k.id)}
                              className={`p-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                k.is_active ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-emerald-50 text-emerald-700'
                              }`}
                              title={k.is_active ? 'Disable API Key' : 'Enable API Key'}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteKey(k.id, k.name)}
                              className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition-all cursor-pointer"
                              title="Revoke &amp; Delete API Key"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <ApiQuickstartSnippet
            sampleKey={sampleKey}
            baseApiUrl={baseApiUrl}
            copied={Boolean(copiedKeyId === 'quickstart')}
            onCopy={(text) => handleCopyText(text, 'quickstart')}
          />
        </div>
      )}

      {/* 6. Tab 3: API Request Logs & Latency Telemetry Studio */}
      {activeTab === 'telemetry' && (
        <ApiRequestLogsStudioView />
      )}
        </div>
      </div>

      {/* Modals for Client Apps */}
      <CreateApiClientModal
        isOpen={showCreateClientModal}
        onClose={() => setShowCreateClientModal(false)}
        onSubmit={handleCreateClient}
        submitting={creatingClient}
      />

      <RevealClientKeyModal
        client={revealedClient}
        onClose={() => setRevealedClient(null)}
      />

      {/* Modals for Personal Keys */}
      <CreateApiKeyModal
        showCreateModal={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        keyName={keyName}
        setKeyName={setKeyName}
        expiryDays={expiryDays}
        setExpiryDays={setExpiryDays}
        selectedPermissions={selectedPermissions}
        setSelectedPermissions={setSelectedPermissions}
        onSubmit={handleCreateKey}
        creating={creating}
      />

      <RevealApiKeyModal
        newKeyData={newKeyData}
        onClose={() => setNewKeyData(null)}
        copied={Boolean(copiedKeyId === 'new-key')}
        onCopy={(text) => handleCopyText(text, 'new-key')}
      />
    </div>
  );
}
