/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Wrap unified SuperAdminUsersView in Suspense for useSearchParams support
 */

import React, { Suspense } from 'react';
import { SuperAdminUsersView } from '@/components/security/users';

export const metadata = {
  title: 'Users | CodeBridge@',
  description: 'Manage platform and tenant user accounts, roles, credentials, and access permissions',
};

export default function SuperAdminUsersPage() {
  return (
    <Suspense fallback={null}>
      <SuperAdminUsersView />
    </Suspense>
  );
}
