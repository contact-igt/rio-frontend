import NicuPage from "@/components/services/nicu/NicuPage";

export const metadata = {
  alternates: { canonical: "/services/nicu" },
  title: "Level 3A NICU in Madurai — Newborn Intensive Care | Rio",
  description: "Rio's Level 3A NICU is the most advanced in South Tamil Nadu — incubators, ventilators, TPN, 24/7 neonatologist-led care for premature and critically ill newborns.",
};

export default function Page() {
  return <NicuPage />;
}
