import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { filtersDefault } from "../src/lib/filter";
import type { DetailResult } from "../src/lib/types";
import { type Host, LogEngine } from "../src/worker/engine";
import type { RawResult, RowsResult, WorkerResponse } from "../src/worker/protocol";

// Synthetic, written by the decompiled game's own code; see the datamine package's tests.
const file = new Uint8Array(readFileSync(new URL("./fixtures/halo2-11122.dmd", import.meta.url)));

async function engineOver(first: Uint8Array, name = "session_0.dmd") {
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

describe("halo 2 data mine files", () => {
  it("lists the header and every record", async () => {
    const { meta, rows, sent } = await engineOver(file);
    expect(sent.filter((message) => message.type === "error")).toEqual([]);
    const all = await rows();
    expect(all).toHaveLength(45);
    expect(all[0].kind).toBe("session");
    expect(all[1]).toMatchObject({ category: "lifecycle:", level: 2, message: "STARTUP", ordinal: 1 });
    // one of the game's own events: its name opens the text and is no category
    expect(all[10]).toMatchObject({ category: "", ordinal: 10 });
    expect(all[10].message.startsWith("qos_service_new: ")).toBe(true);
    expect(all[44].message).toBe("SHUTDOWN");
    expect(meta()).toMatchObject({ format: { key: "format_datamine_binary" }, notes: [], sessionId: "Sun_12272026_120000synthetic_system" });
    expect(meta()?.header).toContainEqual(["field_build", "11122.07.08.24.1808.main__debug (11122)"]);
    expect(meta()?.header).toContainEqual(["field_layout", "halo2"]);
  });

  it("gives the details and the text of an entry", async () => {
    const { engine } = await engineOver(file);
    const detail = (await engine.call({ entry: 11, name: "detail" })) as DetailResult;
    expect(detail.entry.parameters?.[0]).toEqual({ name: "map", type: "string", value: "scenarios\\multi\\lockout\\lockout" });
    const raw = (await engine.call({ limit: 1e9, mode: "raw", name: "selectionRaw", ranges: [[1, 1], [11, 11]] })) as RawResult;
    expect(raw.text).toBe("lifecycle: STARTUP\nmap_loaded: map=scenarios\\multi\\lockout\\lockout");
  });

  it("filters by level", async () => {
    const { engine, rows } = await engineOver(file);
    const filters = filtersDefault();
    filters.levels = filters.levels.map((_, level) => level === 4);
    engine.filtersSet(filters, false);
    expect((await rows()).filter((row) => row.kind !== "session").map((row) => row.message)).toEqual(["synthetic level 4"]);
  });

  it("notes a cut record and carries on when the rest arrives", async () => {
    const { grow, meta, rows } = await engineOver(file.subarray(0, -10));
    expect(await rows()).toHaveLength(44);
    expect(meta()?.notes).toMatchObject([{ text: { key: "note_record_partial" } }]);
    await grow(file);
    expect(await rows()).toHaveLength(45);
    expect(meta()?.notes).toEqual([]);
  });
});

// The game writes its network events to networking_debug.txt alone, and every other line to debug.txt.
describe("halo 2 text logs", () => {
  it("shows the runs and plain lines of debug.txt", async () => {
    const log = new Uint8Array(readFileSync(new URL("./fixtures/halo2-11122-debug.txt", import.meta.url)));
    const { meta, rows } = await engineOver(log, "debug.txt");
    const all = await rows();
    // two runs of a banner and four entries
    expect(all).toHaveLength(10);
    expect(meta()).toMatchObject({ format: { key: "format_halo2_style_log" } });
    expect(all[5]).toMatchObject({ kind: "session", session: { number: 2, version: "sapien  profile pc 11122.07.08.24.1808.main  Aug 24 2007 18:10:29" } });
    expect(all[1]).toMatchObject({ category: "", level: 0, message: "synthetic sample: no level on this line" });
    expect(all[3].message).toBe("synthetic sample: first line\nsecond line of the same entry");
    expect(all[9].message).toBe("d:\\example\\path.txt could not be opened");
  });

  it("shows the network events of networking_debug.txt", async () => {
    const log = new Uint8Array(readFileSync(new URL("./fixtures/halo2-11122-networking_debug.txt", import.meta.url)));
    const { meta, rows } = await engineOver(log, "networking_debug.txt");
    const all = await rows();
    // one run: a banner and eight events
    expect(all).toHaveLength(9);
    expect(meta()).toMatchObject({ format: { key: "format_halo2_style_log" } });
    expect(all[1]).toMatchObject({ category: "lifecycle:", level: 2, message: "STARTUP" });
    expect(all[5]).toMatchObject({ category: "online:session:", frameIndex: 8, gameTime: 0, level: 3, message: "synthetic warning" });
    expect(all[8].message).toBe("SHUTDOWN");
  });
});
