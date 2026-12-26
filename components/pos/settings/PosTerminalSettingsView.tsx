'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings,
  Save,
  RotateCcw,
  CheckCircle2,
  Loader2,
  ChefHat,
  Tv,
  ExternalLink,
} from 'lucide-react';
import {
  getOutletsApi,
  getOutletTerminalSettingsApi,
  updateOutletTerminalSettingsApi,
  updateOutletReceiptBrandingApi,
} from '@/lib/api';
import { kickCashDrawer } from '@/lib/hardwareService';
import { buttonStyles } from '@/lib/theme';
import { useToast, useTranslation } from '@/components/common';
import { PosHardwareSettingsTab } from './PosHardwareSettingsTab';
import { PosPolicySettingsTab } from './PosPolicySettingsTab';
import { PosReceiptSettingsTab } from './PosReceiptSettingsTab';
import { PosBusinessProfileTab } from './PosBusinessProfileTab';
import { PosSettingsSubSidebar, PosSettingsTab } from './PosSettingsSubSidebar';
import { PosRegistersPanel } from '../suite/PosRegistersPanel';
import { PosAccessManagementView } from '../access';

const VALID_POS_TABS: PosSettingsTab[] = ['profile', 'hardware', 'receipt', 'terminals', 'policies', 'security'];

const DEFAULT_SETTINGS = {
  businessType: 'retail_mart',
  terminalName: 'Register 01 - Main Counter',
  terminalId: 'POS-TERM-001',
  outletId: '',
  outletName: 'Main Store',
  outletAddress: '',
  outletPhone: '',
  baseCurrency: 'USD',
  secondaryCurrency: 'KHR',
  exchangeRate: 4100,
  khrRounding: '100',
  taxEnabled: false,
  taxRate: 10,
  taxCalculationMode: 'exclusive',
  taxLabel: 'VAT',
  printerType: 'network',
  printerIp: '192.168.1.200',
  printerPort: '9100',
  paperWidth: '80mm',
  autoPrintReceipt: true,
  printKitchenTicket: true,
  drawerKickOnCash: true,
  drawerKickPulse: '24v',
  barcodeContinuousMode: true,
  barcodeBeeper: true,
  cfdEnabled: true,
  cfdAutoKhqr: true,
  kdsEnabled: true,
  autoLockMinutes: '2',
  requirePinForVoid: true,
  requirePinForRefund: true,
  requirePinForDiscount: true,
  receiptHeader: '',
  receiptFooter: 'Thank you for shopping with us! Please come again.',
  receiptLogoUrl: '',
  receiptStartNumber: 0,
  receiptDigits: 5,
};

