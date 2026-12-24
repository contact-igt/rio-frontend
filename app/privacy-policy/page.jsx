import LegalLayout from "@/components/legal/LegalLayout";

export const metadata = {
  title: "Privacy Policy | Rio Children's Hospital",
  description: "How Rio Children’s Hospital handles appointment enquiries, vaccine schedules, newsletter subscriptions and privacy requests.",
  alternates: { canonical: "/privacy-policy" },
};

export default function Page() {
  return (
    <LegalLayout>
      <h1>Privacy Policy</h1>
      <p>This policy explains how Rio Children’s Hospital handles information when you visit our website, request a consultation, generate a vaccine schedule or subscribe to hospital updates.</p>
      <p>If your question concerns a consultation, admission or medical record, please contact the branch where you received care. Include only enough information to help the team identify your request.</p>

      <h2>Appointment and contact forms</h2>
      <p>When you contact us, we ask for your name and mobile number. Depending on the form, you can also select a branch and service and add a message. These details help our team understand your enquiry, route it to the appropriate branch and call you about available appointments.</p>
      <p>A short message such as “I would like a paediatric consultation in Madurai” is enough. Please keep detailed medical histories, test results, identity documents and payment details out of general enquiry forms.</p>

      <h2>Children’s information and family enquiries</h2>
      <p>A parent or guardian should complete forms for a child and provide a phone number where they can be reached. If you are helping another adult arrange care, ask their permission before sharing their information. Tell our team who should receive the callback, particularly if family members share a phone.</p>

      <h2>Vaccine schedules and downloads</h2>
      <p>The vaccine form asks for the registration number, parent’s name, child’s name, date of birth, gender and phone number. The website uses the date of birth to calculate the schedule. It also sends the registration details to our booking service when you generate the schedule, even if you do not download a copy.</p>
      <p>A downloaded PDF includes personal details. Save it on a device you trust and remove any copies left on shared computers. If you entered an incorrect date of birth, contact the hospital to correct the registration as well as generating a new schedule.</p>

      <h2>Newsletters and feedback</h2>
      <p>When you subscribe, we use your email address to verify the request and send updates. Use the unsubscribe link in a newsletter to stop those emails. This does not cancel an appointment request or prevent the hospital from responding to an existing enquiry.</p>
      <p>If you send feedback about a blog article, we use it to understand which topics readers find helpful. Please keep patient names and medical details out of feedback.</p>

      <h2>Technical information and cookies</h2>
      <p>When you submit a registration, the website may use ipify to look up your public IP address. The registration service can receive that address and a campaign source included in the page link. The source helps identify how visitors reached the form.</p>
      <p>We use Google Tag Manager to manage website tags. Depending on which tags are active, they may use cookies or collect information about page visits and interactions. Your browser settings let you review, block or delete cookies.</p>

      <h2>Service providers and external links</h2>
      <p>Our registration, hosting and email providers may process information to deliver these services. Hospital staff may use shared tools such as Google Sheets to organise enquiries. We may also disclose information when required by law or in response to a lawful request from an authority.</p>
      <p>If you open WhatsApp, social media or a map, the provider’s own privacy policy applies. Review any message before sending it, especially when writing on behalf of a child.</p>

      <h2>Retention and security</h2>
      <p>How long an enquiry is needed depends on whether the team is still arranging care, responding to a complaint or meeting a recordkeeping obligation. A website enquiry and a clinical record created during a visit are separate. Please specify which one you mean when asking about retention or deletion.</p>
      <p>No online service can guarantee complete security. If you believe someone submitted your details without permission or a callback went to the wrong number, contact the hospital promptly.</p>

      <h2>Access, corrections and complaints</h2>
      <p>You can contact us to ask about information you submitted, correct an error, request deletion or withdraw permission for further contact. Give the approximate date, branch and type of form. We may need to verify your identity or your authority to act for a child before discussing a record.</p>
      <p>If you have a privacy complaint, ask for the hospital administration. Please avoid sending sensitive documents by email until the team explains how to share them.</p>

      <h2>Policy updates</h2>
      <p>We will publish revisions here and update the date below when the way we handle website information changes.</p>
    </LegalLayout>
  );
}
