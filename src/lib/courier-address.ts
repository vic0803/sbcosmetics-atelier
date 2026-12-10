const BUILDING_RE = /^[1-9]\d{0,4}([А-Яа-яІіЇїЄєҐґA-Za-z]{1,2})?([/-]\d{1,3}[А-Яа-яІіЇїЄєҐґA-Za-z]?)?$/;
const FLAT_RE = /^[1-9]\d{0,4}([А-Яа-яІіЇїЄєҐґA-Za-z]{1,2})?([/-]\d{1,3})?$/;

export function isValidBuildingNumber(raw: string): boolean {
  return BUILDING_RE.test(raw.trim());
}

export function isValidFlatNumber(raw: string): boolean {
  const v = raw.trim();
  if (!v) return true; // optional
  return FLAT_RE.test(v);
}

export function formatCourierAddress(
  street: string,
  building: string,
  flat?: string
): string {
  const s = street.trim();
  const b = building.trim();
  const f = (flat ?? "").trim();
  const parts: string[] = [];
  if (s) parts.push(s);
  if (b) parts.push(`буд. ${b}`);
  if (f) parts.push(`кв. ${f}`);
  return parts.join(", ");
}

export function splitCourierAddress(raw: string): {
  street: string;
  building: string;
  flat: string;
} {
  const text = raw.trim();
  if (!text) return { street: "", building: "", flat: "" };

  let working = text;
  let flat = "";
  const flatMatch = working.match(/(?:,\s*)?(?:кв\.?|квартира|apt\.?)\s*([0-9а-яіїєґa-z/-]+)/i);
  if (flatMatch) {
    flat = flatMatch[1] ?? "";
    working = working.replace(flatMatch[0], "").trim();
  }

  let building = "";
  const bldMatch = working.match(/(?:,\s*)?(?:буд\.?|д\.?)\s*([0-9]+[а-яіїєґa-z/-]*)/i);
  if (bldMatch) {
    building = bldMatch[1] ?? "";
    working = working.replace(bldMatch[0], "").trim();
  } else {
    const trailingNum = working.match(/,\s*([0-9]+[а-яіїєґa-z/-]*)\s*$/i);
    if (trailingNum) {
      building = trailingNum[1] ?? "";
      working = working.slice(0, trailingNum.index).trim();
    }
  }

  return {
    street: working.replace(/,\s*$/, "").trim(),
    building,
    flat,
  };
}
