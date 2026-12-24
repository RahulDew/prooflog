export type ApiKeyScope = "logs:write" | "logs:read" | "logs:verify";

export interface ScopeOption {
  id: ApiKeyScope;
  label: string;
  description: string;
}

export interface OrganisationInfo {
  id: string;
  clerkOrgId: string | null;
  name: string;
  slug: string | null;
  plan: string;
  dbMode: string;
  createdAt: string;
}

export interface ApiKeyRecord {
  id: string;
  name: string | null;
  prefix: string;
  scopes: string[];
  status: string;
  createdByClerkUserId?: string | null;
  revokedAt?: string | null;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
}
