/**
 * Prices read off the page, in cents so sums compare exactly.
 * Takes the last amount in the text, so in "Regular price $50.00 Sale price
 * $40.00" the sale price wins.
 */
export function parseCents(text: string): number {
  const amounts = [...text.matchAll(/\$([\d,]+)\.(\d{2})/g)];
  if (amounts.length === 0) throw new Error(`No price in "${text.replace(/\s+/g, ' ').trim()}"`);
  const [, dollars, cents] = amounts[amounts.length - 1];
  return Number(dollars.replace(/,/g, '')) * 100 + Number(cents);
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}
