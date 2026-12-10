// Redirects from the old website's URLs to the current pages.
// Keep these for at least 12 months after they go live.

const permanent = (source, destination) => ({ source, destination, permanent: true });

// Stand-in targets until the dedicated page exists. Temporary, so search engines
// don't settle on them. Once the real page is live, point there and make permanent.
const temporary = (source, destination) => ({ source, destination, permanent: false });

// Old "<page>.html" URLs whose current page has the same path.
const SAME_PATH_PAGES = [
  "/about",
  "/contact",
  "/doctors",
  "/facilities",
  "/treatments",
];

export const redirects = [
  permanent("/index.html", "/"),
  ...SAME_PATH_PAGES.map((path) => permanent(`${path}.html`, path)),
  permanent("/services.html", "/treatments"),
  permanent("/safe-compassionate-women-healthcare-in-madurai.html", "/womens-hospital-madurai"),

  // Later: /thanjavur
  temporary("/child-care-hospital-thanjavur.html", "/services/general-paediatrics"),

  // Duplicate of the service page.
  permanent("/human-milk-bank", "/services/human-milk-bank"),
];
