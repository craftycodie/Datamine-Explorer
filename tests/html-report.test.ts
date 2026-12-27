import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { isViewable } from "../src/lib/format";
import type { DetailResult } from "../src/lib/types";
import { type Host, LogEngine } from "../src/worker/engine";
import type { RawResult, RowsResult, WorkerResponse } from "../src/worker/protocol";

// Synthetic, written by the HTML writer of the decompiled Halo 2 tools; see the datamine package's tests.
const file = new Uint8Array(readFileSync(new URL("./fixtures/halo2-11122-debug.html", import.meta.url)));
const VERSION = "sapien  symbols pc 11122.07.08.24.1808.main  Aug 24 2007 18:10:29";

async function engineOver(first: Uint8Array, name = "debug.html") {
  let bytes = first;
  let modifiedMs = 1;
  const host: Host = {
    read: async (_path, offset, length) => bytes.subarray(offset, offset + length),
    stat: async () => ({ modifiedMs, size: bytes.length }),
  };
  const sent: WorkerResponse[] = [];
  const engine = new LogEngine(host, (message) => sent.push(message));
  await engine.open(1, name);
  const grow = async (next: Uint8Array) => {
    bytes = next;
    modifiedMs++;
    await engine.refresh(1);
  };
  const rows = async () => ((await engine.call({ from: 0, name: "rows", to: 100 })) as RowsResult).rows;
  const meta = () => sent.filter((message) => message.type === "meta").at(-1)?.meta;
  return { engine, grow, meta, rows, sent };
}

describe("html reports", () => {
  it("can be picked from the tree", () => {
    expect(isViewable("debug.html")).toBe(true);
    expect(isViewable("networking_debug.HTM")).toBe(true);
  });

  it("lists each run and its entries", async () => {
    const { meta, rows, sent } = await engineOver(file);
    expect(sent.filter((message) => message.type === "error")).toEqual([]);
    const all = await rows();
    // two runs of a banner and six entries
    expect(all).toHaveLength(14);
    expect(all.filter((row) => row.kind === "session").map((row) => row.session?.version)).toEqual([VERSION, VERSION]);
    expect(all.slice(1, 7).map((row) => row.message)).toEqual([
      "synthetic sample: tag_load failed for 'objects\\example\\example'",
      'synthetic sample: 3 < 4 & "quoted" text is written as it is',
      "synthetic sample: non-ASCII text café ∞ 日本",
      "synthetic sample: first line\nsecond line of the same entry",
      "synthetic sample: a line of the networking category",
      "d:\\example\\path.txt could not be opened",
    ]);
    expect(all[1].timeText).toBe("12.27.26 20:00:04.666");
    expect(meta()).toMatchObject({ format: { key: "format_html_log" }, notes: [] });
  });

  it("is told from its contents, not its name", async () => {
    const { meta, rows } = await engineOver(file, "debug.txt");
    expect(await rows()).toHaveLength(14);
    expect(meta()?.format).toEqual({ key: "format_html_log" });
  });

  it("gives the detail and the text of an entry without the html", async () => {
    const { engine } = await engineOver(file);
    const detail = (await engine.call({ entry: 3, name: "detail" })) as DetailResult;
    expect(detail.entry.text).toBe("synthetic sample: non-ASCII text café ∞ 日本");
    const raw = (await engine.call({ limit: 1e9, mode: "raw", name: "selectionRaw", ranges: [[2, 2], [4, 4]] })) as RawResult;
    expect(raw.text).not.toMatch(/<br>|&#x/i);
    expect(raw.text).toContain('3 < 4 & "quoted" text is written as it is');
    expect(raw.text).toContain("first line\nsecond line of the same entry");
  });

  it("searches the text", async () => {
    const { engine, sent } = await engineOver(file);
    engine.searchSet({ caseSensitive: false, regex: false, text: "COULD NOT BE OPENED" });
    const status = () => sent.filter((message) => message.type === "search").at(-1)?.status;
    await vi.waitFor(() => expect(status()?.state).toBe("done"));
    expect(status()?.matches).toBe(2);
  });

  it("reads the file again when another run is appended", async () => {
    const { grow, rows } = await engineOver(file);
    const twice = new Uint8Array(file.length * 2);
    twice.set(file);
    twice.set(file, file.length);
    await grow(twice);
    // the file is opened again, which the refresh does not wait for
    await vi.waitFor(async () => expect(await rows()).toHaveLength(28));
    expect((await rows()).filter((row) => row.kind === "session")).toHaveLength(4);
  });
});
