/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redesign Notification Providers Studio & Modals to match unique.md
 */

'use client';

import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  X,
  Bell,
  Mail,
  Send,
  Webhook,
  MessageSquare,
  Shield,
  Loader2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  NotificationProviderItem,
  NotificationChannel,
  NotificationEnvironment,
  CreateNotificationProviderPayload,
  createNotificationProviderApi,
  updateNotificationProviderApi,
} from '@/lib/api/notificationProviders';
import { Portal } from '@/components/ui/Portal';
import { useTranslation } from '@/components/common';

interface CreateNotificationProviderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  providerToEdit?: NotificationProviderItem | null;
  isSuperAdmin?: boolean;
}

const CHANNELS: {
  id: NotificationChannel;
  name: string;
  defaultProvider: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}[] = [
  {
    id: 'telegram',
    name: 'Telegram Bot',
    defaultProvider: 'telegram_bot',
    icon: Send,
    color:
      'text-sky-600 dark:text-sky-300 bg-sky-50 dark:bg-sky-500/15 border-sky-200/80 dark:border-sky-500/30',
  },
  {
    id: 'email',
    name: 'Email (SMTP)',
    defaultProvider: 'smtp',
    icon: Mail,
    color:
      'text-purple-600 dark:text-purple-300 bg-purple-50 dark:bg-purple-500/15 border-purple-200/80 dark:border-purple-500/30',
  },
  {
    id: 'slack',
    name: 'Slack Alerts',
    defaultProvider: 'slack_webhook',
    icon: Bell,
    color:
      'text-amber-600 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 border-amber-200/80 dark:border-amber-500/30',
  },
  {
    id: 'webhook',
    name: 'Custom Webhook',
    defaultProvider: 'custom_webhook',
    icon: Webhook,
    color:
      'text-emerald-600 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 border-emerald-200/80 dark:border-emerald-500/30',
  },
  {
    id: 'sms',
    name: 'SMS Gateway',
    defaultProvider: 'plasgate',
    icon: MessageSquare,
    color:
      'text-indigo-600 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-500/15 border-indigo-200/80 dark:border-indigo-500/30',
  },
];

const ENVIRONMENTS: { id: NotificationEnvironment; label: string }[] = [
  { id: 'all', label: 'All Environments' },
  { id: 'production', label: 'Production' },
  { id: 'staging', label: 'Staging' },
  { id: 'demo', label: 'Demo' },
  { id: 'development', label: 'Development' },
];

