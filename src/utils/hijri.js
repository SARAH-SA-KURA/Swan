import { HIJRI_MONTHS, HIJRI_MONTHS_AR } from './constants';

export function toHijri(date) {
  const JD = Math.floor((date.getTime() / 86400000) + 2440587.5);
  let l = JD - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j = Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719)
           + Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l = l - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50)
        - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
  const month = Math.floor((24 * l) / 709);
  const day   = l - Math.floor((709 * month) / 24);
  const year  = 30 * n + j - 30;
  return { year, month, day };
}

export function getHijriString(date, arabic = false) {
  const h = toHijri(date);
  if (arabic) return `${h.day} ${HIJRI_MONTHS_AR[h.month - 1]} ${h.year}`;
  return `${h.day} ${HIJRI_MONTHS[h.month - 1]} ${h.year} AH`;
}
