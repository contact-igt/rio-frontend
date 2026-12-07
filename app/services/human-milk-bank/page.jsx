import HumanMilkBankPage from "@/components/services/human-milk-bank/HumanMilkBankPage";

export const metadata = {
  alternates: { canonical: "/services/human-milk-bank" },
  title: "Human Milk Bank in Madurai — Donate Breast Milk | Rio",
  description: "Rio's Human Milk Bank provides safe, screened and pasteurised donor breast milk for premature and critically ill newborns in Tamil Nadu — operating 365 days a year.",
};

export default function Page() {
  return <HumanMilkBankPage />;
}