export function CreateNotificationProviderModal({
  isOpen,
  onClose,
  onSuccess,
  providerToEdit,
  isSuperAdmin = false,
}: CreateNotificationProviderModalProps) {
  const { translateText } = useTranslation();
  const isEditing = Boolean(providerToEdit);

  const [name, setName] = useState('');
  const [channel, setChannel] = useState<NotificationChannel>('telegram');
  const [provider, setProvider] = useState('telegram_bot');
  const [environment, setEnvironment] = useState<NotificationEnvironment>('all');
  const [isEnabled, setIsEnabled] = useState(true);
  const [tenantId, setTenantId] = useState<string>('');

  // Channel-specific credentials
  const [telegramToken, setTelegramToken] = useState('');
  const [telegramChatId, setTelegramChatId] = useState('');

  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState('587');
  const [smtpUsername, setSmtpUsername] = useState('');
  const [smtpPassword, setSmtpPassword] = useState('');
  const [smtpEncryption, setSmtpEncryption] = useState('tls');
  const [smtpFromAddress, setSmtpFromAddress] = useState('');
  const [smtpFromName, setSmtpFromName] = useState('');

  const [webhookUrl, setWebhookUrl] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [slackChannel, setSlackChannel] = useState('');

  const [smsApiKey, setSmsApiKey] = useState('');
  const [smsApiSecret, setSmsApiSecret] = useState('');
  const [smsSenderId, setSmsSenderId] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (providerToEdit) {
      setName(providerToEdit.name || '');
      setChannel(providerToEdit.channel || 'telegram');
      setProvider(providerToEdit.provider || 'telegram_bot');
      setEnvironment(providerToEdit.environment || 'all');
      setIsEnabled(providerToEdit.is_enabled ?? true);
      setTenantId(providerToEdit.tenant_id ? String(providerToEdit.tenant_id) : '');
      // Note: Masked credentials are encrypted server-side; user enters new credentials only when rotating
    } else {
      setName('');
      setChannel('telegram');
      setProvider('telegram_bot');
      setEnvironment('all');
      setIsEnabled(true);
      setTenantId('');
      setTelegramToken('');
      setTelegramChatId('');
      setSmtpHost('');
      setSmtpPort('587');
      setSmtpUsername('');
      setSmtpPassword('');
      setSmtpEncryption('tls');
      setSmtpFromAddress('');
      setSmtpFromName('');
      setWebhookUrl('');
      setWebhookSecret('');
      setSlackChannel('');
      setSmsApiKey('');
      setSmsApiSecret('');
      setSmsSenderId('');
    }
    setError(null);
  }, [providerToEdit, isOpen]);

  // Escape-key close
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading, onClose]);

  const handleChannelSelect = (ch: NotificationChannel) => {
    setChannel(ch);
    const def = CHANNELS.find((c) => c.id === ch);
    if (def) setProvider(def.defaultProvider);
  };

  const buildCredentials = (): Record<string, string | number | undefined> => {
    switch (channel) {
      case 'telegram':
        return {
          bot_token: telegramToken.trim(),
          chat_id: telegramChatId.trim(),
        };
      case 'email':
        return {
          host: smtpHost.trim(),
          port: parseInt(smtpPort, 10) || 587,
          username: smtpUsername.trim(),
          password: smtpPassword,
          encryption: smtpEncryption,
          from_address: smtpFromAddress.trim(),
          from_name: smtpFromName.trim() || undefined,
        };
      case 'slack':
        return {
          webhook_url: webhookUrl.trim(),
          channel: slackChannel.trim() || undefined,
        };
      case 'webhook':
        return {
          webhook_url: webhookUrl.trim(),
          secret: webhookSecret.trim() || undefined,
        };
      case 'sms':
        return {
          api_key: smsApiKey.trim(),
          api_secret: smsApiSecret.trim(),
          sender_id: smsSenderId.trim() || undefined,
        };
      default:
        return {};
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(translateText('Provider name is required.'));
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const credentials = buildCredentials();

      if (isEditing && providerToEdit) {
        // Only submit credentials if user typed something
        const payload: Partial<CreateNotificationProviderPayload> = {
          name: name.trim(),
          channel,
          provider: provider.trim(),
          environment,
          is_enabled: isEnabled,
        };
        const hasCredentials = Object.values(credentials).some((v) => Boolean(v));
        if (hasCredentials) {
          payload.credentials = credentials;
        }
        if (isSuperAdmin && tenantId) {
          payload.tenant_id = parseInt(tenantId, 10) || null;
        }
        await updateNotificationProviderApi(providerToEdit.id, payload);
      } else {
        const payload: CreateNotificationProviderPayload = {
          name: name.trim(),
          channel,
          provider: provider.trim(),
          environment,
          credentials,
          is_enabled: isEnabled,
          tenant_id: isSuperAdmin && tenantId ? parseInt(tenantId, 10) : undefined,
        };
        await createNotificationProviderApi(payload);
      }

      onSuccess();
      onClose();
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } }; message?: string };
      setError(
        apiErr?.response?.data?.message ||
          apiErr?.message ||
          translateText('Failed to save notification provider configuration.')
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]';
  const compactInputClass =
    'w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/80 text-xs font-medium text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB]';

  return (
    <Portal>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => {
              if (e.target === e.currentTarget && !loading) {
                onClose();
              }
            }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/35 dark:bg-slate-950/65 backdrop-blur-[2px] font-sans"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full border border-slate-200/90 dark:border-slate-700/70 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
            >
              {/* Executive Header */}
              <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-900/90">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] shadow-sm shadow-blue-600/25 flex items-center justify-center text-white shrink-0">
                    <Bell className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900 dark:text-slate-50 tracking-tight">
                      {isEditing
                        ? translateText('Configure Notification Provider')
                        : translateText('Connect Notification Provider')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                      {translateText(
                        'Register encrypted dispatch channels for system alerts, receipts, and security events.'
                      )}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  disabled={loading}
                  type="button"
                  aria-label={translateText('Close modal')}
                  className="w-8 h-8 rounded-full hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Content Form */}
              <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto flex-1">
                {error && (
                  <div className="p-4 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-2xl flex items-start gap-3 text-rose-700 dark:text-rose-300 text-xs">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">{translateText('Validation Error')}</p>
                      <p className="mt-0.5 opacity-90">{error}</p>
                    </div>
                  </div>
                )}

                {/* Channel Selector */}
                <div>
                  <label className="block text-xs font-black text-slate-700 dark:text-slate-200 mb-2">
                    {translateText('Notification Channel')}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {CHANNELS.map((ch) => {
                      const Icon = ch.icon;
                      const isSelected = channel === ch.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => handleChannelSelect(ch.id)}
                          className={`p-3 rounded-2xl border text-left transition-all flex flex-col gap-1.5 cursor-pointer ${
                            isSelected
                              ? 'border-[#2563EB] bg-[#EFF6FF] dark:bg-blue-500/15 ring-2 ring-[#2563EB]/20'
                              : 'border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <div
                            className={`w-7 h-7 rounded-xl flex items-center justify-center border text-xs font-bold ${ch.color}`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-xs font-black text-slate-900 dark:text-slate-100">
                              {translateText(ch.name)}
                            </p>
                            <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium capitalize">
                              {ch.defaultProvider}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Basic Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-black text-slate-700 dark:text-slate-200 mb-1.5">
                      {translateText('Provider Name / Identifier *')}
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={translateText('e.g. Operations Telegram Bot')}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-700 dark:text-slate-200 mb-1.5">
                      {translateText('Target Environment')}
                    </label>
                    <select
                      value={environment}
                      onChange={(e) => setEnvironment(e.target.value as NotificationEnvironment)}
                      className={inputClass}
                    >
                      {ENVIRONMENTS.map((env) => (
                        <option key={env.id} value={env.id}>
                          {translateText(env.label)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Super Admin Tenant Override */}
                {isSuperAdmin && (
                  <div>
                    <label className="block text-xs font-black text-slate-700 dark:text-slate-200 mb-1.5">
                      {translateText('Tenant Scoping (Super Admin Global or Tenant ID)')}
                    </label>
                    <input
                      type="text"
                      value={tenantId}
                      onChange={(e) => setTenantId(e.target.value)}
                      placeholder={translateText('Leave blank for platform-global dispatcher')}
                      className={inputClass}
                    />
                  </div>
                )}

                {/* Channel Specific Credentials */}
                <div className="p-4 bg-slate-50/80 dark:bg-slate-800/50 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-black text-slate-800 dark:text-slate-100">
                    <Shield className="w-4 h-4 text-[#2563EB] dark:text-blue-400" />
                    <span>{translateText('AES-256 Encrypted Channel Credentials')}</span>
                  </div>

                  {isEditing && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 p-2.5 rounded-xl border border-amber-200/80 dark:border-amber-500/30 font-medium">
                      {translateText(
                        'Credentials are encrypted. Leave fields blank to keep existing configured keys.'
                      )}
                    </p>
                  )}

                  {channel === 'telegram' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {translateText('Telegram Bot Token *')}
                        </label>
                        <input
                          type="password"
                          required={!isEditing}
                          value={telegramToken}
                          onChange={(e) => setTelegramToken(e.target.value)}
                          placeholder="7823456789:AAHq..."
                          className={`${compactInputClass} font-mono`}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {translateText('Default Chat ID or Channel Username *')}
                        </label>
                        <input
                          type="text"
                          required={!isEditing}
                          value={telegramChatId}
                          onChange={(e) => setTelegramChatId(e.target.value)}
                          placeholder="-100123456789 or @company_alerts"
                          className={compactInputClass}
                        />
                      </div>
                    </div>
                  )}

                  {channel === 'email' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-3 gap-2">
                        <div className="col-span-2">
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            {translateText('SMTP Host *')}
                          </label>
                          <input
                            type="text"
                            required={!isEditing}
                            value={smtpHost}
                            onChange={(e) => setSmtpHost(e.target.value)}
                            placeholder="smtp.mailgun.org"
                            className={compactInputClass}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            {translateText('Port')}
                          </label>
                          <input
                            type="text"
                            value={smtpPort}
                            onChange={(e) => setSmtpPort(e.target.value)}
                            placeholder="587"
                            className={compactInputClass}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            {translateText('Username / API User')}
                          </label>
                          <input
                            type="text"
                            value={smtpUsername}
                            onChange={(e) => setSmtpUsername(e.target.value)}
                            placeholder="postmaster@company.com"
                            className={compactInputClass}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            {translateText('Password / Secret')}
                          </label>
                          <input
                            type="password"
                            value={smtpPassword}
                            onChange={(e) => setSmtpPassword(e.target.value)}
                            placeholder="••••••••••••"
                            className={compactInputClass}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            {translateText('From Address *')}
                          </label>
                          <input
                            type="email"
                            required={!isEditing}
                            value={smtpFromAddress}
                            onChange={(e) => setSmtpFromAddress(e.target.value)}
                            placeholder="notifications@codebridge.com"
                            className={compactInputClass}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            {translateText('From Name')}
                          </label>
                          <input
                            type="text"
                            value={smtpFromName}
                            onChange={(e) => setSmtpFromName(e.target.value)}
                            placeholder="CodeBridges Engine"
                            className={compactInputClass}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {(channel === 'slack' || channel === 'webhook') && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {translateText('Webhook Destination URL *')}
                        </label>
                        <input
                          type="url"
                          required={!isEditing}
                          value={webhookUrl}
                          onChange={(e) => setWebhookUrl(e.target.value)}
                          placeholder="https://hooks.slack.com/services/... or https://api.endpoint.com"
                          className={compactInputClass}
                        />
                      </div>
                      {channel === 'webhook' && (
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            {translateText('Shared Secret Signature Token')}
                          </label>
                          <input
                            type="password"
                            value={webhookSecret}
                            onChange={(e) => setWebhookSecret(e.target.value)}
                            placeholder="whsec_..."
                            className={compactInputClass}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {channel === 'sms' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            {translateText('API Key *')}
                          </label>
                          <input
                            type="password"
                            required={!isEditing}
                            value={smsApiKey}
                            onChange={(e) => setSmsApiKey(e.target.value)}
                            placeholder="api_key_..."
                            className={compactInputClass}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                            {translateText('API Secret')}
                          </label>
                          <input
                            type="password"
                            value={smsApiSecret}
                            onChange={(e) => setSmsApiSecret(e.target.value)}
                            placeholder="api_secret_..."
                            className={compactInputClass}
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                          {translateText('Sender ID (Alphanumeric Mask)')}
                        </label>
                        <input
                          type="text"
                          value={smsSenderId}
                          onChange={(e) => setSmsSenderId(e.target.value)}
                          placeholder="CODEBRIDGE"
                          className={compactInputClass}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Active Status Checkbox */}
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    id="is_enabled_toggle"
                    checked={isEnabled}
                    onChange={(e) => setIsEnabled(e.target.checked)}
                    className="w-4 h-4 rounded-sm border-slate-300 dark:border-slate-600 text-[#2563EB] focus:ring-[#2563EB]/20 cursor-pointer accent-[#2563EB]"
                  />
                  <label
                    htmlFor="is_enabled_toggle"
                    className="text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    {translateText('Enable provider immediately for real-time dispatching')}
                  </label>
                </div>

                {/* Actions */}
                <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={loading}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {translateText('Cancel')}
                  </button>
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.98 }}
                    disabled={loading}
                    className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-black shadow-sm shadow-blue-600/20 flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{translateText('Saving Configuration...')}</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {isEditing
                            ? translateText('Save Changes')
                            : translateText('Register Provider')}
                        </span>
                      </>
                    )}
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
