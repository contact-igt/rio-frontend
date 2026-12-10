import SiteFooter from "@/components/shared/SiteFooter";
import BlogHeader from "@/components/blog/BlogHeader";
import TokenActionClient from "@/components/newsletter/TokenActionClient";
import { isValidToken } from "@/lib/newsletterValidation.mjs";
import { linkMatchesConfiguredTenant } from "@/lib/newsletterApi.mjs";

// Never cached and never indexed; the token is a secret, so also send no Referer. Rendering never calls the CRM: the
// token is only spent when the visitor presses the confirm button (scanner-safe).
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Subscribe again — Rio Children's Hospital",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

const first = (value) => (Array.isArray(value) ? value[0] : value);

export default function Page({ searchParams }) {
  const token = first(searchParams?.token);
  // client_public_id in the link is only compared with the configured tenant, never used to choose one.
  const usable = isValidToken(token) && linkMatchesConfiguredTenant(first(searchParams?.client_public_id));
  return (
    <div className="rio">
      <BlogHeader blogActive={false} />
      <main>
        <TokenActionClient mode="resubscribe" token={usable ? token : null} />
      </main>
      <SiteFooter />
    </div>
  );
}
