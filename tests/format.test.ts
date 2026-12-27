import { describe, expect, it } from "vitest";
import { bannerText } from "../src/lib/format";

describe("bannerText", () => {
  const rule = "=".repeat(92);

  it("leaves the rules and the blank lines out", () => {
    expect(bannerText(`\r\n\r\n${rule}\r\n12.27.26 20:32:29.092  halo2  symbols xbox 02.09.27.09809\r\n${rule}\r\n\r\n`)).toBe("12.27.26 20:32:29.092  halo2  symbols xbox 02.09.27.09809");
    expect(bannerText(`${"=".repeat(80)}\nmy_app 1.0\n${"=".repeat(80)}\n`)).toBe("my_app 1.0");
  });

  it("keeps every line of text a banner has", () => {
    expect(bannerText(`${rule}\nfirst\nsecond = third\n${rule}`)).toBe("first\nsecond = third");
  });

  it("takes the rule off the end of a one line banner", () => {
    expect(bannerText(`05.03.03 23:53:46.000  guerilla  debug pc 02.05.03.1968 ${"-".repeat(60)}`)).toBe("05.03.03 23:53:46.000  guerilla  debug pc 02.05.03.1968");
  });

  it("is empty for a banner that is only rules", () => {
    expect(bannerText(`${rule}\n${rule}`)).toBe("");
  });
});
