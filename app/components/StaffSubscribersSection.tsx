"use client";

import React from "react";
import { useStaffPermissions } from "@/hooks/useStaffPermissions";

export interface StaffSubscribersSectionProps {
  children: React.ReactNode;
  sectionKey?: string;
}

export default function StaffSubscribersSection({
  children,
  sectionKey = "subscribers",
}: StaffSubscribersSectionProps) {
  const { loading, isActive, hasSectionAccess, refreshPermissions } =
    useStaffPermissions();

  if (loading) {
    return (
      <div className="p-6 text-sm text-gray-500">
        Checking section access...
      </div>
    );
  }

  if (!isActive || !hasSectionAccess(sectionKey)) {
    return (
      <div className="p-6 rounded-lg border text-center space-y-2">
        <h3 className="text-base font-medium">No Section Access Assigned Yet</h3>
        <p className="text-sm text-gray-500">
          অ্যাডমিন এখনো এই সেকশনের পারমিশন অন করেননি।
        </p>
        <button
          type="button"
          onClick={() => refreshPermissions()}
          className="mt-2 px-3 py-1.5 text-xs rounded border"
        >
          Refresh Access
        </button>
      </div>
    );
  }

  return <>{children}</>;
}