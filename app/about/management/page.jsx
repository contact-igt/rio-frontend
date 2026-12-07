import ManagementPage from "@/components/about/ManagementPage";

export const metadata = {
  alternates: { canonical: "/about/management" },
  title: "Management Team — Rio Children's Hospital",
  description: "Meet the leadership and administration team directing operations and clinical quality at Rio Children's Hospital branches in Tamil Nadu.",
};

export default function Page() {
  return <ManagementPage />;
}
