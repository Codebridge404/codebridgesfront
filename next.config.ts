/**
 * Author: Antigravity Team
 * Date: 2026-12-21
 * Task: QA-CONSOLIDATE-DUPLICATES - Fix /finance, /pos/cfd, and /organization/security redirects
 */
import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

if (process.env.NODE_ENV === "development") {
  initOpenNextCloudflareForDev();
}

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/storage/:path*',
        destination: (process.env.API_GATEWAY_URL || (process.env.NEXT_PUBLIC_API_URL ? new URL(process.env.NEXT_PUBLIC_API_URL).origin : '') || 'http://localhost:8080') + '/storage/:path*',
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/',
        destination: '/launchpad',
        permanent: false,
      },
      {
        source: '/organization',
        destination: '/organization/dashboard',
        permanent: false,
      },
      {
        source: '/inventory',
        destination: '/inventory/dashboard',
        permanent: false,
      },
      {
        source: '/cashier',
        destination: '/cashier/pos-terminal',
        permanent: false,
      },
      {
        source: '/cashier/terminal',
        destination: '/cashier/pos-terminal',
        permanent: false,
      },
      {
        source: '/pos',
        destination: '/pos/dashboard',
        permanent: false,
      },
      {
        source: '/pos/terminal',
        destination: '/pos/pos-terminal',
        permanent: false,
      },
      {
        source: '/pos/checkout-register',
        destination: '/pos/pos-terminal',
        permanent: false,
      },
      {
        source: '/organization/security',
        destination: '/organization/settings',
        permanent: false,
      },
      {
        source: '/pos/access',
        destination: '/pos/settings?tab=security',
        permanent: false,
      },
      {
        source: '/pos/kds',
        destination: '/pos/kitchen-display',
        permanent: false,
      },
      {
        source: '/pos/cfd',
        destination: '/pos/customer-display',
        permanent: false,
      },
      {
        source: '/kds',
        destination: '/pos/kitchen-display',
        permanent: false,
      },
      {
        source: '/pos/stock',
        destination: '/inventory/stock-warehouses',
        permanent: false,
      },
      {
        source: '/pos/stock-warehouses',
        destination: '/inventory/stock-warehouses',
        permanent: false,
      },
      {
        source: '/pos/transfers',
        destination: '/inventory/transfers',
        permanent: false,
      },
      {
        source: '/pos/purchase-orders',
        destination: '/inventory/purchase-orders',
        permanent: false,
      },
      {
        source: '/super-admin',
        destination: '/super-admin/dashboard',
        permanent: false,
      },
      {
        source: '/super-admin/reconciliation',
        destination: '/super-admin/finance/reconciliation',
        permanent: false,
      },
      {
        source: '/super-admin/security/users',
        destination: '/super-admin/users',
        permanent: false,
      },
      {
        source: '/super-admin/platform/users',
        destination: '/super-admin/users',
        permanent: false,
      },
      {
        source: '/hrm',
        destination: '/hrm/dashboard',
        permanent: false,
      },
      {
        source: '/accounting',
        destination: '/financial/dashboard',
        permanent: false,
      },
      {
        source: '/finance',
        destination: '/financial/dashboard',
        permanent: false,
      },
      {
        source: '/financial',
        destination: '/financial/dashboard',
        permanent: false,
      },
      {
        source: '/CodeBridgesOnboardingLaunchpad',
        destination: '/launchpad',
        permanent: false,
      },
      {
        source: '/inventory/checkout-register',
        destination: '/pos/pos-terminal',
        permanent: false,
      },
      {
        source: '/inventory/customer-display',
        destination: '/pos/customer-display',
        permanent: false,
      },
      {
        source: '/inventory/kitchen-display',
        destination: '/pos/kitchen-display',
        permanent: false,
      },
      {
        source: '/inventory/orders',
        destination: '/pos/orders',
        permanent: false,
      },
      {
        source: '/inventory/shifts',
        destination: '/pos/shifts',
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
