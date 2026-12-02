"use client";

import { useCallback, useEffect, useState } from "react";

export interface UseStaffPermissionsResult {
  allowedSections: string[];
  role: string | null;
  isActive: boolean;
  loading: boolean;
  error: string | null;
  hasSectionAccess: (sectionKey: string) => boolean;
  refreshPermissions: () => Promise<void>;
}

export function useStaffPermissions(): UseStaffPermissionsResult {
  const [allowedSections, setAllowedSections] = useState<string[]>([]);
  const [role, setRole] = useState<string | null>(null);
  const [isActive, setIsActive] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshPermissions = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/me", {
        method: "GET",
        cache: "no-store",
        credentials: "include",
      });

      if (!res.ok) {
        setAllowedSections([]);
        setRole(null);
        setIsActive(false);
        if (res.status !== 401) {
          setError(`Failed to load permissions (${res.status})`);
        }
        return;
      }

      const data = await res.json();
      const rawSections: unknown = Array.isArray(data?.allowedSections)
        ? data.allowedSections
        : Array.isArray(data?.user?.allowedSections)
          ? data.user.allowedSections
          : [];

      const normalizedSections = Array.from(
        new Set(
          (Array.isArray(rawSections) ? rawSections : [])
            .filter((item): item is string => typeof item === "string")
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean)
        )
      );

      const nextActive =
        typeof data?.isActive === "boolean"
          ? data.isActive
          : typeof data?.user?.isActive === "boolean"
            ? data.user.isActive
            : true;

      const nextRole =
        typeof data?.role === "string"
          ? data.role
          : typeof data?.user?.role === "string"
            ? data.user.role
            : null;

      setRole(nextRole);
      setIsActive(nextActive);
      setAllowedSections(nextActive ? normalizedSections : []);
    } catch (err) {
      console.error("useStaffPermissions error:", err);
      setAllowedSections([]);
      setError("Network error while checking permissions");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPermissions();
  }, [refreshPermissions]);

  const hasSectionAccess = useCallback(
    (sectionKey: string) => {
      if (!isActive || !sectionKey) return false;
      return allowedSections.includes(sectionKey.trim().toLowerCase());
    },
    [allowedSections, isActive]
  );

  return {
    allowedSections,
    role,
    isActive,
    loading,
    error,
    hasSectionAccess,
    refreshPermissions,
  };
}