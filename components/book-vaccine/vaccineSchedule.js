export const VACCINE_RULES = [
  ["Birth", "BCG", "birth"],
  ["Birth", "OPV 0", "birth"],
  ["Birth", "Hepatitis - B1", "birth"],
  ["6 Weeks / 45 Days", "DTwP/DTap-1", "days", 45],
  ["6 Weeks / 45 Days", "Hib-1", "days", 45],
  ["6 Weeks / 45 Days", "IPV-1", "days", 45],
  ["6 Weeks / 45 Days", "Hepatitis - B2", "days", 45],
  ["6 Weeks / 45 Days", "PCV-1", "days", 45],
  ["6 Weeks / 45 Days", "Rotavirus-1", "days", 45],
  ["10 Weeks / 75 Days", "DTwP/DTap-2", "days", 75],
  ["10 Weeks / 75 Days", "Hib-2", "days", 75],
  ["10 Weeks / 75 Days", "IPV-2", "days", 75],
  ["10 Weeks / 75 Days", "Hepatitis - B3", "days", 75],
  ["10 Weeks / 75 Days", "PCV-2", "days", 75],
  ["10 Weeks / 75 Days", "Rotavirus-2", "days", 75],
  ["14 Weeks / 105 Days", "DTwP/DTap-3", "days", 105],
  ["14 Weeks / 105 Days", "Hib-3", "days", 105],
  ["14 Weeks / 105 Days", "IPV-3", "days", 105],
  ["14 Weeks / 105 Days", "Hepatitis - B4", "days", 105],
  ["14 Weeks / 105 Days", "PCV-3", "days", 105],
  ["14 Weeks / 105 Days", "Rotavirus-3", "days", 105],
  ["6 Months", "Influenza-1", "months", 6],
  ["7 Months", "Influenza-2", "months", 7],
  ["9 Months", "Typhoid Vaccine (TCV)", "months", 9],
  ["9 Months", "MMR-1", "months", 9],
  ["12 Months", "Japanese Encephalitis-1", "months", 12],
  ["12 Months", "Hepatitis - A1", "months", 12],
  ["13 Months", "Japanese Encephalitis-2", "months", 13],
  ["15 Months", "MMR-2", "months", 15],
  ["15 Months", "PCV Booster", "months", 15],
  ["16 Months", "Varicella-1", "months", 16],
  ["18 Months", "DTwP/DTap-B1", "months", 18],
  ["18 Months", "Hib-B1", "months", 18],
  ["18 Months", "IPV-B1", "months", 18],
  ["19 Months", "Hepatitis - A2", "months", 19],
  ["19 Months", "Varicella-2", "months", 19],
  ["5 Years", "IPV-B2", "years", 5],
  ["5 Years", "DTwP/DTap-B2", "years", 5],
  ["5 Years", "MMR-3", "years", 5],
  ["10 Years", "Tdap", "years", 10],
  ["10 Years", "HPV-1", "years", 10],
  ["10 Years 6 Months", "HPV-2", "months", 126],
  ["10 Months (Optional)", "Meningococcal Conjugate Vaccine-1", "months", 10],
  ["13 Months (Optional)", "Meningococcal Conjugate Vaccine-2", "months", 13],
];

export function parseLocalDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

export function addCalendarMonths(date, months) {
  const targetIndex = date.getMonth() + months;
  const year = date.getFullYear() + Math.floor(targetIndex / 12);
  const month = ((targetIndex % 12) + 12) % 12;
  const lastDay = new Date(year, month + 1, 0).getDate();
  return new Date(year, month, Math.min(date.getDate(), lastDay));
}

export function addCalendarYears(date, years) {
  return addCalendarMonths(date, years * 12);
}

export function addCalendarDays(date, days) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

export function formatDate(date) {
  return `${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;
}

export function isFutureDate(date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date > today;
}

export function buildVaccineSchedule(dateOfBirth) {
  let previousAge = "";

  return VACCINE_RULES.map(([age, vaccine, type, amount], index) => {
    const date = type === "birth"
      ? new Date(dateOfBirth.getFullYear(), dateOfBirth.getMonth(), dateOfBirth.getDate())
      : type === "days"
        ? addCalendarDays(dateOfBirth, amount)
        : type === "months"
          ? addCalendarMonths(dateOfBirth, amount)
          : addCalendarYears(dateOfBirth, amount);

    const displayAge = age === previousAge ? "" : age;
    previousAge = age;

    return { serial: index + 1, age, displayAge, vaccine, date, recommendedDate: formatDate(date) };
  });
}
