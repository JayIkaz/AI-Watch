/** The snow and the Santa hat run from 1 December to 6 January each year, by the visitor's own clock. */
export function isFestiveSeason(date = new Date()): boolean {
  const month = date.getMonth(); // 0 is January
  return month === 11 || (month === 0 && date.getDate() <= 6);
}
