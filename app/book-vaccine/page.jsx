import BookVaccinePage from "@/components/book-vaccine/BookVaccinePage";

export const metadata = {
  alternates: { canonical: "/book-vaccine" },
  title: "Book a Vaccine | Rio Children's Hospital",
  description: "Book a vaccination visit for your child at Rio Children's Hospital.",
};

export default function Page() {
  return <BookVaccinePage />;
}
