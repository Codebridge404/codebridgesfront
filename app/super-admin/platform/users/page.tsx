/**
 * Author: Antigravity Team
 * Date: 2026-12-25
 * Task: Redirect legacy /super-admin/platform/users to unified /super-admin/users
 */

import { redirect } from 'next/navigation';

export default function PlatformUsersRedirectPage() {
  redirect('/super-admin/users');
}
