import MaduraiHubPage from "@/components/hubs/MaduraiHubPage";
import { CHILDRENS_HUB } from "@/data/maduraiHubs";

export const metadata = {
  alternates: { canonical: "/childrens-hospital-madurai" },
  title: "Children's Hospital in Madurai — NICU & PICU | Rio",
  description: "NABH-accredited children's hospital in Madurai: Level 3A NICU, Level III PICU, 24/7 paediatric emergency, vaccination and child specialists.",
};

export default function Page() {
  return <MaduraiHubPage hub={CHILDRENS_HUB} />;
}
