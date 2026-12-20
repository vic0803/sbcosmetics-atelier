import assert from "node:assert/strict";
import test from "node:test";
import {
  checkoutFormSchema,
  contactFormSchema,
  extractFieldErrors,
  isValidUkPersonName,
  newsletterFormSchema,
  optionalInternationalPhoneSchema,
  resolveValidationMessage,
  uaPhoneFieldSchema,
} from "../src/lib/validation";

test("Ukrainian person name handles all apostrophe variants and rejects consecutive separators", () => {
  for (const invalid of [
    "---",
    "'''",
    " - ' - ",
    "О---ля",
    "Анна  Марія",
    "Мар''яна",
    "А",
    "Olena",
    "Олена123",
    "-Олена",
    "Олена-",
  ]) {
    assert.equal(isValidUkPersonName(invalid), false, `Expected "${invalid}" to be rejected`);
  }
  for (const valid of ["Олена", "Анна-Марія", "Мар'яна", "Мар’яна", "Марʼяна", "Зоя", "Іван Євген"]) {
    assert.equal(isValidUkPersonName(valid), true, `Expected "${valid}" to be accepted`);
  }
});

test("UA mobile phone schema rejects non-UA numbers while international schema accepts them", () => {
  assert.equal(uaPhoneFieldSchema.safeParse("+380 63 179 06 42").success, true);
  assert.equal(uaPhoneFieldSchema.safeParse("0631790642").success, true);
  assert.equal(uaPhoneFieldSchema.safeParse("+48 512 345 678").success, false);
  assert.equal(uaPhoneFieldSchema.safeParse("+1 415 555 2671").success, false);

  assert.equal(optionalInternationalPhoneSchema.safeParse("+48 512 345 678").success, true);
  assert.equal(optionalInternationalPhoneSchema.safeParse("+1 415 555 2671").success, true);
  assert.equal(optionalInternationalPhoneSchema.safeParse("").success, true);
  assert.equal(optionalInternationalPhoneSchema.safeParse("123").success, false);
});

test("Validation error codes live-translate cleanly between UA and EN", () => {
  const uk = resolveValidationMessage("firstName.ukInvalid", "uk");
  const en = resolveValidationMessage("firstName.ukInvalid", "en");
  assert.ok(uk && /[А-Яа-яІіЇїЄє]/.test(uk));
  assert.ok(en && /^[A-Za-z]/.test(en));
  assert.notEqual(uk, en);
});

test("checkoutFormSchema validates branch vs courier delivery and phone consistently", () => {
  const bad = checkoutFormSchema.safeParse({
    firstName: "---",
    lastName: "'''",
    email: "not-an-email",
    phone: "+380123",
    deliveryType: "branch",
    city: "",
    cityRef: null,
    branch: "",
    branchRef: null,
    streetName: "",
    streetRef: null,
    buildingNumber: "",
    flat: "",
  });
  assert.equal(bad.success, false);
  if (!bad.success) {
    const errs = extractFieldErrors(bad.error);
    assert.equal(errs.firstName, "firstName.ukInvalid");
    assert.equal(errs.lastName, "lastName.ukInvalid");
    assert.equal(errs.email, "email.invalid");
    assert.equal(errs.phone, "phone.uaInvalid");
    assert.equal(errs.city, "city.required");
    assert.equal(errs.branch, "branch.required");
  }

  const goodBranch = checkoutFormSchema.safeParse({
    firstName: "Олена",
    lastName: "Коваленко",
    email: "olena@example.com",
    phone: "+380631790642",
    deliveryType: "branch",
    city: "Львів",
    cityRef: "city-ref-1",
    branch: "Відділення №1",
    branchRef: "wh-ref-1",
    streetName: "",
    streetRef: null,
    buildingNumber: "",
    flat: "",
  });
  assert.equal(goodBranch.success, true);

  const badCourier = checkoutFormSchema.safeParse({
    firstName: "Олена",
    lastName: "Коваленко",
    email: "olena@example.com",
    phone: "+380631790642",
    deliveryType: "courier",
    city: "Львів",
    cityRef: "city-ref-1",
    branch: "",
    branchRef: null,
    streetName: "",
    streetRef: null,
    buildingNumber: "abc",
    flat: "xyz",
  });
  assert.equal(badCourier.success, false);
  if (!badCourier.success) {
    const errs = extractFieldErrors(badCourier.error);
    assert.equal(errs.street, "street.required");
    assert.equal(errs.building, "building.invalid");
    assert.equal(errs.flat, "flat.invalid");
  }
});

test("contactFormSchema and newsletterFormSchema enforce consistent rules", () => {
  const badContact = contactFormSchema.safeParse({
    name: "---",
    email: "bad",
    phone: "123",
    message: "hi",
  });
  assert.equal(badContact.success, false);

  const goodContact = contactFormSchema.safeParse({
    name: "Софія",
    email: "sophie@example.com",
    phone: "+380631790642",
    message: "Підкажіть, будь ласка, щодо доставки",
  });
  assert.equal(goodContact.success, true);

  const badNewsletter = newsletterFormSchema.safeParse({
    email: "ok@example.com",
    name: "",
    consent: false,
  });
  assert.equal(badNewsletter.success, false);
  if (!badNewsletter.success) {
    assert.equal(extractFieldErrors(badNewsletter.error).consent, "consent.required");
  }
});
