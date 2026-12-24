import { createContext, useContext } from "react";

export const ClerkConfigContext = createContext<{ isConfigured: boolean }>({
  isConfigured: false,
});

export function useClerkConfigured() {
  return useContext(ClerkConfigContext).isConfigured;
}
