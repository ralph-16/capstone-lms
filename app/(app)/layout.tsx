"use client";

import { useEffect } from "react";
import { AppShell } from "@/components/shell";
import { loadState } from "@/lib/store";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    loadState();
  }, []);
  return <AppShell>{children}</AppShell>;
}
