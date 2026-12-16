const euroCents = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const wholeEuros = new Intl.NumberFormat('de-DE', {
  style: 'currency', currency: 'EUR', maximumFractionDigits: 0
});

function amountLabel(cents: number) {
  return (cents % 100 === 0 ? wholeEuros : euroCents).format(cents / 100);
}

export function budgetLabel(min: number, max: number) {
  if (min === max) return amountLabel(max);
  if (min === 0) return 'Bis ' + amountLabel(max);
  return amountLabel(min) + ' – ' + amountLabel(max);
}

export function dateLabel(date: string) {
  return new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(date + 'T00:00:00Z')
  );
}
