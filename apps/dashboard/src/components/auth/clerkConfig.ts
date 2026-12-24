import { createContext, useContext } from "react";

export const ClerkConfigContext = createContext<{ isConfigured: boolean }>({
  isConfigured: false,
});

export function useClerkConfigured(): boolean {
  return useContext(ClerkConfigContext).isConfigured;
}
