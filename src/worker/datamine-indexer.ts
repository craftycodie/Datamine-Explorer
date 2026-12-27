// Binary datamine files, whatever their layout. The package's reader takes the file a piece at a
// time and says where each record is, so the index keeps only that and an entry is read again
// later on its own.
import {
  c_datamine_file_reader,
  k_data_mine_header_maximum_size,
  log_entry_from_datamine,
  log_session_from_datamine,
} from "@blamnetwork/datamine/reading";
import type { EntryIndex } from "./entry-index";
import { categoryText, levelNumber } from "./entry-map";
import { CHUNK_BYTES, type ByteSource } from "./source";

export class DatamineIndexer {
  reader!: c_datamine_file_reader;
  // offset of the next record to read
  next = 0;
  // where a record could not be read
  brokenAt: number | undefined;
  // the file ends here in the middle of a record, or before the last one its header counts; more
  // bytes may complete it
  partialAt: number | undefined;
  // records read so far, the ones that are no entry included
  private records = 0;

  constructor(private index: EntryIndex) {}

  async init(source: ByteSource, size: number) {
    const head = await source.read(0, Math.min(size, k_data_mine_header_maximum_size));
    this.reader = new c_datamine_file_reader(head);
    this.next = this.reader.header_size;
    // the header is the file's one session divider
    const session = log_session_from_datamine(this.reader.header);
    this.index.addSession(
      0,
      this.reader.header_size,
      session.session?.version ?? "",
      session.session?.session_id || undefined,
      session.date ? session.date.getTime() : Number.NaN
    );
  }

  async advance(source: ByteSource, size: number, stale: () => boolean, progress: (done: number) => void) {
    this.partialAt = undefined;
    const { header } = this.reader;
    let want = CHUNK_BYTES;
    while (this.next < size && this.brokenAt === undefined && !stale()) {
      const at = this.next;
      const bytes = await source.read(at, Math.min(want, size - at));
      if (stale() || bytes.length === 0) {
        return;
      }
      const read = this.reader.read(bytes);
      for (const record of read.records) {
        // a record that is no entry (a definition) is the reader's to remember
        const entry = log_entry_from_datamine(record.item, 0, header.layout);
        if (entry) {
          this.index.add(
            at + record.offset,
            record.size,
            levelNumber(entry),
            categoryText(entry),
            entry.date ? entry.date.getTime() : Number.NaN,
            entry.event_index ?? -1
          );
        }
      }
      this.records += read.records.length;
      this.next = at + read.end;
      // a record that says it fits in what was read, and was not read, will never be
      if (read.stop === "malformed" || (read.stop === "partial" && read.end === 0 && read.need <= bytes.length)) {
        this.brokenAt = this.next;
        return;
      }
      if (read.stop === "partial" && this.next + read.need > size) {
        this.partialAt = this.next;
        return;
      }
      // a record bigger than the chunk is read whole the next time round
      want = Math.max(CHUNK_BYTES, read.need);
      progress(this.next);
    }
    if (this.brokenAt === undefined && header.record_count !== undefined && this.records < header.record_count) {
      this.partialAt = this.next;
    }
  }
}
