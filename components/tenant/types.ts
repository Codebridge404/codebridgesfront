/**
 * Author: Antigravity Team
 * Date: 2026-12-24
 * Task: Redesign Super Admin Tenants UI & full tenant grid data
 */

import { Crown, Store, User } from 'lucide-react';

export interface TenantOwner {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface TenantSubscription {
  plan_name: string;
  price: number;
  billing_cycle: string;
  status: string;
  expires_at: string | null;
  trial_ends_at?: string | null;
  cancel_at_period_end?: boolean;
  cancelled_at?: string | null;
}

export interface Tenant {
  id: string;
  uuid?: string | null;
  name: string;
  legal_name?: string | null;
  business_type?: string | null;
  business_profile?: {
    label?: string;
    [key: string]: unknown;
  } | null;
  logo_url?: string | null;
  slug: string;
  company_code: string;
  client_tier: 'free_personal' | 'business_runner' | 'enterprise_org';
  status: 'active' | 'suspended' | 'trial' | 'expired';
  email: string | null;
  phone: string | null;
  address: string | null;
  country?: string | null;
  currency?: string | null;
  max_outlets: number;
  max_registers: number;
  max_users: number;
  trial_ends_at: string | null;
  created_at: string;
  updated_at?: string | null;
  owner?: TenantOwner | null;
  users_count?: number;
  outlets_count?: number;
  subscription?: TenantSubscription | null;
  enabled_modules?: string[] | string | null;
}

export const TIER_CONFIG = {
  enterprise_org: {
    label: 'Enterprise',
    icon: Crown,
    color:
      'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30',
    badgeColor: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
    dotColor: 'bg-blue-600 dark:bg-blue-400',
  },
  business_runner: {
    label: 'Business Runner',
    icon: Store,
    color:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
    dotColor: 'bg-amber-500',
  },
  free_personal: {
    label: 'Personal',
    icon: User,
    color:
      'bg-slate-100 text-slate-700 border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    dotColor: 'bg-slate-400',
  },
};

export const STATUS_CONFIG = {
  active: {
    label: 'Active',
    color:
      'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    dotColor: 'bg-emerald-500',
  },
  trial: {
    label: 'Trial',
    color:
      'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
    dotColor: 'bg-indigo-500',
  },
  suspended: {
    label: 'Suspended',
    color:
      'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
    dotColor: 'bg-rose-500',
  },
  expired: {
    label: 'Expired',
    color:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    dotColor: 'bg-amber-500',
  },
};

export interface TenantStats {
  total: number;
  active: number;
  trial: number;
  suspended: number;
  enterprise_org: number;
  business_runner: number;
  free_personal: number;
}

export interface TenantEditFormData {
  name: string;
  client_tier: string;
  status: string;
  email: string;
  phone: string;
  address: string;
  max_outlets: number;
  max_registers: number;
  max_users: number;
  owner_name: string;
  owner_email: string;
  owner_phone: string;
}
