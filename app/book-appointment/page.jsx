import BookAppointmentPage from "@/components/book-appointment/BookAppointmentPage";

export const metadata = {
  alternates: { canonical: "/book-appointment" },
  title: "Book an Appointment — Rio Children's Hospital",
  description: "Book an appointment at Rio Children's Hospital for NICU, PICU, high-risk pregnancy, maternity, paediatric emergency and more. Request a call back from our care team today.",
};

export default function Page() {
  return <BookAppointmentPage />;
}
