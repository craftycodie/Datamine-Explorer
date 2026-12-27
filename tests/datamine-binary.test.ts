// The engine over binary datamine files of each record family, written with the package: bigger
// than one read of the indexer, so records straddle the reads.
import {
  e_datamine_parameter_type,
  encode_datamine_file,
  type s_datamine_file_record,
  type s_datamine_record,
  type t_data_mine_header_layout,
} from "@blamnetwork/datamine/events";
import { describe, expect, it } from "vitest";
import { filtersDefault } from "../src/lib/filter";
import type { DetailResult } from "../src/lib/types";
import { type Host, LogEngine } from "../src/worker/engine";
import type { RowsResult, WorkerResponse } from "../src/worker/protocol";
import { CHUNK_BYTES } from "../src/worker/source";

const DATE = 134_113_968_000_000_000n;
const LEVELS = 6;
const FIRST_DEFINITION = 50;
const NAME = "ai:test: event %d of %s";

// How many events make a file longer than one read, by layout.
const COUNTS: [t_data_mine_header_layout, number][] = [
  ["halo2", 15_000],
  ["1.1", 6200],
  ["3.1", 18_000],
];

function recordOf(index: number): s_datamine_record {
  return {
    categories: ["ai", "test"],
    event_date: DATE + BigInt(index) * 10_000_000n,
    event_index: index + 1,
    event_name: NAME,
    game_info: { game_instance: 0n, map: "" },
    parameter_signature: "%d, %s",
    parameters: [
      { name: "", type: e_datamine_parameter_type.long, value: index },
      { name: "", type: e_datamine_parameter_type.string, value: "run" },
      // only there to give the small records of 3.1 some size
      { name: "pad", type: e_datamine_parameter_type.string, value: "x".repeat(480) },
    ],
    priority: index % LEVELS,
  };
}

function fileOf(layout: t_data_mine_header_layout, count: number): Uint8Array {
  const records: s_datamine_file_record[] = [];
  if (layout === "3.1") {
    // one definition per level: an occurrence has the priority of its definition
    for (let level = 0; level < LEVELS; level++) {
      const { categories, event_name, parameter_signature, parameters } = recordOf(level);
      records.push({
        definition: {
          categories,
          definition_id: FIRST_DEFINITION + level,
          event_name,
          parameter_signature,
          parameters: parameters.map(({ name, type }) => ({ name, type })),
          priority: level,
        },
        kind: "definition",
      });
    }
  }
  for (let index = 0; index < count; index++) {
    const record = recordOf(index);
    records.push(
      layout === "3.1"
        ? { definition_id: FIRST_DEFINITION + record.priority, kind: "occurrence", record }
        : { kind: "event", record }
    );
  }
  return encode_datamine_file({
    encoding: "utf8",
    header: {
      build_number: 9809,
      build_string: "02.09.27.09809__debug",
      byte_order: layout === "halo2" ? "little" : "big",
      layout,
      session_start_date: 0n,
      sessionid: "session_a",
      systemid: "system_c",
      title: "title_d",
    },
    records,
  });
}

async function engineOver(first: Uint8Array) {
  let bytes = first;
  let modifiedMs = 1;
  const host: Host = {
    read: async (_path, offset, length) => bytes.subarray(offset, offset + length),
    stat: async () => ({ modifiedMs, size: bytes.length }),
  };
  const sent: WorkerResponse[] = [];
  const engine = new LogEngine(host, (message) => sent.push(message));
  await engine.open(1, "session.bin");
  const grow = async (next: Uint8Array) => {
    bytes = next;
    modifiedMs++;
    await engine.refresh(1);
  };
  const rows = async (from: number, to: number) => ((await engine.call({ from, name: "rows", to })) as RowsResult).rows;
  const count = () => sent.filter((message) => message.type === "view").at(-1)?.count;
  const meta = () => sent.filter((message) => message.type === "meta").at(-1)?.meta;
  return { count, engine, grow, meta, rows, sent };
}

describe.each(COUNTS)("a layout %s datamine file", (layout, events) => {
  const file = fileOf(layout, events);

  it("is longer than one read", () => {
    expect(file.length).toBeGreaterThan(CHUNK_BYTES);
  });

  it("lists the header and every record, in order", async () => {
    const { count, meta, rows, sent } = await engineOver(file);
    expect(sent.filter((message) => message.type === "error")).toEqual([]);
    expect(count()).toBe(events + 1);
    const head = await rows(0, 3);
    expect(head[0]).toMatchObject({ kind: "session", session: { sessionId: "session_a" } });
    expect(head[1]).toMatchObject({ category: "ai:test:", level: 0, message: "event 0 of run", ordinal: 1 });
    expect(head[2]).toMatchObject({ level: 1, message: "event 1 of run" });
    const tail = await rows(events - 1, events + 1);
    expect(tail.map((row) => row.message)).toEqual([`event ${events - 2} of run`, `event ${events - 1} of run`]);
    expect(tail[1].level).toBe((events - 1) % LEVELS);
    expect(meta()).toMatchObject({ format: { key: "format_datamine_binary" }, notes: [], sessionId: "session_a" });
    expect(meta()?.header).toContainEqual(["field_layout", layout]);
  });

  it("reads an entry from the middle of the file on its own", async () => {
    const { engine } = await engineOver(file);
    const middle = Math.floor(events / 2);
    const detail = (await engine.call({ entry: middle + 1, name: "detail" })) as DetailResult;
    expect(detail.entry).toMatchObject({ message: `event ${middle} of run`, level: middle % LEVELS });
    expect(detail.entry.time).toBeGreaterThan(0);
    expect(detail.around.length).toBeGreaterThan(6);
  });

  it("filters by level", async () => {
    const { count, engine, rows } = await engineOver(file);
    const filters = filtersDefault();
    filters.levels = filters.levels.map((_, level) => level === 4);
    engine.filtersSet(filters, false);
    const errors = Math.floor((events - 5 + LEVELS) / LEVELS);
    // the divider of the session stays with its rows
    expect(count()).toBe(errors + 1);
    expect((await rows(0, 3)).map((row) => row.message).slice(1)).toEqual(["event 4 of run", "event 10 of run"]);
  });

  it("notes a cut record and carries on when the rest arrives", async () => {
    const { count, grow, meta } = await engineOver(file.subarray(0, -5));
    expect(count()).toBe(events);
    expect(meta()?.notes).toMatchObject([{ text: { key: "note_record_partial" } }]);
    await grow(file);
    expect(count()).toBe(events + 1);
    expect(meta()?.notes).toEqual([]);
  });
});
