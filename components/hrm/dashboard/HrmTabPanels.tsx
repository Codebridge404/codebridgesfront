/**
 * Author: Antigravity Team
 * Date: 2026-12-17
 * Task: HRM-Phases-1-5 - Wire all live HRM module views into HrmTabPanels
 */

'use client';

import React from 'react';
import {
  HrmKpiCards,
  AttendanceRateCard,
  LeaveRequestsCard,
  StaffRosterTable,
} from './index';
import { HrmAttendanceTable } from '../attendance/HrmAttendanceTable';
import { HrmLeavesView } from '../leaves/HrmLeavesView';
import { HrmShiftRosterView } from '../schedules/HrmShiftRosterView';
import { HrmDocumentsVaultView } from '../documents/HrmDocumentsVaultView';
import { HrmPayrollStudioView } from '../payroll/HrmPayrollStudioView';
import { HrmStatutoryReportsView } from '../reports/HrmStatutoryReportsView';
import { HrmSettingsView } from '../settings/HrmSettingsView';

interface HrmTabPanelsProps {
  currentTab: string;
  loadingMetrics?: boolean;
  staffCount?: number;
  grossPayroll?: number;
  rolesCount?: { directors: number; managers: number; staff: number };
  settingsSaved?: boolean;
  setSettingsSaved?: (v: boolean) => void;
}

export function HrmTabPanels({ currentTab }: HrmTabPanelsProps) {
  if (currentTab === 'overview') {
    return (
      <div className="space-y-6">
        <HrmKpiCards />
        <StaffRosterTable />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <AttendanceRateCard />
          <LeaveRequestsCard />
        </div>
      </div>
    );
  }

  if (currentTab === 'roster' || currentTab === 'employees') {
    return (
      <div className="space-y-6">
        <StaffRosterTable />
        <AttendanceRateCard />
      </div>
    );
  }

  if (currentTab === 'attendance') {
    return (
      <div className="space-y-6">
        <HrmAttendanceTable />
        <HrmShiftRosterView />
        <AttendanceRateCard />
      </div>
    );
  }

  if (currentTab === 'leaves') {
    return <HrmLeavesView />;
  }

  if (currentTab === 'payroll') {
    return <HrmPayrollStudioView />;
  }

  if (currentTab === 'docs' || currentTab === 'documents') {
    return <HrmDocumentsVaultView />;
  }

  if (currentTab === 'reports') {
    return <HrmStatutoryReportsView />;
  }

  if (currentTab === 'settings') {
    return <HrmSettingsView />;
  }

  return (
    <div className="space-y-6">
      <HrmKpiCards />
      <StaffRosterTable />
    </div>
  );
}
