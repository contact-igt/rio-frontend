import SiteFooter from "@/components/shared/SiteFooter";
import BlogHeader from "@/components/blog/BlogHeader";
import VerifyClient from "@/components/newsletter/VerifyClient";
import { isValidToken } from "@/lib/newsletterValidation.mjs";
import { linkMatchesConfiguredTenant } from "@/lib/newsletterApi.mjs";

// Never cached and never indexed. The token is a one-time secret, so also send no Referer from this page.
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Confirm your subscription — Rio Children's Hospital",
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
        <VerifyClient token={usable ? token : null} />
      </main>
      <SiteFooter />
    </div>
  );
}
