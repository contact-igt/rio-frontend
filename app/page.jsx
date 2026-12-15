import HomePage from "@/components/home/HomePage";

export const metadata = {
  alternates: { canonical: "/" },
  title: "Rio Women's and Children's Hospital in Madurai | Rio Hospital",
  openGraph: {
    title: "Rio Women's and Children's Hospital in Madurai | Rio Hospital",
    description: "24/7 emergency, NICU, PICU, maternity and high-risk pregnancy care across 4 branches in Tamil Nadu.",
    url: "/",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Rio Women's and Children's Hospital in Madurai | Rio Hospital",
    description: "24/7 emergency, NICU, PICU, maternity and high-risk pregnancy care across 4 branches in Tamil Nadu.",
  },
  description: "NABH-accredited women & children's hospital in Madurai. Level 3A NICU, Level III PICU, 24/7 paediatric emergency, maternity and gynaecology care.",
};

export default function Page() {
  return <HomePage />;
}
