import { Helmet } from "react-helmet-async";

export interface SEOProps {
  title?: string;
  description?: string;
}

export function SEO({
  title = "ProofLog Dashboard",
  description = "Zero-trust cryptographic audit log ledger dashboard and API key manager.",
}: SEOProps) {
  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
    </Helmet>
  );
}
