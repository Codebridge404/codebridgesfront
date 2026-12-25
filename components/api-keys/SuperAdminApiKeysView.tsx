/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Super Admin API Keys view to match unique.md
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

export interface ApiKeyItem {
  id: string;
  name: string;
  key_prefix: string;
  permissions?: string[];
  last_used_at?: string;
  expires_at?: string;
  is_active: boolean;
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === 'object' && 'message' in err && typeof err.message === 'string') {
    return err.message;
  }
  return fallback;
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
    } catch (err: unknown) {
      console.error('Failed to load API clients:', err);
      toast.error(getErrorMessage(err, translateText('Failed to load client applications.')));
      setClients([]);
    } finally {
      setLoadingClients(false);
    }
  }, [toast, translateText]);

  const fetchKeys = useCallback(async () => {
    try {
      setLoadingKeys(true);
      const res = await getApiKeysApi();
      if (res.status === 'success' && res.data) {
        setKeys(res.data);
      } else {
        setKeys([]);
      }
    } catch (err: unknown) {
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
  const handleCreateClient = async (data: {
    name: string;
    client_type: ApiClientType;
    client_key?: string;
  }) => {
    try {
      setCreatingClient(true);
      const res = await createApiClientApi(data);
      if (res?.data) {
        toast.success(
          `${translateText('Client application')} "${res.data.name}" ${translateText('registered successfully.')}`
        );
        setShowCreateClientModal(false);
        setRevealedClient(res.data);
        await fetchClients();
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, translateText('Failed to register client application.')));
    } finally {
      setCreatingClient(false);
    }
  };

  const handleToggleClient = async (id: number) => {
    try {
      const res = await toggleApiClientApi(id);
      toast.success(res?.message || translateText('Client status toggled.'));
      await fetchClients();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, translateText('Failed to toggle client status.')));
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
        toast.success(`${translateText('Key regenerated for')} "${client.name}".`);
        setRevealedClient(res.data);
        await fetchClients();
      }
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, translateText('Failed to regenerate client key.')));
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
      toast.success(res?.message || `${translateText('Client')} "${client.name}" ${translateText('deleted.')}`);
      await fetchClients();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, translateText('Failed to delete client application.')));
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
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, translateText('Failed to generate API Key.')));
    } finally {
      setCreating(false);
    }
  };

  const handleToggleKey = async (id: string) => {
    try {
      await toggleApiKeyApi(id);
      fetchKeys();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, translateText('Failed to toggle API Key.')));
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
      toast.success(`${translateText('Key')} "${name}" ${translateText('deleted successfully.')}`);
      fetchKeys();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err, translateText('Failed to delete API Key.')));
    }
  };

  const handleCopyText = (text: string, id: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedKeyId(id);
      setTimeout(() => setCopiedKeyId(null), 2000);
      toast.success(translateText('Copied to clipboard!'));
    }
  };

  const getClientTypeBadge = (type: ApiClientType) => {
    switch (type) {
      case 'mobile_pos':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30">
            <Store className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            <span>{translateText('Flutter POS')}</span>
          </span>
        );
      case 'web':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-500/30">
            <Laptop className="w-3 h-3 text-blue-600 dark:text-blue-400" />
            <span>{translateText('Web Console')}</span>
          </span>
        );
      case 'kiosk':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-500/30">
            <Smartphone className="w-3 h-3 text-purple-600 dark:text-purple-400" />
            <span>{translateText('Kiosk Terminal')}</span>
          </span>
        );
      case 'integration':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-500/30">
            <Boxes className="w-3 h-3 text-amber-600 dark:text-amber-400" />
            <span>{translateText('ERP Integration')}</span>
          </span>
        );
      case 'service':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
            <Server className="w-3 h-3 text-slate-600 dark:text-slate-400" />
            <span>{translateText('Microservice')}</span>
          </span>
        );
    }
  };

  const totalConnectedSessions = clients.reduce((acc, c) => acc + (c.user_sessions_count || 0), 0);
  const activeClientsCount = clients.filter((c) => c.is_active).length;
  const activeKeysCount = keys.filter((k) => k.is_active).length;

  const sampleKey = newKeyData?.key || 'cb_live_e9a8f7c6b5a4d3e2f1029384756abcdef1234567';
  const baseApiUrl =
    typeof window !== 'undefined'
      ? process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1'
      : 'http://localhost:8080/api/v1';

  const kpiCards = [
    {
      key: 'clients',
      label: translateText('Registered Client Apps'),
      value: loadingClients ? '...' : clients.length,
      subtext: translateText('Apps'),
      subtextClass: 'text-slate-500 dark:text-slate-400',
      icon: Layers,
      gradient: 'from-blue-600 to-indigo-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.22),transparent_65%)]',
    },
    {
      key: 'active-clients',
      label: translateText('Active Authorized Apps'),
      value: loadingClients ? '...' : activeClientsCount,
      subtext: translateText('Online'),
      subtextClass: 'text-emerald-600 dark:text-emerald-400',
      icon: ShieldCheck,
      gradient: 'from-emerald-500 to-teal-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.22),transparent_65%)]',
    },
    {
      key: 'sessions',
      label: translateText('Active Device Sessions'),
      value: loadingClients ? '...' : totalConnectedSessions,
      subtext: translateText('Devices'),
      subtextClass: 'text-sky-600 dark:text-sky-400',
      icon: Users,
      gradient: 'from-sky-500 to-blue-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(14,165,233,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(14,165,233,0.22),transparent_65%)]',
    },
    {
      key: 'secret-keys',
      label: translateText('Active Secret Keys'),
      value: loadingKeys ? '...' : activeKeysCount,
      subtext: `${keys.length} ${translateText('Total')}`,
      subtextClass: 'text-violet-600 dark:text-violet-400',
      icon: Key,
      gradient: 'from-violet-600 to-purple-600',
      glow: 'bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.14),transparent_62%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.22),transparent_65%)]',
    },
  ];

  const tabItems: {
    id: 'clients' | 'personal' | 'telemetry';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge: string | number;
    isLive?: boolean;
  }[] = [
    {
      id: 'clients',
      label: translateText('Platform Client Apps'),
      icon: Layers,
      badge: clients.length,
    },
    {
      id: 'personal',
      label: translateText('Personal Secret Keys'),
      icon: Key,
      badge: keys.length,
    },
    {
      id: 'telemetry',
      label: translateText('API Traffic & Telemetry'),
      icon: Activity,
      badge: translateText('Live'),
      isLive: true,
    },
  ];

  return (
    <div className="space-y-3 w-full font-sans pb-8">
      {/* 1. Compact Executive Header */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="relative overflow-hidden bg-white dark:bg-[#111827] px-5 py-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.07),transparent_55%)] dark:bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.12),transparent_60%)]" />
        <div className="relative flex items-start sm:items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-600/25">
            <Key className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
                {translateText('API Keys')}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 text-[10px] font-extrabold uppercase inline-flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                <span>{translateText('Platform Cryptography')}</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold uppercase inline-flex items-center gap-1.5">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                </span>
                <span>
                  {activeClientsCount + activeKeysCount} {translateText('Active')} · SHA-256
                </span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 leading-relaxed">
              {translateText('Register authorized client applications, issue public')}{' '}
              <code className="font-mono text-slate-700 dark:text-slate-300">X-App-Key</code>{' '}
              {translateText('gateway credentials, and manage personal merchant secret tokens.')}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="relative flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              fetchClients();
              fetchKeys();
            }}
            disabled={loadingClients || loadingKeys}
            className="p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60"
            title={translateText('Refresh API Credentials')}
          >
            <RefreshCw
              className={`w-4 h-4 text-blue-600 dark:text-blue-400 ${
                loadingClients || loadingKeys ? 'animate-spin' : ''
              }`}
            />
          </button>

          {activeTab === 'personal' ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs transition-colors flex items-center gap-1.5 shadow-sm shadow-blue-600/25 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{translateText('Generate Secret Key')}</span>
            </motion.button>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowCreateClientModal(true)}
              className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs transition-colors flex items-center gap-1.5 shadow-sm shadow-blue-600/25 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{translateText('Register Client App')}</span>
            </motion.button>
          )}
        </div>
      </motion.div>

      {/* 2. Sleek Compact Animated 4-Column KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {kpiCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.key}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: idx * 0.04 }}
              whileHover={{ y: -3, transition: { type: 'spring', stiffness: 420, damping: 26 } }}
              className="group relative overflow-hidden px-3.5 py-2.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_24px_-10px_rgba(15,23,42,0.14)] dark:hover:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.45)] transition-shadow select-none"
            >
              <div className={`pointer-events-none absolute inset-0 ${card.glow}`} />
              <div className="relative flex items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                    {card.label}
                  </span>
                  <div className="mt-0.5 flex items-baseline gap-1.5">
                    <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-50 font-mono tabular-nums leading-none">
                      {card.value}
                    </span>
                    <span className={`text-[10px] font-semibold truncate ${card.subtextClass}`}>
                      {card.subtext}
                    </span>
                  </div>
                </div>
                <div
                  className={`w-8 h-8 rounded-xl bg-gradient-to-br ${card.gradient} text-white flex items-center justify-center shrink-0 shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* 3. Full-Width Segmented Tab Switcher */}
      <div className="bg-white dark:bg-[#111827] p-1.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabItems.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                  isActive
                    ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-600/25'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-black font-mono ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : tab.isLive
                        ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {tab.badge}
                </span>
              </button>
            );
          })}
        </div>

        <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>{translateText('Gateway Validation')}: SHA-256 {translateText('Enforced')}</span>
        </span>
      </div>

      {/* 4. Tab 1: Platform Client Apps Directory */}
      {activeTab === 'clients' && (
        <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-50 uppercase tracking-wider">
                {translateText('Registered Application Clients')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 truncate">
                {translateText(
                  'Each client application receives a unique 64-character SHA-256 client key verified at the Nginx Gateway layer.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={fetchClients}
              className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
              title={translateText('Refresh Client Apps')}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${
                  loadingClients ? 'animate-spin text-blue-600 dark:text-blue-400' : ''
                }`}
              />
            </button>
          </div>

          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full min-w-[1040px] text-left text-xs border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-900/90 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-black uppercase text-[0.6875rem] tracking-wider">
                <tr>
                  <th className="sticky left-0 z-30 bg-slate-50 dark:bg-slate-900 w-[280px] min-w-[280px] max-w-[280px] py-2.5 px-4 whitespace-nowrap border-r border-slate-200/80 dark:border-slate-800 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.04)]">
                    {translateText('Application Name')}
                  </th>
                  <th className="sticky left-[280px] z-30 bg-slate-50 dark:bg-slate-900 w-[160px] min-w-[160px] max-w-[160px] py-2.5 px-4 text-center whitespace-nowrap border-r border-slate-200/80 dark:border-slate-800 shadow-[4px_0_10px_-3px_rgba(0,0,0,0.06)]">
                    {translateText('Actions')}
                  </th>
                  <th className="py-2.5 px-4 min-w-[155px] whitespace-nowrap">
                    {translateText('Architecture Type')}
                  </th>
                  <th className="py-2.5 px-4 min-w-[240px] whitespace-nowrap">
                    {translateText('Public App Key')} (X-App-Key)
                  </th>
                  <th className="py-2.5 px-4 min-w-[130px] whitespace-nowrap">
                    {translateText('Active Sessions')}
                  </th>
                  <th className="py-2.5 px-4 min-w-[115px] whitespace-nowrap">
                    {translateText('Status')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {loadingClients ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-12 text-center text-slate-400 dark:text-slate-500 font-bold"
                    >
                      <RefreshCw className="w-5 h-5 animate-spin mx-auto text-blue-600 dark:text-blue-400 mb-2" />
                      {translateText('Loading authorized client applications...')}
                    </td>
                  </tr>
                ) : clients.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center space-y-2.5">
                      <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
                        <Layers className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        {translateText('No Client Applications Registered Yet')}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                        {translateText(
                          'Click "+ Register Client App" to issue public credentials for Flutter POS registers, mobile apps, or headless webhooks.'
                        )}
                      </p>
                    </td>
                  </tr>
                ) : (
                  clients.map((client) => (
                    <tr
                      key={client.id}
                      className="group hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* PINNED LEFT 1: Name & UUID */}
                      <td className="sticky left-0 z-20 bg-white dark:bg-[#111827] group-hover:bg-slate-50 dark:group-hover:bg-slate-800/90 w-[280px] min-w-[280px] max-w-[280px] py-2.5 px-4 whitespace-nowrap border-r border-slate-200/80 dark:border-slate-800 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.04)] transition-colors">
                        <div className="space-y-0.5 min-w-0">
                          <p
                            className="font-extrabold text-slate-900 dark:text-slate-50 text-xs truncate"
                            title={client.name}
                          >
                            {client.name}
                          </p>
                          <p
                            className="font-mono text-[0.6875rem] text-slate-400 dark:text-slate-500 truncate"
                            title={client.uuid}
                          >
                            UUID: {client.uuid}
                          </p>
                        </div>
                      </td>

                      {/* PINNED LEFT 2: Actions */}
                      <td className="sticky left-[280px] z-20 bg-white dark:bg-[#111827] group-hover:bg-slate-50 dark:group-hover:bg-slate-800/90 w-[160px] min-w-[160px] max-w-[160px] py-2.5 px-4 text-center whitespace-nowrap border-r border-slate-200/80 dark:border-slate-800 shadow-[4px_0_10px_-3px_rgba(0,0,0,0.06)] transition-colors">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setRevealedClient(client)}
                            className="p-1.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                            title={translateText('View Snippets & Credentials')}
                          >
                            <Code2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRegenerateClientKey(client)}
                            className="p-1.5 rounded-xl border border-amber-200/80 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 hover:bg-amber-100 dark:hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 transition-colors cursor-pointer"
                            title={translateText('Regenerate Client Key')}
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleClient(client.id)}
                            className={`p-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                              client.is_active
                                ? 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                                : 'bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-400'
                            }`}
                            title={
                              client.is_active
                                ? translateText('Suspend Client')
                                : translateText('Activate Client')
                            }
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteClient(client)}
                            className="p-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
                            title={translateText('Delete Client Application')}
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
                          <span
                            className="bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700/80 px-2 py-0.5 rounded-lg text-slate-800 dark:text-slate-200 font-bold"
                            title={client.client_key}
                          >
                            {client.client_key.length > 24
                              ? `${client.client_key.substring(0, 20)}...`
                              : client.client_key}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyText(client.client_key, `client-${client.id}`)}
                            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            title={translateText('Copy App Key')}
                          >
                            {copiedKeyId === `client-${client.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Active Sessions */}
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700/80 px-2 py-0.5 rounded-lg">
                          <Users className="w-3 h-3 text-slate-400" />
                          <span>{client.user_sessions_count ?? 0}</span>
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        {client.is_active ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30 text-[0.6875rem] font-extrabold uppercase">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span>{translateText('Active')}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/80 dark:border-slate-700 text-[0.6875rem] font-extrabold uppercase">
                            <span>{translateText('Suspended')}</span>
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
          <div className="bg-white dark:bg-[#111827] rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-50 uppercase tracking-wider">
                  {translateText('Active Secret API Keys')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5 truncate">
                  {translateText(
                    'Keep your keys private and never expose them in client-side public code.'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={fetchKeys}
                className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
                title={translateText('Refresh')}
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    loadingKeys ? 'animate-spin text-blue-600 dark:text-blue-400' : ''
                  }`}
                />
              </button>
            </div>

            {loadingKeys ? (
              <div className="p-10 text-center text-xs text-slate-400 dark:text-slate-500 font-bold">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto text-blue-600 dark:text-blue-400 mb-2" />
                {translateText('Loading Merchant API Keys...')}
              </div>
            ) : keys.length === 0 ? (
              <div className="p-10 text-center space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
                  <Key className="w-5 h-5" />
                </div>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {translateText('No Merchant API Keys Generated Yet')}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  {translateText(
                    'Create an API key to securely connect external webhooks, headless e-commerce storefronts, or backend inventory scripts.'
                  )}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full min-w-[960px] text-left text-xs border-collapse">
                  <thead className="bg-slate-50 dark:bg-slate-900/90 border-b border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-black uppercase text-[0.6875rem] tracking-wider">
                    <tr>
                      <th className="sticky left-0 z-30 bg-slate-50 dark:bg-slate-900 min-w-[210px] py-2.5 px-4 whitespace-nowrap border-r border-slate-200/80 dark:border-slate-800 shadow-[4px_0_10px_-3px_rgba(0,0,0,0.06)]">
                        {translateText('Key Name')}
                      </th>
                      <th className="py-2.5 px-4 min-w-[160px] whitespace-nowrap">
                        {translateText('Key Token Prefix')}
                      </th>
                      <th className="py-2.5 px-4 min-w-[210px] whitespace-nowrap">
                        {translateText('Permission Scopes')}
                      </th>
                      <th className="py-2.5 px-4 min-w-[120px] whitespace-nowrap">
                        {translateText('Last Used')}
                      </th>
                      <th className="py-2.5 px-4 min-w-[120px] whitespace-nowrap">
                        {translateText('Expires')}
                      </th>
                      <th className="py-2.5 px-4 min-w-[100px] whitespace-nowrap">
                        {translateText('Status')}
                      </th>
                      <th className="sticky right-0 z-30 bg-slate-50 dark:bg-slate-900 min-w-[110px] py-2.5 px-4 text-right whitespace-nowrap border-l border-slate-200/80 dark:border-slate-800 shadow-[-4px_0_10px_-3px_rgba(0,0,0,0.06)]">
                        {translateText('Actions')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {keys.map((k) => (
                      <tr
                        key={k.id}
                        className="group hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="sticky left-0 z-20 bg-white dark:bg-[#111827] group-hover:bg-slate-50 dark:group-hover:bg-slate-800/90 min-w-[210px] py-2.5 px-4 font-bold text-slate-900 dark:text-slate-50 whitespace-nowrap border-r border-slate-200/80 dark:border-slate-800 shadow-[4px_0_10px_-3px_rgba(0,0,0,0.06)] transition-colors">
                          {k.name}
                        </td>
                        <td className="py-2.5 px-4 font-mono font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                          <code className="px-2 py-0.5 rounded-lg bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-700/80">
                            {k.key_prefix}
                          </code>
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <div className="flex flex-wrap gap-1">
                            {Array.isArray(k.permissions) && k.permissions.includes('*') ? (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30 text-[0.6875rem] font-extrabold">
                                {translateText('Full Admin Access (*)')}
                              </span>
                            ) : (
                              k.permissions?.map((p: string) => (
                                <span
                                  key={p}
                                  className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[0.6875rem] font-bold"
                                >
                                  {p}
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400 font-medium whitespace-nowrap">
                          {k.last_used_at
                            ? new Date(k.last_used_at).toLocaleDateString()
                            : translateText('Never')}
                        </td>
                        <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400 font-medium whitespace-nowrap">
                          {k.expires_at
                            ? new Date(k.expires_at).toLocaleDateString()
                            : translateText('Never')}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          {k.is_active ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-500/30 text-[0.6875rem] font-extrabold uppercase">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              <span>{translateText('Active')}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/80 dark:border-slate-700 text-[0.6875rem] font-extrabold uppercase">
                              <span>{translateText('Disabled')}</span>
                            </span>
                          )}
                        </td>
                        <td className="sticky right-0 z-20 bg-white dark:bg-[#111827] group-hover:bg-slate-50 dark:group-hover:bg-slate-800/90 min-w-[110px] py-2.5 px-4 text-right whitespace-nowrap border-l border-slate-200/80 dark:border-slate-800 shadow-[-4px_0_10px_-3px_rgba(0,0,0,0.06)] transition-colors">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleKey(k.id)}
                              className={`p-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                                k.is_active
                                  ? 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                                  : 'bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-400'
                              }`}
                              title={
                                k.is_active
                                  ? translateText('Disable API Key')
                                  : translateText('Enable API Key')
                              }
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteKey(k.id, k.name)}
                              className="p-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 hover:bg-rose-100 dark:hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
                              title={translateText('Revoke & Delete API Key')}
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
      {activeTab === 'telemetry' && <ApiRequestLogsStudioView />}

      {/* Modals for Client Apps */}
      <CreateApiClientModal
        isOpen={showCreateClientModal}
        onClose={() => setShowCreateClientModal(false)}
        onSubmit={handleCreateClient}
        submitting={creatingClient}
      />

      <RevealClientKeyModal client={revealedClient} onClose={() => setRevealedClient(null)} />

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
