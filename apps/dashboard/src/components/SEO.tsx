import { Helmet } from "react-helmet-async";

export interface SEOProps {
  title?: string;
  description?: string;
}

export function SEO({
  title = "ProofLog Console & Organization Dashboard",
  description = "Zero-trust cryptographic audit log ledger console and API key manager.",
}: SEOProps) {
  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
    </Helmet>
  );
}
