# Datamine Explorer

![Datamine Explorer](hero.png)

A viewer for the event logs and datamine files of Bungie's games, and of any project that writes them with [@blamnetwork/datamine](https://www.npmjs.com/package/@blamnetwork/datamine).

[Download it](#download), or [try it in your browser](https://craftycodie.github.io/Datamine-Explorer/) with nothing to install.

## What is datamine?

Bungie's engines log almost everything they do as **events**. An event has:
- a time;
- a level: `verbose`, `status`, `message`, `warning`, `error` or `critical`;
- one or more categories, such as `networking:session:` or `hs:`;
- a message.

The games write events to text reports: `debug.txt`, `debug_full.txt`, `networking_debug.txt` and the rest. Halo modders will know these from the `reports/` folder of the Halo Editing Kits. Destiny writes the same kind of files.

**Datamine** is the same stream of events, packed into binary files and uploaded to a datamine server, so the developers could see what was happening on players' machines.

Datamine Explorer opens both kinds.

## What it opens

| | |
| --- | --- |
| Text reports | Halo 2, Halo 3, Halo: Reach and Destiny. |
| HTML reports | The `debug.html` reports of Halo 2's PC tools. |
| Datamine files | `.datamine` files of Halo 3, Halo: Reach and Destiny, and the `.dmd` files of Halo 2. |
| Datamine uploads | The zip a game posts to a datamine server. |
| Text exports of datamine | |
| A running server | Any project that uses `@blamnetwork/datamine` can stream its events live. |
| An Xbox 360 | The debug output of a development console. Desktop app only. |

You don't say what a file is. The format is worked out from its contents.

## Features

**Open**
- Open a file, or a report folder and pick any file from the tree. Drag and drop works too.
- Multi-gigabyte files open without a size limit. A file is indexed as it streams in, and only the rows on screen are read.
- A log that several runs appended to is split into sessions. A divider marks each session and stays pinned while you scroll through it.

**Filter and search**
- Toggle levels on and off.
- Include or exclude categories from the category tree.
- Search with case-sensitive and regex options. Matches are highlighted, with next and previous, and a "matches only" view.

**Live**
- A file is watched while it is open, so new lines appear as the game writes them. Follow tail keeps the newest line in view.
- File > Connect to Server shows the events of a running server as they happen. Save Session As keeps a copy.
- File > Connect to Xbox 360 shows the debug output of a console whose debug monitor (XBDM) is running.

**Several sources at once**
- File > Open Multiple puts files, servers and consoles in one feed, in time order. Each source gets a nickname, shown in its own column.

**Details**
- Select an event to see its full text, raw line, context and datamine parameters.
- The Session panel shows the build, session id, time range and counts per level and category.
- Select rows with click, Shift and Ctrl, then press Ctrl+C to copy their raw lines.

**Comfort**
- Dark and light themes, resizable and hideable columns, wrapped or single-line messages, and a recent files list.
- English and Japanese.

## Download

Builds for Windows, macOS and Linux are attached to the [releases](https://github.com/craftycodie/Datamine-Explorer/releases):
- **Windows:** the setup `.exe`, or the portable `.exe`.
- **macOS** (Apple Silicon): the `.dmg`, or the `.app` as a `.app.tar.gz`.
- **Linux:** `.deb`, `.rpm` or `.AppImage`.

The Windows build is not signed. The macOS build is ad-hoc signed and not notarized, so Gatekeeper will say the app cannot be opened: Control-click the app, choose Open, then Open again. On macOS 15 and later, try to open it once, then go to System Settings > Privacy & Security and click Open Anyway. If it still will not open, run `xattr -cr "/Applications/Datamine Explorer.app"` once.

## Try it in the browser

[craftycodie.github.io/Datamine-Explorer](https://craftycodie.github.io/Datamine-Explorer/) runs the latest release in your browser.

- Use Chrome or Edge for folder access: they can watch a folder and show new lines as they are written. Other browsers open a folder or file as a snapshot that does not update.
- Connecting to a server works in any browser.
- Connecting to an Xbox 360 needs the desktop app.

## Keyboard

| Keys | Action |
| --- | --- |
| Ctrl+O / Ctrl+Shift+O | Open file / open folder |
| Ctrl+K | Connect to a server |
| F5 | Reload |
| Ctrl+W | Close |
| Ctrl+F, F3 / Shift+F3 | Search, next / previous match |
| Ctrl+C, Ctrl+A | Copy selected events, select all |
| End | Jump to the newest event |
| Ctrl+B / Ctrl+Alt+B | Show or hide the left / right pane |

## Building

Requires Node 22 and Rust.

```
npm install
npm run tauri dev      # run the app
npm run tauri build    # build the installer
npm test               # run the tests
```

Built with [Tauri](https://tauri.app) and React. Reading the files is done by [@blamnetwork/datamine](https://github.com/Blam-Network/datamine).
