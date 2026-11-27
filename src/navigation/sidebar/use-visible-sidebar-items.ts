"use client";

import { useMemo } from "react";

import { useAuth } from "@/components/auth/auth-provider";

import { filterSidebarItems } from "./filter-sidebar-items";
import { type NavGroup, sidebarItems } from "./sidebar-items";

export function useVisibleSidebarItems(): NavGroup[] {
  const { hasAnyPermission } = useAuth();

  return useMemo(() => filterSidebarItems(sidebarItems, hasAnyPermission), [hasAnyPermission]);
}
