import PicuPage from "@/components/services/picu/PicuPage";

export const metadata = {
  alternates: { canonical: "/services/picu" },
  title: "Level III PICU in Madurai — Child Intensive Care | Rio",
  description: "Rio's Paediatric Intensive Care Unit provides round-the-clock critical care for seriously ill children — respiratory distress, dengue, meningitis and more, across Tamil Nadu.",
};

export default function Page() {
  return <PicuPage />;
}
