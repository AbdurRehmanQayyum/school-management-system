"use client";

import { createContext, useContext } from "react";
import type { Campus } from "@/types/api";

export const CampusContext = createContext<{
  campusId: string;
  campuses: Campus[];
}>({ campusId: "", campuses: [] });
export function useActiveCampus() {
  return useContext(CampusContext);
}
