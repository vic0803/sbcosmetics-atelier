import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cn } from "../src/lib/cn";
import { getButtonClasses } from "../src/components/ui/Button";

test("cn: caller display utilities override primitive inline-flex (Header hidden lg:flex regression)", () => {
  const out = cn("btn-tactile inline-flex items-center", "relative hidden lg:flex").split(" ");
  assert.ok(out.includes("hidden"));
  assert.ok(out.includes("lg:flex"));
  assert.ok(!out.includes("inline-flex"));
});

test("cn: caller size and radius utilities replace primitive defaults", () => {
  const out = cn("h-[44px] w-[44px] rounded-none", "h-auto rounded-full").split(" ");
  assert.ok(out.includes("h-auto") && !out.includes("h-[44px]"));
  assert.ok(out.includes("rounded-full") && !out.includes("rounded-none"));
  assert.ok(out.includes("w-[44px]"));
});

test("cn: semantic sb-* typography roles replace each other, unrelated sb-* classes are kept", () => {
  const out = cn("sb-button-text sb-section-standard", "sb-label").split(" ");
  assert.ok(out.includes("sb-label") && !out.includes("sb-button-text"));
  assert.ok(out.includes("sb-section-standard"));
});

test("Button primitive lets className win over internal classes", () => {
  const cls = getButtonClasses({ variant: "primary", size: "md", className: "hidden lg:flex min-h-[40px]" }).split(" ");
  assert.ok(!cls.includes("inline-flex"));
  assert.ok(!cls.includes("min-h-[48px]"));
  assert.ok(cls.includes("min-h-[40px]"));
});

test("globals.css: btn-tactile radius is token-driven and layered (no unlayered override of rounded-* utilities)", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  assert.doesNotMatch(css, /\.btn-tactile:not\(\.rounded-full\)/);
  assert.match(css, /@layer components\s*\{\s*\.btn-tactile\s*\{\s*border-radius:\s*var\(--sb-radius-button\)/);
  const spacing = readFileSync("src/styles/spacing.css", "utf8");
  for (const role of ["button", "input", "card", "badge", "pill"]) {
    assert.match(spacing, new RegExp(`--sb-radius-${role}:`));
  }
});

test("UI primitives merge caller className via cn() instead of raw .join(' ')", () => {
  for (const file of [
    "src/components/ui/Button.tsx",
    "src/components/ui/IconButton.tsx",
    "src/components/ui/Badge.tsx",
    "src/components/ui/PhoneCountryInput.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.match(src, /from ["']@\/lib\/cn["']/, `${file} must import cn`);
    assert.doesNotMatch(src, /\.filter\(Boolean\)\s*\.join\(["'] ["']\)/, `${file} must not raw-join className`);
  }
});

test("cn: size roles and utility sizes merge per breakpoint without removing colors", () => {
  assert.equal(cn("sb-body text-ink", "text-sm"), "text-ink text-sm");
  assert.equal(cn("text-sm", "sb-body"), "sb-body");
  assert.equal(cn("sb-label lg:sb-body", "lg:text-base"), "sb-label lg:text-base");
  assert.equal(cn("sb-label", "text-(length:--sb-font-body)"), "text-(length:--sb-font-body)");
});
