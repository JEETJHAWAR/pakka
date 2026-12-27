/**
 * Payday Check: suggest what the user can save this month.
 *
 * In the product, a model learns usual costs from past payments, with the
 * user's consent, and spots what is different this month. The demo lets you
 * pick the kind of month instead. The suggestion itself is plain arithmetic,
 * and the user can always change it.
 */
export const MONTHS = {
  normal: { label: 'A normal month', note: 'Nothing unusual', share: 0 },
  festival: { label: 'Festival travel', note: 'Tickets and gifts', share: -0.75 },
  medical: { label: 'Medical bill', note: 'An unplanned bill', share: -1 },
  bonus: { label: 'Bonus month', note: 'Extra pay this month', share: 1 },
};
const round50 = (x) => Math.round(x / 50) * 50;

/** What is left after usual costs, with a little kept aside. The demo sets it 15% above the usual saving. */
export const leftOver = (usual) => Math.ceil((usual * 1.15) / 50) * 50;

export function suggest(usual, kind) {
  const left = leftOver(usual), change = round50(left * MONTHS[kind].share);
  const free = Math.max(0, left + change);
  return { left, change, free, amount: change > 0 ? free : Math.min(usual, free) };
}
