import TreatmentsPage from "@/components/treatments/TreatmentsPage";

export const metadata = {
  alternates: { canonical: "/treatments" },
  title: "All Treatments — Rio Children's Hospital | Women & Child Specialists",
  description: "Browse all treatments at Rio Children's Hospital — NICU, PICU, high-risk pregnancy, fetal medicine, maternity, vaccination, paediatric emergency and more across 4 Tamil Nadu branches.",
};

export default function Page() {
  return <TreatmentsPage />;
}
