"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

const WorkspaceContext = createContext(null);
const STORAGE_KEY = "dashboardProjectId";

export function WorkspaceProvider({ children }) {
  const [dashboardProjectId, setDashboardProjectId] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || "";
      setDashboardProjectId(saved);
    } catch {
      setDashboardProjectId("");
    }
    setReady(true);
  }, []);

  const selectDashboardProject = useCallback((id) => {
    const next = id || "";
    setDashboardProjectId(next);
    try {
      if (next) localStorage.setItem(STORAGE_KEY, next);
      else localStorage.removeItem(STORAGE_KEY);
    } catch {}
  }, []);

  return (
    <WorkspaceContext.Provider value={{ dashboardProjectId, selectDashboardProject, ready }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) {
    return { dashboardProjectId: "", selectDashboardProject: () => {}, ready: true };
  }
  return value;
}
