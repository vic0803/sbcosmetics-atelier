import { isValidPhoneNumber } from "libphonenumber-js";
import { z } from "zod";
import { isValidBuildingNumber, isValidFlatNumber } from "@/lib/courier-address";
import type { Lang } from "@/lib/format";
import {
  isStrictUaMobilePhone,
  isValidInternationalPhone,
  normalizeUaPhoneE164,
} from "@/lib/phone";

/**
 * Shared client + server validation schemas and localized error codes.
 *
 * Components store stable ValidationErrorCode keys (never frozen UA/EN strings)
 * so switching UA <-> EN live-translates every visible error message immediately.
 */

export type ValidationErrorCode =
  | "firstName.required"
  | "firstName.ukInvalid"
  | "lastName.required"
  | "lastName.ukInvalid"
  | "name.required"
  | "name.tooShort"
  | "email.required"
  | "email.invalid"
  | "phone.required"
  | "phone.uaInvalid"
  | "phone.invalid"
  | "city.required"
  | "branch.required"
  | "locker.required"
  | "street.required"
  | "building.required"
  | "building.invalid"
  | "flat.invalid"
  | "message.required"
  | "message.tooShort"
  | "consent.required";

const VALIDATION_MESSAGES: Record<ValidationErrorCode, { uk: string; en: string }> = {
  "firstName.required": {
    uk: "Вкажіть ім'я отримувача",
    en: "Enter recipient first name",
  },
  "firstName.ukInvalid": {
    uk: "Вкажіть ім'я українською (щонайменше 2 літери, як у паспорті або Дії для Нової Пошти)",
    en: "Enter first name in Ukrainian Cyrillic (at least 2 letters, required by Nova Poshta)",
  },
  "lastName.required": {
    uk: "Вкажіть прізвище отримувача",
    en: "Enter recipient last name",
  },
  "lastName.ukInvalid": {
    uk: "Вкажіть прізвище українською (щонайменше 2 літери, як у паспорті або Дії для Нової Пошти)",
    en: "Enter last name in Ukrainian Cyrillic (at least 2 letters, required by Nova Poshta)",
  },
  "name.required": {
    uk: "Вкажіть ваше ім'я",
    en: "Enter your name",
  },
  "name.tooShort": {
    uk: "Ім'я має містити щонайменше 2 літери",
    en: "Name must contain at least 2 letters",
  },
  "email.required": {
    uk: "Вкажіть email для чеку та сповіщень",
    en: "Enter your email for receipts & updates",
  },
  "email.invalid": {
    uk: "Вкажіть коректну email-адресу",
    en: "Enter a valid email address",
  },
  "phone.required": {
    uk: "Вкажіть номер телефону отримувача",
    en: "Enter recipient phone number",
  },
  "phone.uaInvalid": {
    uk: "Вкажіть коректний український мобільний номер (напр. +380 63 123 45 67)",
    en: "Enter a valid Ukrainian mobile number (e.g. +380 63 123 45 67)",
  },
  "phone.invalid": {
    uk: "Вкажіть коректний номер телефону",
    en: "Enter a valid phone number",
  },
  "city.required": {
    uk: "Оберіть місто зі списку Нової Пошти",
    en: "Select a city from the Nova Poshta list",
  },
  "branch.required": {
    uk: "Оберіть відділення Нової Пошти",
    en: "Select a Nova Poshta branch",
  },
  "locker.required": {
    uk: "Оберіть поштомат Нової Пошти",
    en: "Select a Nova Poshta parcel locker",
  },
  "street.required": {
    uk: "Оберіть вулицю зі списку Нової Пошти",
    en: "Select a street from the Nova Poshta list",
  },
  "building.required": {
    uk: "Вкажіть номер будинку",
    en: "Enter building number",
  },
  "building.invalid": {
    uk: "Некоректний номер будинку (напр. 12, 12А, 12/2)",
    en: "Invalid building number (e.g. 12, 12A, 12/2)",
  },
  "flat.invalid": {
    uk: "Некоректний номер квартири / офісу",
    en: "Invalid apartment / office number",
  },
  "message.required": {
    uk: "Напишіть ваше запитання або побажання",
    en: "Please enter your message",
  },
  "message.tooShort": {
    uk: "Повідомлення має містити щонайменше 8 символів",
    en: "Message must be at least 8 characters",
  },
  "consent.required": {
    uk: "Підтвердьте згоду на отримання сповіщення",
    en: "Please confirm notification consent",
  },
};

export function resolveValidationMessage(
  code: ValidationErrorCode | string | undefined,
  lang: Lang
): string | undefined {
  if (!code) return undefined;
  const entry = VALIDATION_MESSAGES[code as ValidationErrorCode];
  return entry ? entry[lang] : code;
}

