"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminAccount, AdminOverviewData, supabase } from "../supabase";

export type AdminUser = AdminAccount;
export type AdminOverview = AdminOverviewData;

export interface AdminStats {
  totalPatients: number;
  totalTherapists: number;
  totalAdmins: number;
  totalAppointments: number;
  pendingAppointments: number;
}

const emptyOverview: AdminOverview = {
  patients: [],
  therapists: [],
  admins: [],
  totalTherapists: 0,
  counts: {},
  pendingAppointments: 0,
  appointments: [],
  recentActivity: [],
};

export function useAdminService() {
  const [overview, setOverview] = useState<AdminOverview>(emptyOverview);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [logs, setLogs] = useState<
    Array<{ id: string; action?: string; details?: any; created_at?: string; actor?: AdminAccount | null }>
  >([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setIsLoading(true);
    setError("");
    const [overviewResult, usersResult, logsResult] = await Promise.all([
      supabase.admin.getOverview(),
      supabase.admin.listUsers(),
      supabase.admin.listAuditLogs(150),
    ]);
    const failed = overviewResult.error || usersResult.error || logsResult.error;
    if (failed) {
      setError(failed.message);
    } else {
      setOverview(overviewResult.data);
      setUsers(usersResult.data);
      setLogs(logsResult.data);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    overview,
    users,
    logs,
    stats: {
      totalPatients: overview.patients.length,
      totalTherapists: overview.therapists.length,
      totalAdmins: overview.admins.length,
      totalAppointments: overview.appointments.length,
      pendingAppointments: overview.pendingAppointments,
    },
    isLoading,
    error,
    refresh: load,
    setUsers,
    setLogs,
  };
}
