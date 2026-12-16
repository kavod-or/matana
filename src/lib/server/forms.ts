export function field(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === 'string' ? value.trim() : '';
}

function cents(value: string) {
  if (!/^\d{1,12}([,.]\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split(/[,.]/);
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}

export function readBudget(form: FormData) {
  const budgetMin = field(form, 'budgetMin');
  const budgetMax = field(form, 'budgetMax');
  const values = { budgetMin, budgetMax };
  const min = cents(budgetMin);
  const max = cents(budgetMax);

  if (min === null || max === null || max <= 0 || min > max) {
    return { values, message: 'Gib eine gültige Unter- und Obergrenze in Euro ein.' } as const;
  }
  return { values, min, max } as const;
}

export function validDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000-')) return false;
  const parsed = new Date(date + 'T00:00:00Z');
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}