const UK_LETTER_RE = /[А-ЩЬЮЯҐЄІЇа-щьюяґєії]/g;
const UK_NAME_SHAPE_RE =
  /^[А-ЩЬЮЯҐЄІЇа-щьюяґєії](?:[А-ЩЬЮЯҐЄІЇа-щьюяґєії'’ʼ\-\s]*[А-ЩЬЮЯҐЄІЇа-щьюяґєії])$/;
const CONSECUTIVE_SEPARATORS_RE = /['’ʼ\-\s]{2,}/;
const ANY_LETTER_RE = /\p{L}/gu;

/**
 * Validates a Ukrainian Cyrillic personal name for Nova Poshta recipient fields.
 * Supports all 3 apostrophe variants (', ’ U+2019, ʼ U+02BC), rejects
 * hyphen/apostrophe-only strings and consecutive separators (e.g. "---", "О---ля").
 */
export function isValidUkPersonName(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length < 2 || trimmed.length > 60) return false;
  if (!UK_NAME_SHAPE_RE.test(trimmed)) return false;
  if (CONSECUTIVE_SEPARATORS_RE.test(trimmed)) return false;
  const letters = trimmed.match(UK_LETTER_RE);
  return (letters?.length ?? 0) >= 2;
}

/** Validates general display name (UA or EN) requiring at least 2 real letters. */
export function isValidGeneralName(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed.length < 2 || trimmed.length > 80) return false;
  const letters = trimmed.match(ANY_LETTER_RE);
  return (letters?.length ?? 0) >= 2;
}

export const ukFirstNameSchema = z
  .string()
  .trim()
  .min(1, "firstName.required")
  .refine(isValidUkPersonName, "firstName.ukInvalid");

export const ukLastNameSchema = z
  .string()
  .trim()
  .min(1, "lastName.required")
  .refine(isValidUkPersonName, "lastName.ukInvalid");

export const emailFieldSchema = z
  .string()
  .trim()
  .min(1, "email.required")
  .max(160, "email.invalid")
  .email("email.invalid");

export const uaPhoneFieldSchema = z
  .string()
  .trim()
  .min(1, "phone.required")
  .refine(
    (val) => isStrictUaMobilePhone(normalizeUaPhoneE164(val)),
    "phone.uaInvalid"
  );

export const optionalInternationalPhoneSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      return isValidInternationalPhone(val) || isValidPhoneNumber(val, "UA");
    },
    "phone.invalid"
  );

export const checkoutFormSchema = z
  .object({
    firstName: ukFirstNameSchema,
    lastName: ukLastNameSchema,
    email: emailFieldSchema,
    phone: uaPhoneFieldSchema,
    deliveryType: z.enum(["branch", "locker", "courier"]),
    city: z.string().trim(),
    cityRef: z.string().nullable().optional(),
    branch: z.string().trim(),
    branchRef: z.string().nullable().optional(),
    streetName: z.string().trim(),
    streetRef: z.string().nullable().optional(),
    buildingNumber: z.string().trim(),
    flat: z.string().trim(),
  })
  .superRefine((data, ctx) => {
    if (!data.city || !data.cityRef) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["city"],
        message: "city.required",
      });
    }

    if (data.deliveryType === "courier") {
      if (!data.streetName || !data.streetRef) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["street"],
          message: "street.required",
        });
      }
      if (!data.buildingNumber) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["building"],
          message: "building.required",
        });
      } else if (!isValidBuildingNumber(data.buildingNumber)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["building"],
          message: "building.invalid",
        });
      }
      if (data.flat && !isValidFlatNumber(data.flat)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["flat"],
          message: "flat.invalid",
        });
      }
    } else if (!data.branch || !data.branchRef) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["branch"],
        message:
          data.deliveryType === "locker" ? "locker.required" : "branch.required",
      });
    }
  });

export const contactFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "name.required")
    .refine(isValidGeneralName, "name.tooShort"),
  email: emailFieldSchema,
  phone: optionalInternationalPhoneSchema,
  message: z
    .string()
    .trim()
    .min(1, "message.required")
    .min(8, "message.tooShort"),
});

export const newsletterFormSchema = z.object({
  email: emailFieldSchema,
  name: z
    .string()
    .trim()
    .refine((val) => !val || isValidGeneralName(val), "name.tooShort"),
  consent: z.boolean().refine((v) => v === true, "consent.required"),
});

export function extractFieldErrors<K extends string>(
  error: z.ZodError
): Partial<Record<K, ValidationErrorCode>> {
  const out: Partial<Record<K, ValidationErrorCode>> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as K | undefined;
    if (key && !out[key]) {
      out[key] = issue.message as ValidationErrorCode;
    }
  }
  return out;
}
