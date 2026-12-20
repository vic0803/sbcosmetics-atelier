import {
  isValidPhoneNumber,
  parsePhoneNumberFromString,
} from "libphonenumber-js";

const UA_MOBILE_PREFIXES = new Set([
  "39",
  "50",
  "63",
  "66",
  "67",
  "68",
  "73",
  "75",
  "77",
  "91",
  "92",
  "93",
  "94",
  "95",
  "96",
  "97",
  "98",
  "99",
]);

/**
 * Formats any stored E.164 or raw phone into a clean readable international format,
 * e.g. "+380 97 761 74 44" or "+48 512 345 678".
 */
export function formatUaPhoneDisplay(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const parsed = parsePhoneNumberFromString(trimmed, "UA");
  if (parsed) {
    if (parsed.country === "UA") {
      const nat = parsed.nationalNumber;
      if (nat.length === 9) {
        return `+380 ${nat.slice(0, 2)} ${nat.slice(2, 5)} ${nat.slice(5, 7)} ${nat.slice(7, 9)}`;
      }
    }
    return parsed.formatInternational();
  }
  return trimmed;
}

/**
 * Normalizes any phone to E.164 ("+380977617444") for backend & Nova Poshta.
 */
export function normalizeUaPhoneE164(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const parsed = parsePhoneNumberFromString(trimmed, "UA");
  if (parsed) return parsed.number;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 10 && digits.startsWith("0")) {
    return `+380${digits.slice(1)}`;
  }
  if (digits.length === 12 && digits.startsWith("380")) {
    return `+${digits}`;
  }
  return trimmed;
}

/**
 * Validates strictly Ukrainian mobile numbers (+380 + valid 2-digit UA operator code + 7 digits).
 * Rejects non-Ukrainian international numbers (required for Nova Poshta Ukraine recipients).
 */
export function isStrictUaMobilePhone(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  const parsed = parsePhoneNumberFromString(trimmed, "UA");
  if (!parsed || parsed.country !== "UA") return false;
  const nat = parsed.nationalNumber;
  return nat.length === 9 && UA_MOBILE_PREFIXES.has(nat.slice(0, 2));
}

/**
 * Validates Ukrainian mobile numbers strictly (operator code check) and
 * international numbers via libphonenumber-js (for contact/inquiry forms).
 */
export function isValidUaPhone(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  const parsed = parsePhoneNumberFromString(trimmed, "UA");
  if (!parsed) return false;
  if (parsed.country === "UA") {
    const nat = parsed.nationalNumber;
    return nat.length === 9 && UA_MOBILE_PREFIXES.has(nat.slice(0, 2));
  }
  return isValidPhoneNumber(parsed.number);
}

export const isValidInternationalPhone = isValidUaPhone;
