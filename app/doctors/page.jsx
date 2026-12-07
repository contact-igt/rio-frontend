import DoctorsPage from "@/components/doctors/DoctorsPage";

export const metadata = {
  alternates: { canonical: "/doctors" },
  title: "Our Doctors — Rio Children's Hospital",
  description: "Meet our team of experienced paediatricians, gynaecologists, neonatologists, fetal medicine specialists, and super-speciality doctors at Rio Children's Hospital.",
};

export default function Page() {
  return <DoctorsPage />;
}
