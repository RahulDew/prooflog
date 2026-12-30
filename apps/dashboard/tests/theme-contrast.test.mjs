// Run with node --experimental-strip-types --test tests/theme-contrast.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { CLERK_THEME_COLORS } from "../src/constants/theme.constants.ts";

function luminance(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((byte) => {
      const c = parseInt(byte, 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

for (const [mode, palette] of Object.entries(CLERK_THEME_COLORS)) {
  test(`Clerk ${mode} theme keeps menu and form controls legible`, () => {
    function check(text, surface, minimum = 4.5) {
      const a = luminance(palette[text]);
      const b = luminance(palette[surface]);
      const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      assert.ok(ratio >= minimum, `${text} on ${surface}: ${ratio.toFixed(2)}`);
    }
    for (const surface of ["background", "muted"]) {
      check("neutral", surface);
      check("foreground", surface);
      check("mutedForeground", surface);
      check("ring", surface, 3);
    }
    check("primaryForeground", "primary");
    check("inputForeground", "input");
  });
}
