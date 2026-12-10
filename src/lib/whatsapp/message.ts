export function normalizeWhatsAppNumber(
  value: string | null | undefined,
): string | null {
  const digits = (value ?? "").replace(/\D/g, "");
  const number = digits.startsWith("00") ? digits.slice(2) : digits;

  if (number.length === 10) {
    return `91${number}`;
  }

  if (number.length === 11 && number.startsWith("0")) {
    return `91${number.slice(1)}`;
  }

  return /^\d{8,15}$/.test(number) ? number : null;
}

export function createWhatsAppUrl(
  phoneNumber: string | null | undefined,
  message?: string,
): string | null {
  const phone = normalizeWhatsAppNumber(phoneNumber);
  if (!phone) return null;

  const url = `https://wa.me/${phone}`;
  return message ? `${url}?text=${encodeURIComponent(message)}` : url;
}
