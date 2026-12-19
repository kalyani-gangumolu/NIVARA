import { createContext, useContext } from "react";
import type { PatientResponse } from "../types/api";

export interface PatientState {
  patients: PatientResponse[];
  selected: PatientResponse | null;
  loading: boolean;
  error: string | null;
  selectPatient: (uuid: string) => void;
  reload: () => void;
}

export const PatientContext = createContext<PatientState | undefined>(undefined);

export function usePatients(): PatientState {
  const context = useContext(PatientContext);
  if (!context) {
    throw new Error("usePatients must be used within PatientProvider");
  }
  return context;
}
