/**
 * News & Achievements content for /news-and-achievements. Standalone static data: no CRM, API or database.
 *
 * Facts, dates and source URLs are exactly as supplied (URLs extracted from the original Word document). Descriptions only
 * restate the supplied headline. `image` is an authentic existing RIO asset or the publication's own thumbnail; items with
 * `image: null` render the shared source-based fallback (icon + publication name).
 * Reachability check (2026-12-11): all URLs answer 200 except India Book of Records, which returns 403 to scripted requests.
 */

export const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "news", label: "News" },
  { id: "achievements", label: "Achievements" },
  { id: "videos", label: "Videos" },
];

export const NEWS_ITEMS = [
  {
    id: "cpr-512-villagers",
    category: "achievements",
    title: "Rio helps train 512 villagers in CPR in one day, earning India Book of Records recognition",
    description: "India Book of Records recognition for CPR training delivered to 512 villagers in a single day.",
    source: "India Book of Records",
    dateLabel: "January 2025",
    isoDate: "2025-01",
    url: "https://indiabookofrecords.in/maximum-villagers-trained-in-cpr-in-a-day/",
    cta: "View Recognition",
    icon: "award",
    // Existing site asset (India Book of Records emblem, also used in the homepage Awards section).
    image: { src: "/assets/shared/award2.png", alt: "India Book of Records emblem", fit: "contain", round: true },
  },
  {
    id: "donor-milk-520-litres",
    category: "news",
    title: "Rio paediatrician reports 520 litres of donor milk delivered to 437 children in Madurai",
    description: "A Rio paediatrician reports 520 litres of donor milk reaching 437 children in Madurai.",
    source: "Dinamalar",
    dateLabel: "November 2026",
    isoDate: "2026-11",
    url: "https://l-www.dinamalar.com/news/tamil-nadu-district-news-madurai/donate-breast-milk/4388783",
    cta: "Read Full Article",
    icon: "news",
    image: null,
  },
  {
    id: "rotary-human-milk-bank",
    category: "news",
    title: "Madurai District Collector opens ₹50 lakh Rotary Human Milk Bank at Rio Hospital",
    description: "The ₹50 lakh Rotary Human Milk Bank at Rio Hospital was opened by the Madurai District Collector.",
    source: "Lotus Times",
    dateLabel: "April 2025",
    isoDate: "2025-04",
    url: "https://www.lotustimes.org/2025/04/26/human-milk-bank-opened-in-madurai-to-feed-babies-with-mothers-milk-thanks-to-rotary-club-initiative-with-rs-50-lakhs-project-cost/",
    cta: "Read Full Article",
    icon: "news",
    image: null,
  },
  {
    id: "cii-medclave-2025",
    category: "achievements",
    title: "Rio announces “Best Hospital in Tamil Nadu for Children” award at CII TN MedClave 2025",
    description: "Announcement by Dr M. Saravanan of the “Best Hospital in Tamil Nadu for Children” award at CII TN MedClave 2025.",
    source: "Announcement by Dr M. Saravanan",
    dateLabel: null,
    isoDate: null,
    url: "https://www.linkedin.com/posts/dr-m-saravanan-4502a4169_riochildrenshospital-ciiawards-healthcareexcellence-activity-7383335464205955072-NMdK",
    cta: "View Announcement",
    icon: "award",
    // Existing site asset: the CII TN MedClave 2025 "Honours for Healthcare Excellence – Pediatrics" award artwork (homepage Awards section).
    // To use the original plaque photo instead, add it under public/assets/shared/ and change only `src`.
    image: { src: "/assets/shared/award4.png", alt: "CII TN MedClave 2025 award: Honours for Healthcare Excellence, Pediatrics, Rio Children's Hospital, Madurai", fit: "contain", round: true },
  },
  {
    id: "aiims-madurai-workshop",
    category: "news",
    title: "Rio neonatologist helps teach newborn resuscitation at AIIMS Madurai workshop",
    description: "A Rio neonatologist helped teach newborn resuscitation at an AIIMS Madurai workshop.",
    source: "AIIMS Madurai annual report",
    dateLabel: "2023–24 · page 112",
    isoDate: null,
    url: "https://www.aiimsmadurai.edu.in/downloads/AnnualReport/Annual%20Report%20-%20ENGLISH%20-%202023-2024.pdf#page=112",
    cta: "View Annual Report",
    icon: "document",
    image: null,
  },
  {
    id: "genetic-counselling-tamil",
    category: "videos",
    title: "What happens during genetic counselling? A Rio specialist explains in Tamil",
    description: "A Rio specialist explains what happens during genetic counselling, in Tamil.",
    source: "RIO Children Hospitals, YouTube",
    dateLabel: "May 2022",
    isoDate: "2022-05",
    url: "https://www.youtube.com/watch?v=Es-7lnc4P0k",
    cta: "Watch Video",
    icon: "video",
    video: true,
    // Original YouTube thumbnail of the video.
    image: { src: "https://i.ytimg.com/vi/Es-7lnc4P0k/hqdefault.jpg", alt: "Video thumbnail: Genetic Counseling, Rio Hospital Madurai (Tamil)", fit: "cover" },
  },
];
