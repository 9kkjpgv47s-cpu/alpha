"use client";

import { useState, useEffect } from "react";
import { Sidebar } from "@/components/Sidebar";
import { Button } from "@/components/ui/button";
import { PanelLeft } from "lucide-react";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "b") {
        e.preventDefault();
        setSidebarOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!mounted) {
    return (
      <div className="flex h-dvh max-h-dvh bg-background overflow-hidden">
        <aside className="w-[17.5rem] flex-shrink-0 border-r border-border bg-card hidden sm:block">
          <Sidebar onRequestCollapse={() => {}} />
        </aside>
        <div className="flex-1 flex flex-col min-w-0 min-h-0">{children}</div>
      </div>
    );
  }

  return (
    <div className="flex h-dvh max-h-dvh bg-background overflow-hidden">
      <aside
        className={`
          flex-shrink-0 border-r border-border bg-card transition-[width] duration-200 ease-out
          ${sidebarOpen ? "w-[17.5rem]" : "w-0"}
          overflow-hidden
        `}
      >
        <div className="w-[17.5rem] h-full">
          <Sidebar onRequestCollapse={() => setSidebarOpen(false)} />
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">
        {!sidebarOpen && (
          <Button
            variant="secondary"
            size="icon"
            className="absolute top-3 left-3 z-20 h-9 w-9 rounded-xl shadow-md border border-border"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open sidebar"
          >
            <PanelLeft className="h-4 w-4" />
          </Button>
        )}

        {children}
      </div>
    </div>
  );
}
