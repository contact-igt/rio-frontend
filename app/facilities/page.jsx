import FacilitiesPage from "@/components/facilities/FacilitiesPage";

export const metadata = {
  alternates: { canonical: "/facilities" },
  title: "Facilities - Rio Children's Hospital",
  description:
    "Explore the facilities available at Rio Children's Hospital, including emergency support, diagnostics, vaccination and child-focused care infrastructure.",
};

export default function Page() {
  return <FacilitiesPage />;
}

