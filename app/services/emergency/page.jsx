import EmergencyPage from "@/components/services/emergency/EmergencyPage";

export const metadata = {
  alternates: { canonical: "/services/emergency" },
  title: "24/7 Children's Emergency in Madurai | Rio",
  description: "Round-the-clock paediatric emergency care at Rio Children's Hospital — immediate response for sudden illness, accidents and critical conditions, backed by NICU and PICU support.",
};

export default function Page() {
  return <EmergencyPage />;
}
