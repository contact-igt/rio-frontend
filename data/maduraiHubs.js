// Content for the two Madurai landing pages. Every claim here already appears
// elsewhere on the site; add new facts only once the hospital has confirmed them.

export const MADURAI_BRANCHES = [
  {
    name: "Madurai (Main)",
    street: "Tuticorin Ring Road, Masthanpatti Road, opp. Annamalaiar School",
    postalCode: "625020",
    phones: [["77083 18222", "+917708318222"], ["0452-2555222", "+914522555222"]],
  },
  {
    name: "Southwing, Madurai",
    street: "41, Madakulam Main Road, Pasumpon Nagar, Palanganatham",
    postalCode: "625003",
    phones: [["74186 61222", "+917418661222"], ["0452-4036444", "+914524036444"]],
  },
];

export const WOMENS_HUB = {
  path: "/womens-hospital-madurai",
  banner: "/assets/maternity/hero.png",
  eyebrow: "For Women",
  h1: "Women's Hospital in Madurai",
  lede: "Rio provides maternity, high-risk pregnancy, fetal medicine, gynaecology and fertility care in Madurai, with newborn intensive care available for babies who need it.",
  intro: [
    "Rio is a NABH-accredited hospital for women and children. If you are looking for a women's hospital in Madurai, our obstetricians, gynaecologists and fetal medicine specialists can care for you from pre-pregnancy planning through delivery and beyond.",
    "Care for mother and baby is closely linked. Fetal medicine specialists, obstetricians and neonatologists work together, so a delivery plan can be made with the newborn team ready when specialised care is expected.",
  ],
  highlights: [
    "NABH accredited", "Painless labour support", "Normal & caesarean packages",
    "High-risk pregnancy care", "Fetal medicine & scans", "Gynaecology", "Fertility & IVF",
  ],
  servicesTitle: "Care for every stage of a woman's life",
  services: [
    { title: "Maternity & delivery", href: "/services/maternity", link: "Maternity hospital in Madurai",
      desc: "Antenatal check-ups, scans, counselling, maternal vaccinations, painless labour options including epidural analgesia where appropriate, normal and caesarean delivery packages, and postnatal care." },
    { title: "High-risk pregnancy", href: "/services/high-risk-pregnancy", link: "High-risk pregnancy care in Madurai",
      desc: "Closer monitoring for blood pressure in pregnancy, gestational diabetes, bleeding, reduced fetal growth, twins or multiples, previous complications and age-related risk." },
    { title: "Fetal medicine", href: "/services/fetal-medicine", link: "Fetal medicine in Madurai",
      desc: "Anomaly scan at 18 to 22 weeks, growth scans, Doppler studies and fetal well-being checks, so concerns can be found early and delivery planned." },
    { title: "Gynaecology", href: "/services/gynaecology", link: "Gynaecologist in Madurai",
      desc: "Menstrual disorders, PCOS and hormonal concerns, fibroids and ovarian cysts, menopause care, cervical cancer screening and minimally invasive procedures." },
    { title: "Fertility & IVF", href: "/services/fertility-ivf", link: "Fertility and IVF centre in Madurai",
      desc: "Fertility evaluation, hormonal care, follicular monitoring, IVF and counselling, continuing into maternity care after you conceive." },
    { title: "Newborn care after delivery", href: "/services/nicu", link: "Level 3A NICU in Madurai",
      desc: "Rio's Level 3A NICU cares for premature, low-birth-weight and critically ill newborns, supported by the Human Milk Bank." },
  ],
  doctorsTitle: "Our obstetricians, gynaecologists and fetal medicine specialists",
  departments: ["Obstetric and Gynecology", "Fetal Medicine"],
  faqs: [
    { q: "Which hospital in Madurai offers maternity and gynaecology care with newborn intensive care?", a: "Rio offers maternity, high-risk pregnancy and gynaecology care, with a Level 3A NICU for newborns who need intensive care." },
    { q: "Is painless delivery available?", a: "Yes. Painless labour support, including epidural analgesia where appropriate, is offered with continuous monitoring of mother and baby." },
    { q: "Do you offer both normal and caesarean delivery?", a: "Yes. Packages are available for both normal delivery and caesarean section. Please call us for current charges." },
    { q: "I have been told my pregnancy is high-risk. What should I do?", a: "Book a consultation early. You may need more frequent check-ups and scans, fetal medicine input and a delivery plan made with the newborn care team." },
    { q: "Do I need a referral to see a gynaecologist?", a: "No. You can book an appointment with our gynaecologists directly." },
    { q: "Where is Rio in Madurai?", a: "Rio has two Madurai locations: the Main hospital on Tuticorin Ring Road, Masthanpatti, and Southwing on Madakulam Main Road, Palanganatham." },
  ],
  other: { href: "/childrens-hospital-madurai", label: "Children's Hospital in Madurai" },
};

