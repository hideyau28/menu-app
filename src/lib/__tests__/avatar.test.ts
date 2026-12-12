import { expect, it } from "vitest";
import { AVATAR_COLORS, getAvatarTextColor } from "../../app/expenses/constants";

it.each([...AVATAR_COLORS, "#000000", "#ffffff", "#757575", "#767676", "#777777"])(
  "keeps initials readable on %s", (background) => {
    const channels = background.slice(1).match(/../g)!.map(hex => {
      const c = parseInt(hex, 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    const luminance = channels.reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
    const color = getAvatarTextColor(background);
    expect(["#000", "#fff"]).toContain(color);
    const ratio = color === "#000" ? (luminance + 0.05) / 0.05 : 1.05 / (luminance + 0.05);
    expect(ratio).toBeGreaterThanOrEqual(4.5);
  },
);
