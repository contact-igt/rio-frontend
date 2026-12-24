"use client";

import { useState } from "react";
import Logo from "@/components/shared/SiteLogo";
import NavTreatments from "@/components/shared/NavTreatments";
import MobileNav from "@/components/shared/MobileNav";
import NavManagement from "@/components/shared/NavManagement";
import NavDoctors from "@/components/shared/NavDoctors";
import TopStrip from "@/components/shared/TopStrip";
import { SITE_LINKS } from "@/data/site";

export default function LegalHeader() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <TopStrip callHref={SITE_LINKS.call} />
      <header className="header solid">
        <Logo />
        <nav className="nav">
          <a href="/">Home</a>
          <a href="/about">About</a>
          <NavManagement />
          <NavDoctors />
          <a href="/paediatric-super-specialities">Pediatric Super Specialities</a>
          <NavTreatments />
          <a href="/facilities">Facilities</a>
          <a href="/blog">Blog</a>
          <a href="/contact">Contact</a>
        </nav>
        <div className="nav-cta">
          <a className="btn btn-line btn-sm" href="/book-vaccine">Book Vaccine</a>
          <a className="btn btn-coral btn-sm" href="/book-appointment">Book an Appointment</a>
        </div>
        <button className="hamburger" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><span /><span /><span /></button>
      </header>
      <MobileNav open={open} onClose={() => setOpen(false)} />
    </>
  );
}
