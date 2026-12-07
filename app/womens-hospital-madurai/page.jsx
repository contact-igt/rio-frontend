import MaduraiHubPage from "@/components/hubs/MaduraiHubPage";
import { WOMENS_HUB } from "@/data/maduraiHubs";

export const metadata = {
  alternates: { canonical: "/womens-hospital-madurai" },
  title: "Women's Hospital in Madurai — Maternity & Gynaecology | Rio",
  description: "NABH-accredited women's hospital in Madurai: painless and normal delivery, high-risk pregnancy, fetal medicine, gynaecology and IVF care at Rio.",
};

export default function Page() {
  return <MaduraiHubPage hub={WOMENS_HUB} />;
}
