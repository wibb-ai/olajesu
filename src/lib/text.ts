/** ["Egusi Soup, 500ml × 3", "Jollof Rice, chicken"] from a list with repeats. */
export function tallyLines(names: string[]) {
  const counts = new Map<string, number>();
  for (const n of names) counts.set(n, (counts.get(n) ?? 0) + 1);
  return [...counts].map(([n, c]) => (c > 1 ? `${n} × ${c}` : n));
}

/** The same on one line. Meal names contain commas, so entries are parted by semicolons. */
export const tally = (names: string[]) => tallyLines(names).join('; ');
