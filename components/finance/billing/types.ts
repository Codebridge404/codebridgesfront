/**
 * Author: Antigravity Team
 * Date: 2026-12-02
 * Task: Dynamic Subscription Plans & Client Tiers Types
 */

export interface ClientTierItem {
  id: number;
  uuid: string;
  code: string;
  name: string;
  description: string | null;
  default_max_outlets: number;
  default_max_registers: number;
  default_max_users: number;
  is_active: boolean;
  sort_order: number;
}

export interface AvailableModuleItem {
  module_key: string;
  name: string;
  category: string;
  is_core: boolean;
}

export interface SubscriptionPlan {
  id: string | number;
  uuid?: string;
  slug?: string;
  tier_code: string;
  plan_type?: 'module' | 'family' | null;
  grace_period_days?: number;
  name: string;
  currency?: string;
  priceMonthly: number;
  priceAnnual: number;
  popular?: boolean;
  is_active?: boolean;
  maxOutlets: number;
  maxRegisters: number;
  maxStaff: number;
  modulesIncluded: string[];
  module_keys?: string[];
  activeTenantsCount: number;
}

export interface SubscriptionPlansSummary {
  total_plans: number;
  active_plans: number;
  total_subscribers: number;
  estimated_mrr: number;
  estimated_arr: number;
}
