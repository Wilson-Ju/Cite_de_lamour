/** Parse a user-entered CAD amount without rounding or accepting scientific notation. */
export function parseDonationAmount(value) {
  if (typeof value !== 'string') return null;
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;
  const cents = Number(match[1] + (match[2] || '').padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

export function bankAmount(cents) {
  if (!Number.isSafeInteger(cents) || cents <= 0) throw new TypeError('Montant invalide');
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

export function donationMessage(firstName, lastName) {
  const clean = value => typeof value === 'string' ? value.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').trim().replace(/\s+/g, ' ').slice(0, 50) : '';
  const name = [clean(firstName), clean(lastName)].filter(Boolean).join(' ');
  return name ? `Don - ${name}` : 'Don';
}
