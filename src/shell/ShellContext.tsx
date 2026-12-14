import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import type { ShellState } from "./useShellState";

const ShellContext = createContext<ShellState | null>(null);

export function ShellProvider({ value, children }: { value: ShellState; children: ReactNode }) {
  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}

export function useShell(): ShellState {
  const shell = useContext(ShellContext);
  if (!shell) throw new Error("useShell va usato dentro <ShellProvider>");
  return shell;
}
