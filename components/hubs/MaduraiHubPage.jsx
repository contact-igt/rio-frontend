"use client";

import { useEffect, useState } from "react";
import SiteFooter from "@/components/shared/SiteFooter";
import SiteLogo from "@/components/shared/SiteLogo";
import MobileNav from "@/components/shared/MobileNav";
import NavManagement from "@/components/shared/NavManagement";
import NavDoctors from "@/components/shared/NavDoctors";
import NavTreatments from "@/components/shared/NavTreatments";
import TopStrip from "@/components/shared/TopStrip";
import { doctors } from "@/data/doctors";
import { heroImgProps } from "@/lib/heroImage.mjs";
import { SITE_LINKS } from "@/data/site";
import { MADURAI_BRANCHES } from "@/data/maduraiHubs";
import { SITE_URL } from "@/lib/siteUrl";
import styles from "@/components/services/maternity/styles.module.css";
import links from "./MaduraiHubPage.module.css";

function schema(hub) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: hub.h1, item: `${SITE_URL}${hub.path}` },
        ],
      },
      ...MADURAI_BRANCHES.map((b) => ({
        "@type": "Hospital",
        name: `Rio Children's Hospital — ${b.name}`,
        alternateName: "Rio Hospital for Women & Children",
        url: `${SITE_URL}${hub.path}`,
        telephone: b.phones[0][1],
        address: {
          "@type": "PostalAddress",
          streetAddress: b.street,
          addressLocality: "Madurai",
          addressRegion: "Tamil Nadu",
          postalCode: b.postalCode,
          addressCountry: "IN",
        },
      })),
    ],
  };
}

export default function MaduraiHubPage({ hub }) {
  const [solid, setSolid] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const team = doctors.filter((d) => hub.departments.includes(d.department));

  return (
    <div className={`rio ${styles.page}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema(hub)) }} />

      <TopStrip />

      <header className={`header ${solid ? "solid" : ""}`}>
        <SiteLogo />
        <nav className="nav"><a href="/">Home</a><a href="/about">About</a>
          <NavManagement /><NavDoctors /><a href="/paediatric-super-specialities">Pediatric Super Specialities</a><NavTreatments /><a href="/facilities">Facilities</a><a href="/blog">Blog</a><a href="/contact">Contact</a></nav>
        <div className="nav-cta">
          <a className="btn btn-line btn-sm" href="/book-vaccine">Book Vaccine</a>
          <a className="btn btn-coral btn-sm" href="/book-appointment">Book an Appointment</a>
        </div>
        <button className="hamburger" aria-label="Open menu" onClick={() => setMenuOpen(true)}><span /><span /><span /></button>
      </header>

      <MobileNav open={menuOpen} onClose={() => setMenuOpen(false)} />

      <main>
        <section className="shero">
          <div className="shero-bg"><div className="img-wrap"><img {...heroImgProps(hub.banner)} alt="" /></div></div>
          <div className="shero-veil" />
          <div className="shero-in">
            <span className="eyebrow light"><i className="ey-dot" />{hub.eyebrow}</span>
            <h1>{hub.h1}</h1>
            <p className="lede">{hub.lede}</p>
            <div className="shero-cta">
              <a className="btn btn-cta" href="/book-appointment">Book an Appointment</a>
              <a className="btn btn-pink" href={SITE_LINKS.call}>Call +91 77083 18222</a>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <h2>Rio, for families in Madurai</h2>
            {hub.intro.map((p) => <p className="sec-note" key={p}>{p}</p>)}
            <div className="covers">{hub.highlights.map((h) => <span key={h} className="cov"><i />{h}</span>)}</div>
          </div>
        </section>

        <section className="section tint-blue">
          <div className="wrap">
            <div className="sec-head center"><h2>{hub.servicesTitle}</h2></div>
            <div className="feat-grid">
              {hub.services.map((s) => (
                <div className="feat" key={s.href}>
                  <h3>{s.title}</h3>
                  <p>{s.desc}</p>
                  <p><a className={links.link} href={s.href}>{s.link} →</a></p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap">
            <div className="sec-head center"><h2>{hub.doctorsTitle}</h2></div>
            <div className="feat-grid">
              {team.map((d) => (
                <div className="feat" key={d.name}>
                  <h3>{d.name}</h3>
                  <p>{d.qualifications}</p>
                  <p>{d.role}</p>
                </div>
              ))}
            </div>
            <p className="sec-note"><a href="/doctors">See all our doctors →</a></p>
          </div>
        </section>

        <section className="section tint-blue">
          <div className="wrap">
            <div className="sec-head center"><h2>Find us in Madurai</h2></div>
            <div className="feat-grid">
              {MADURAI_BRANCHES.map((b) => (
                <div className="feat" key={b.name}>
                  <h3>{b.name}</h3>
                  <p>{b.street}, Madurai, Tamil Nadu {b.postalCode}</p>
                  {b.phones.map(([label, tel]) => <p key={tel}><a href={`tel:${tel}`}>{label}</a></p>)}
                  <p><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Rio Hospital, ${b.street}, Madurai ${b.postalCode}`)}`} target="_blank" rel="noreferrer">Get directions →</a></p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="section tint-pink">
          <div className="wrap">
            <div className="sec-head center"><h2>Questions families ask</h2></div>
            <div className="faq">
              {hub.faqs.map((f) => (
                <div className="faq-item open" key={f.q}>
                  <h3 className="faq-q">{f.q}</h3>
                  <div className="faq-a"><p>{f.a}</p></div>
                </div>
              ))}
            </div>
            <p className="sec-note">Also see: <a href={hub.other.href}>{hub.other.label} →</a></p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
