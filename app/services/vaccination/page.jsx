import VaccinationPage from "@/components/services/vaccination/VaccinationPage";

export const metadata = {
  alternates: { canonical: "/services/vaccination" },
  title: "Child Vaccination Centre in Madurai | Rio",
  description: "Complete child vaccination services at Rio Children's Hospital — national immunisation schedule, free SMS reminders, cold-chain protected and uninterrupted 3-level power backup.",
};

export default function Page() {
  return <VaccinationPage />;
}
