// Checkout form validation and payment options (pure).

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Bangladeshi mobile numbers: 01[3-9]XXXXXXXX, optionally with +88 / 88.
const BD_PHONE = /^(?:\+?88)?01[3-9]\d{8}$/;

export const REQUIRED_FIELDS = ['fullName', 'phone', 'address', 'area', 'city'];

export const DISTRICTS = [
  'Dhaka', 'Gazipur', 'Narayanganj', 'Chattogram', "Cox's Bazar", 'Cumilla', 'Sylhet', 'Rajshahi', 'Bogura',
  'Khulna', 'Jashore', 'Barishal', 'Rangpur', 'Mymensingh', 'Tangail', 'Noakhali', 'Feni', 'Pabna', 'Dinajpur', 'Kushtia',
];

/** Payment methods offered at checkout. All are simulated in this demo. */
export const PAYMENT_METHODS = {
  bkash: { label: 'bKash', tag: 'bKash', hint: 'Pay from your bKash account', online: true },
  nagad: { label: 'Nagad', tag: 'Nagad', hint: 'Pay from your Nagad account', online: true },
  banglaqr: { label: 'Bangla QR', tag: 'QR', hint: 'Scan with any bank or wallet app that supports Bangla QR', online: true },
  card: { label: 'Credit / debit card', tag: 'Card', hint: 'Visa, Mastercard, American Express', online: true },
  cod: { label: 'Cash on delivery', tag: 'COD', hint: 'Pay the rider in cash when your order arrives', online: false },
};

export function normalisePhone(raw) {
  return String(raw || '').replace(/[\s-]/g, '');
}

export function isDhaka(city) {
  return /\bdhaka\b/i.test(String(city || ''));
}

export function validateCheckout(data) {
  const errors = {};
  for (const f of REQUIRED_FIELDS) {
    if (!String(data[f] || '').trim()) errors[f] = 'This field is required';
  }
  if (data.phone && !BD_PHONE.test(normalisePhone(data.phone))) {
    errors.phone = 'Enter a Bangladeshi mobile number, e.g. 01712-345678';
  }
  if (data.email && !EMAIL.test(String(data.email).trim())) errors.email = 'Enter a valid email address';
  if (data.postalCode && !/^\d{4}$/.test(String(data.postalCode).trim())) errors.postalCode = 'Postal codes have 4 digits';
  if (data.city && !errors.city && (data.shipping === 'dhaka' || data.shipping === 'express') && !isDhaka(data.city)) {
    errors.city = 'Inside-Dhaka delivery needs a Dhaka address. Choose "Outside Dhaka" instead.';
  }
  if (data.payment && !PAYMENT_METHODS[data.payment]) errors.payment = 'Choose a payment method';
  if (!data.terms) errors.terms = 'Please accept the demo terms to continue';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function orderNumber(date = new Date(), rand = Math.random) {
  const d = date.toISOString().slice(2, 10).replace(/-/g, '');
  const r = Math.floor(rand() * 36 ** 4).toString(36).toUpperCase().padStart(4, '0');
  return `KW-${d}-${r}`;
}

/** Text encoded in the demo QR. Deliberately not a valid Bangla QR payload. */
export function demoQrPayload(total, orderRef = 'pending') {
  return `KRAZE WEAR DEMO - NOT A REAL PAYMENT CODE - ORDER ${orderRef} - TOTAL BDT ${Math.round(total)}`;
}
