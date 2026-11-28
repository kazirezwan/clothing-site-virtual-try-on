// Checkout form validation (pure).

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^[+()\d\s-]{7,20}$/;

export const REQUIRED_FIELDS = ['fullName', 'email', 'address', 'city', 'postalCode', 'country'];

export function validateCheckout(data) {
  const errors = {};
  for (const f of REQUIRED_FIELDS) {
    if (!String(data[f] || '').trim()) errors[f] = 'This field is required';
  }
  if (data.email && !EMAIL.test(String(data.email).trim())) errors.email = 'Enter a valid email address';
  if (data.phone && !PHONE.test(String(data.phone).trim())) errors.phone = 'Enter a valid phone number';
  if (data.postalCode && !/^[A-Za-z0-9 -]{3,10}$/.test(String(data.postalCode).trim())) {
    errors.postalCode = 'Enter a valid postal code';
  }
  if (!data.terms) errors.terms = 'Please accept the demo terms to continue';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function orderNumber(date = new Date(), rand = Math.random) {
  const d = date.toISOString().slice(2, 10).replace(/-/g, '');
  const r = Math.floor(rand() * 36 ** 4).toString(36).toUpperCase().padStart(4, '0');
  return `TF-${d}-${r}`;
}