export const CHILDRENS_HUB = {
  path: "/childrens-hospital-madurai",
  banner: "/assets/nicu/advanced-nicu.png",
  eyebrow: "For Children",
  h1: "Children's Hospital in Madurai",
  lede: "Rio cares for children from birth to 18 years in Madurai, with a Level 3A NICU, a Level III PICU and 24/7 paediatric emergency care.",
  intro: [
    "Rio is a NABH-accredited hospital for women and children, and received the CII award as No. 1 Children's Hospital in Tamil Nadu in 2022 and 2025. Families looking for a children's hospital in Madurai can bring everything from a fever or vaccination to a critical illness.",
    "Our NICU holds Level III A accreditation from the National Neonatology Forum, and our PICU holds Level III accreditation from the Indian Academy of Paediatrics. Intensive care, emergency care and paediatric specialists support one another.",
  ],
  highlights: [
    "NABH accredited", "Level 3A NICU", "Level III PICU", "24/7 paediatric emergency",
    "Birth to 18 years", "Paediatric super specialities", "Human Milk Bank",
  ],
  servicesTitle: "Care from the first hour to the teenage years",
  services: [
    { title: "Newborn intensive care", href: "/services/nicu", link: "Level 3A NICU in Madurai",
      desc: "For premature, low-birth-weight and critically ill newborns, with ventilators, incubators, phototherapy, parenteral nutrition and round-the-clock monitoring." },
    { title: "Paediatric intensive care", href: "/services/picu", link: "PICU in Madurai",
      desc: "Critical care for severe respiratory distress, severe asthma, shock, dengue, seizures, meningitis, cardiac and metabolic problems." },
    { title: "24/7 paediatric emergency", href: "/services/emergency", link: "Children's emergency care in Madurai",
      desc: "For high fever or seizures, breathing difficulty, accidents, severe dehydration, poisoning and allergic reactions. No appointment is needed." },
    { title: "General paediatrics", href: "/services/general-paediatrics", link: "Paediatrician in Madurai",
      desc: "Fever, infections, asthma and allergies, digestion problems, growth, nutrition and developmental check-ups." },
    { title: "Vaccination", href: "/services/vaccination", link: "Child vaccination in Madurai",
      desc: "Vaccines on the national immunisation schedule, free SMS dose reminders and a cold chain with three-level power backup." },
    { title: "Paediatric super specialities", href: "/paediatric-super-specialities", link: "Paediatric super specialists in Madurai",
      desc: "Specialist care for complex childhood conditions, with intensive care and emergency support." },
    { title: "Human Milk Bank", href: "/services/human-milk-bank", link: "Human Milk Bank in Madurai",
      desc: "Screened and pasteurised donor human milk for premature and critically ill newborns who cannot be breastfed by their own mothers." },
  ],
  doctorsTitle: "Our neonatologists, intensivists and paediatricians",
  departments: ["Neonatal Intensive Care Unit", "Paediatric Intensive Care Unit", "General Paediatric"],
  faqs: [
    { q: "Is there a 24-hour children's hospital in Madurai?", a: "Yes. Rio's paediatric emergency is open 24 hours a day, every day. In an emergency, come straight in or call +91 77083 18222." },
    { q: "Which hospital in Madurai can care for premature babies?", a: "Rio's Level 3A NICU cares for premature, low-birth-weight and critically ill newborns, led by neonatologists and trained nurses." },
    { q: "What ages do you care for?", a: "Children from birth to 18 years." },
    { q: "Do you have intensive care for older children?", a: "Yes. The Level III PICU cares for children with life-threatening illnesses, with paediatric intensivists and specialised nurses." },
    { q: "Do you give vaccinations?", a: "Yes. We follow the national immunisation schedule and send free SMS reminders for upcoming doses." },
    { q: "Where is Rio in Madurai?", a: "Rio has two Madurai locations: the Main hospital on Tuticorin Ring Road, Masthanpatti, and Southwing on Madakulam Main Road, Palanganatham." },
  ],
  other: { href: "/womens-hospital-madurai", label: "Women's Hospital in Madurai" },
};
