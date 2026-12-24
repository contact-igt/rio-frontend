import LegalLayout from "@/components/legal/LegalLayout";

export const metadata = {
  title: "Terms & Conditions | Rio Children's Hospital",
  description: "Terms for using Rio Children’s Hospital’s website, requesting appointments and generating a child’s vaccine schedule.",
  alternates: { canonical: "/terms-and-conditions" },
};

export default function Page() {
  return (
    <LegalLayout>
      <h1>Terms &amp; Conditions</h1>
      <p>These terms apply when you use the Rio Children’s Hospital website to explore services, contact a branch, request a visit or generate a vaccine schedule. By using the website, you agree to these terms. If you disagree, please contact the hospital directly instead.</p>

      <h2>Health information and emergencies</h2>
      <p>Our articles, doctor profiles and service descriptions provide general information. A clinician who knows your circumstances can explain which options are appropriate for you or your child. Reading a page or submitting a form does not establish a diagnosis or give consent for treatment.</p>
      <p>If you need urgent medical help, seek emergency care immediately. Do not wait for a website acknowledgement, email, WhatsApp response or callback. An online request does not guarantee that emergency assistance has been dispatched.</p>

      <h2>Requests for children and other family members</h2>
      <p>A parent or guardian should complete a child’s booking or vaccine registration. Please use contact details that the hospital can use to reach the responsible adult. If you arrange a visit for another adult, obtain their permission before entering their details.</p>
      <p>Helping a patient make an appointment does not automatically authorise you to receive their medical records or make decisions about treatment.</p>

      <h2>Appointments and branch availability</h2>
      <p>Choose the branch and service that best match your enquiry. A successful submission acknowledges your request. Please wait for the hospital to confirm the doctor, date, time and location before making travel arrangements.</p>
      <p>Services, facilities and specialist schedules may vary by branch. If your visit depends on a particular doctor or test, call the branch to check availability and ask whether you need to bring previous reports.</p>

      <h2>Changing or cancelling a visit</h2>
      <p>To change an appointment, contact the hospital with the patient’s name, branch and original appointment time. The team can check other available slots. A second online enquiry does not automatically cancel an earlier booking.</p>

      <h2>Using the vaccine schedule</h2>
      <p>The schedule uses the date of birth you enter. Check the child’s details before saving or printing the PDF. If you notice an error, generate a corrected copy and contact the hospital about any registration details that need updating.</p>
      <p>The suggested dates do not confirm an appointment, vaccine availability or a dose already given. Bring your child’s vaccination record to the visit so the paediatrician can review previous doses and advise on any changes.</p>

      <h2>Fees and insurance</h2>
      <p>Ask your chosen branch about current fees and what an estimate includes. Costs may depend on the consultation, tests, medicines and procedures involved. A website enquiry does not confirm a treatment price or insurance approval. Check your coverage and any authorisation requirements with your insurer.</p>

      <h2>Responsible use and privacy</h2>
      <p>Provide accurate information and only submit details you have permission to share. Do not impersonate another person, send unsolicited messages, interfere with the forms or attempt to access another patient’s information.</p>
      <p>Our <a href="/privacy-policy">Privacy Policy</a> explains how we handle form submissions, children’s details, newsletter preferences and requests to correct information.</p>

      <h2>Content and external services</h2>
      <p>You may save information for personal use or to discuss with your clinician. Please seek permission before using the hospital’s name, logo, photographs or articles in advertising or commercial publications. Do not imply that the hospital endorses a product without permission.</p>
      <p>External services such as WhatsApp, Google Maps and social networks have their own terms. If a link fails or directions appear outdated, use our contact page to check the branch address.</p>

      <h2>Website availability and complaints</h2>
      <p>Maintenance or connection problems can interrupt a submission. If you are unsure whether a request went through, contact the hospital before sending another copy. To report a website problem, share the page address, approximate time and a brief description without including medical documents.</p>

      <h2>Governing law and disputes</h2>
      <p>Indian law governs these terms. Please contact the hospital administration so we can try to resolve any concern informally. This does not limit remedies available under applicable law.</p>

      <h2>Severability and waiver</h2>
      <p>If a provision cannot be enforced, the remaining terms continue to apply. Choosing not to enforce a provision on one occasion does not waive the right to enforce it later.</p>

      <h2>Changes to these terms</h2>
      <p>We may revise these terms as our services and website features change. Revisions apply to website use from the date they are posted. You can check the date below when you return.</p>
    </LegalLayout>
  );
}