function PosTerminalSettingsContent() {
  const { translateText } = useTranslation();
  const searchParams = useSearchParams();
  const toast = useToast();
  const tabParam = searchParams.get('tab') as PosSettingsTab | null;
  const [activeTab, setActiveTab] = useState<PosSettingsTab>(() => {
    if (tabParam && VALID_POS_TABS.includes(tabParam)) {
      return tabParam;
    }
    return 'hardware';
  });

  useEffect(() => {
    const currentTab = searchParams.get('tab') as PosSettingsTab | null;
    if (currentTab && VALID_POS_TABS.includes(currentTab)) {
      setActiveTab(currentTab);
    }
  }, [searchParams]);

  const switchTab = (tab: PosSettingsTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.pushState({}, '', url.toString());
    }
  };

  const [outlets, setOutlets] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [testPrintSuccess, setTestPrintSuccess] = useState(false);
  const [testDrawerSuccess, setTestDrawerSuccess] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const loadOutletSettings = async (targetOutletId: string) => {
    try {
      const termRes = await getOutletTerminalSettingsApi(targetOutletId);
      if (termRes?.status === 'success' && termRes.data) {
        setSettings((prev) => ({
          ...prev,
          businessType: termRes.data.business_type || prev.businessType || 'retail_mart',
          kdsEnabled: termRes.data.is_kds_enabled !== undefined ? Boolean(termRes.data.is_kds_enabled) : prev.kdsEnabled,
          cfdEnabled: termRes.data.is_cfd_enabled !== undefined ? Boolean(termRes.data.is_cfd_enabled) : prev.cfdEnabled,
          receiptHeader: termRes.data.receipt_header !== undefined && termRes.data.receipt_header !== null ? termRes.data.receipt_header : prev.receiptHeader,
          receiptFooter: termRes.data.receipt_footer !== undefined && termRes.data.receipt_footer !== null ? termRes.data.receipt_footer : prev.receiptFooter,
          receiptLogoUrl: termRes.data.receipt_logo_url || prev.receiptLogoUrl,
          ...(termRes.data.terminal_settings || {}),
        }));
      }
    } catch (err) {
      console.warn('Could not load outlet terminal settings:', err);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('cb_pos_terminal_settings');
      if (saved) {
        try {
          setSettings((prev) => ({ ...prev, ...JSON.parse(saved) }));
        } catch {}
      }
      const savedHeader = localStorage.getItem('cb_pos_receipt_header');
      const savedFooter = localStorage.getItem('cb_pos_receipt_footer');
      if (savedHeader !== null) setSettings((prev) => ({ ...prev, receiptHeader: savedHeader }));
      if (savedFooter !== null) setSettings((prev) => ({ ...prev, receiptFooter: savedFooter }));
    }

    getOutletsApi()
      .then(async (res) => {
        const list = Array.isArray(res) ? res : res?.data || [];
        setOutlets(list);
        const targetOutletId = settings.outletId || (list.length > 0 ? String(list[0].id) : null);
        const activeOutletObj =
          list.find((o: any) => String(o.id) === String(targetOutletId)) || list[0];
        if (activeOutletObj) {
          setSettings((prev) => ({
            ...prev,
            outletId: prev.outletId || String(activeOutletObj.id),
            outletName: prev.outletName || activeOutletObj.name || 'Main Store',
            outletAddress: prev.outletAddress || activeOutletObj.address || '',
            outletPhone: prev.outletPhone || activeOutletObj.phone || '',
          }));
        }

        if (targetOutletId) {
          await loadOutletSettings(targetOutletId);
        }
      })
      .catch(() => {});
  }, []);

  const handleChange = (key: string, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleToggleSubTerminal = async (terminal: 'kds' | 'cfd', enable: boolean) => {
    const key = terminal === 'kds' ? 'kdsEnabled' : 'cfdEnabled';
    const nextSettings = { ...settings, [key]: enable };
    setSettings(nextSettings);

    if (typeof window !== 'undefined') {
      localStorage.setItem('cb_pos_terminal_settings', JSON.stringify(nextSettings));
      window.dispatchEvent(new CustomEvent('cb_terminal_settings_updated', { detail: nextSettings }));
    }

    const title = terminal === 'kds' ? translateText('Kitchen Display System (KDS)') : translateText('Customer-Facing Display (CFD)');
    if (enable) {
      toast.success(`${title} ${translateText('feature has been opened and enabled.')}`);
    } else {
      toast.info(`${title} ${translateText('feature has been closed and suspended.')}`);
    }

    if (settings.outletId) {
      try {
        await updateOutletTerminalSettingsApi(settings.outletId, {
          business_type: settings.businessType,
          is_kds_enabled: terminal === 'kds' ? enable : settings.kdsEnabled !== false,
          is_cfd_enabled: terminal === 'cfd' ? enable : settings.cfdEnabled !== false,
          terminal_settings: {
            ...settings,
            [key]: enable,
          },
        });
      } catch (err) {
        console.warn('Failed to sync sub-terminal toggle to backend:', err);
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (settings.outletId) {
      try {
        await updateOutletTerminalSettingsApi(settings.outletId, {
          business_type: settings.businessType,
          is_kds_enabled: settings.kdsEnabled !== false,
          is_cfd_enabled: settings.cfdEnabled !== false,
          terminal_settings: {
            ...settings,
            businessType: settings.businessType,
            printerType: settings.printerType,
            printerIp: settings.printerIp,
            printerPort: settings.printerPort,
            paperWidth: settings.paperWidth,
            autoPrintReceipt: settings.autoPrintReceipt,
            printKitchenTicket: settings.printKitchenTicket,
            drawerKickOnCash: settings.drawerKickOnCash,
            cfdAutoKhqr: settings.cfdAutoKhqr,
            receiptHeader: settings.receiptHeader,
            receiptFooter: settings.receiptFooter,
            receiptLogoUrl: settings.receiptLogoUrl,
            outletAddress: settings.outletAddress,
            outletPhone: settings.outletPhone,
            receiptStartNumber: Number(settings.receiptStartNumber) || 0,
            receiptDigits: Number(settings.receiptDigits) || 5,
          },
        });

        // Also sync receipt branding (header, footer, logo)
        await updateOutletReceiptBrandingApi(settings.outletId, {
          receipt_header: settings.receiptHeader,
          receipt_footer: settings.receiptFooter,
          receipt_logo_url: settings.receiptLogoUrl,
        });
      } catch (err) {
        console.warn('Failed to sync terminal settings to backend outlet:', err);
      }
    }

    if (typeof window !== 'undefined') {
      localStorage.setItem('cb_pos_terminal_settings', JSON.stringify(settings));
      localStorage.setItem('cb_pos_receipt_header', settings.receiptHeader || '');
      localStorage.setItem('cb_pos_receipt_footer', settings.receiptFooter || '');
      if (settings.receiptLogoUrl) {
        localStorage.setItem('cb_active_org_logo', settings.receiptLogoUrl);
      } else {
        localStorage.removeItem('cb_active_org_logo');
      }

      window.dispatchEvent(new CustomEvent('cb_terminal_settings_updated', { detail: settings }));
    }

    setTimeout(() => {
      setLoading(false);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    }, 300);
  };

  const handleResetDefaults = async () => {
    if (!confirm('Reset all terminal hardware, receipt, and policy settings to factory defaults?')) {
      return;
    }

    const activeOutlet =
      outlets.find((o: any) => String(o.id) === String(settings.outletId)) || outlets[0];
    const targetOutletId = activeOutlet?.id ? String(activeOutlet.id) : settings.outletId || '';

    const reset = {
      ...DEFAULT_SETTINGS,
      outletId: targetOutletId,
      outletName: activeOutlet?.name || DEFAULT_SETTINGS.outletName,
      outletAddress: activeOutlet?.address || '',
      outletPhone: activeOutlet?.phone || '',
    };

    setSettings(reset);
    setLoading(true);

    if (typeof window !== 'undefined') {
      localStorage.setItem('cb_pos_terminal_settings', JSON.stringify(reset));
      localStorage.setItem('cb_pos_receipt_header', reset.receiptHeader || '');
      localStorage.setItem('cb_pos_receipt_footer', reset.receiptFooter || '');
      localStorage.removeItem('cb_active_org_logo');
      window.dispatchEvent(new CustomEvent('cb_terminal_settings_updated', { detail: reset }));
    }

    if (targetOutletId) {
      try {
        await updateOutletTerminalSettingsApi(targetOutletId, {
          business_type: reset.businessType,
          is_kds_enabled: reset.kdsEnabled !== false,
          is_cfd_enabled: reset.cfdEnabled !== false,
          terminal_settings: reset,
        });
        await updateOutletReceiptBrandingApi(targetOutletId, {
          receipt_header: '',
          receipt_footer: reset.receiptFooter,
          receipt_logo_url: '',
        });
        toast.success('POS settings reset to defaults and synced.');
      } catch (err) {
        console.warn('Failed to sync reset defaults to backend outlet:', err);
        toast.info('Local settings reset. Backend sync failed.');
      }
    }

    setLoading(false);
  };

  return (
    <div className="w-full font-sans pb-16 space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand mb-1">
            <Settings className="w-4 h-4" />
            <span>{translateText('POS Module')}</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">{translateText('Setting')}</h1>
          <p className="text-xs text-slate-500 font-medium">
            {translateText('Configure hardware peripherals, receipt printouts, sub-terminal screens (KDS/CFD), and cashier policies')}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-3.5 py-2 rounded-2xl border border-slate-300/80 hover:bg-slate-100 text-slate-600 font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{translateText('Reset Defaults')}</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={loading}
            className={`${buttonStyles.primary} px-5 py-2 text-xs font-black shadow-xs flex items-center gap-1.5 disabled:opacity-50`}
          >
            {loading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{translateText('Saving Changes...')}</span>
              </>
            ) : saveSuccess ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>{translateText('Saved & Synced!')}</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>{translateText('Save Configuration')}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Success Notification Banner */}
      <AnimatePresence>
        {saveSuccess && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2 shadow-xs"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{translateText('POS hardware configuration, receipt template & terminal policies successfully updated!')}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main 2-Column Layout matching Organization Settings: Sub-Sidebar + Active Tab Content */}
      <div className="flex flex-col md:flex-row items-start gap-8">
        <PosSettingsSubSidebar activeTab={activeTab} onTabChange={switchTab} />

        <main className="flex-1 w-full min-w-0">
          {/* Tab 0: Business Profile & Mode */}
          {activeTab === 'profile' && (
            <PosBusinessProfileTab
              outletId={settings.outletId}
              outletName={settings.outletName || 'Main Store'}
              currentType={settings.businessType as any}
              onProfileChanged={(newType) => handleChange('businessType', newType)}
            />
          )}

          {/* Tab 1: Hardware & Peripherals */}
          {activeTab === 'hardware' && (
            <PosHardwareSettingsTab
              settings={settings}
              onChange={handleChange}
              onTestPrint={() => {
                setTestPrintSuccess(true);
                setTimeout(() => setTestPrintSuccess(false), 3000);
              }}
              testPrintSuccess={testPrintSuccess}
              onTestDrawerKick={async () => {
                await kickCashDrawer({
                  drawerKickPulse: settings.drawerKickPulse as '24v' | '12v',
                  printerType: settings.printerType as 'network' | 'usb' | 'bluetooth',
                  printerIp: settings.printerIp,
                  printerPort: settings.printerPort,
                });
                setTestDrawerSuccess(true);
                setTimeout(() => setTestDrawerSuccess(false), 3000);
              }}
              testDrawerSuccess={testDrawerSuccess}
            />
          )}

          {/* Tab 2: Receipt Customization */}
          {activeTab === 'receipt' && (
            <PosReceiptSettingsTab
              settings={settings}
              onChange={handleChange}
              storeName={settings.outletName || 'Main Store'}
            />
          )}

          {/* Tab 3: Sub-Terminals (KDS & CFD) */}
          {activeTab === 'terminals' && (
            <div className="space-y-6">
              <div className="p-6 rounded-3xl bg-transparent border border-slate-300/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-800">{translateText('Assigned Store / Outlet')}</label>
                    <p className="text-[11px] text-slate-500">{translateText('Select which outlet to configure sub-terminal displays for')}</p>
                  </div>

                  <select
                    value={settings.outletId}
                    onChange={async (e) => {
                      const sel = outlets.find((o) => String(o.id) === e.target.value);
                      handleChange('outletId', e.target.value);
                      if (sel) handleChange('outletName', sel.name);
                      if (e.target.value) {
                        await loadOutletSettings(e.target.value);
                      }
                    }}
                    className="w-full sm:w-72 px-3.5 py-2 rounded-2xl border border-slate-300/80 bg-transparent text-slate-900 text-xs font-semibold focus:ring-2 focus:ring-brand/20 focus:border-brand cursor-pointer"
                  >
                    {outlets.length === 0 ? (
                      <option value="" className="text-slate-900 bg-white">{translateText('Loading outlets...')}</option>
                    ) : (
                      outlets.map((outlet) => (
                        <option key={outlet.id} value={String(outlet.id)} className="text-slate-900 bg-white">
                          {outlet.name} ({outlet.code || `ID: ${outlet.id}`})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* KDS Card */}
                <div className="p-6 rounded-3xl bg-transparent border border-slate-300/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
                        <ChefHat className="w-5 h-5" />
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-black uppercase text-[10px] ${
                            settings.kdsEnabled !== false
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}
                        >
                          {settings.kdsEnabled !== false ? `● ${translateText('Open / Active')}` : `○ ${translateText('Closed / Disabled')}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleSubTerminal('kds', settings.kdsEnabled === false)}
                          className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs ${
                            settings.kdsEnabled !== false
                              ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {translateText(settings.kdsEnabled !== false ? 'Close Feature' : 'Open Feature')}
                        </button>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">{translateText('Kitchen Display System (KDS)')}</h3>
                      <p className="text-xs text-slate-500 font-medium mt-1">
                        {translateText('Paperless kitchen order display terminal with color-coded timers, preparation queues, and order bump capabilities.')}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200/60 flex items-center justify-between text-[11px] gap-2">
                    <span className="text-slate-500 font-medium">
                      {settings.kdsEnabled !== false
                        ? translateText('Operational station display is active and listening.')
                        : translateText('Kitchen display screen is currently suspended.')}
                    </span>

                    {settings.kdsEnabled !== false ? (
                      <Link
                        href="/pos/kitchen-display"
                        target="_blank"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-black text-xs transition-colors shadow-sm cursor-pointer shrink-0"
                        title={translateText('Open Kitchen Display System in new window')}
                      >
                        <span>{translateText('Open KDS Screen')}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          handleToggleSubTerminal('kds', true);
                          window.open('/pos/kitchen-display', '_blank');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer shrink-0"
                      >
                        <span>{translateText('Enable & Open KDS')}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* CFD Card */}
                <div className="p-6 rounded-3xl bg-transparent border border-slate-300/80 shadow-[0_2px_12px_rgba(15,23,42,0.03)] space-y-4 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center font-bold">
                        <Tv className="w-5 h-5" />
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-black uppercase text-[10px] ${
                            settings.cfdEnabled !== false
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border border-slate-200'
                          }`}
                        >
                          {settings.cfdEnabled !== false ? `● ${translateText('Open / Active')}` : `○ ${translateText('Closed / Disabled')}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleSubTerminal('cfd', settings.cfdEnabled === false)}
                          className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs ${
                            settings.cfdEnabled !== false
                              ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {translateText(settings.cfdEnabled !== false ? 'Close Feature' : 'Open Feature')}
                        </button>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">{translateText('Customer-Facing Display (CFD)')}</h3>
                      <p className="text-xs text-slate-500 font-medium mt-1">
                        {translateText('Secondary screen facing shoppers that displays line items in real-time and renders dynamic Bakong KHQR for contactless payments.')}
                      </p>
                    </div>

                    {settings.cfdEnabled !== false && (
                      <div className="pt-2">
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700">
                          <input
                            type="checkbox"
                            checked={settings.cfdAutoKhqr}
                            onChange={(e) => handleChange('cfdAutoKhqr', e.target.checked)}
                            className="w-4 h-4 rounded text-brand focus:ring-brand"
                          />
                          <span>{translateText('Automatically display dynamic KHQR on payment checkout')}</span>
                        </label>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-200/60 flex items-center justify-between text-[11px] gap-2">
                    <span className="text-slate-500 font-medium">
                      {settings.cfdEnabled !== false
                        ? translateText('Customer projection display is active and broadcasting.')
                        : translateText('Customer display screen is currently suspended.')}
                    </span>

                    {settings.cfdEnabled !== false ? (
                      <Link
                        href="/pos/customer-display"
                        target="_blank"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white font-black text-xs transition-colors shadow-sm cursor-pointer shrink-0"
                        title={translateText('Open Customer-Facing Display in new window')}
                      >
                        <span>{translateText('Open CFD Screen')}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          handleToggleSubTerminal('cfd', true);
                          window.open('/pos/customer-display', '_blank');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer shrink-0"
                      >
                        <span>{translateText('Enable & Open CFD')}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Multi-Register Terminal Binding Panel (FE #41) */}
              <PosRegistersPanel outletId={settings.outletId} outlets={outlets} />
            </div>
          )}

          {/* Tab 4: Currency & Policies */}
          {activeTab === 'policies' && (
            <PosPolicySettingsTab
              settings={settings}
              outlets={outlets}
              onChange={handleChange}
            />
          )}

          {/* Tab 5: Security & Staff PINs */}
          {activeTab === 'security' && (
            <PosAccessManagementView embedded={true} />
          )}
        </main>
      </div>
    </div>
  );
}

function PosTerminalSettingsFallback() {
  const { translateText } = useTranslation();
  return (
    <div className="min-h-[400px] flex items-center justify-center p-6">
      <div className="flex items-center gap-2 text-slate-500 font-bold text-xs">
        <Loader2 className="w-5 h-5 animate-spin text-brand" />
        <span>{translateText('Loading Terminal Settings...')}</span>
      </div>
    </div>
  );
}

export function PosTerminalSettingsView() {
  return (
    <Suspense fallback={<PosTerminalSettingsFallback />}>
      <PosTerminalSettingsContent />
    </Suspense>
  );
}
