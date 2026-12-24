import SiteFooter from "@/components/shared/SiteFooter";
import { SITE_LINKS } from "@/data/site";
import LegalHeader from "./LegalHeader";
import styles from "./legal.module.css";

export default function LegalLayout({ children }) {
  return (
    <div className="rio">
      <LegalHeader />
      <main className={styles.main}>
        <article>
          {children}
          <h2>Contact us</h2>
          <p>Call <a href={SITE_LINKS.call}>+91 77083 18222</a> or email <a href={SITE_LINKS.email}>info@riohospital.com</a>. Visit our <a href="/contact">contact page</a> for branch addresses and directions.</p>
          <small>Last updated <time dateTime="2026-12-24">24 December 2026</time></small>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
