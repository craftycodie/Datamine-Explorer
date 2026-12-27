import { useVirtualizer } from "@tanstack/react-virtual";
import { useMemo, useRef, useState } from "react";
import { dateTimeText, isViewable, pathKey, sizeText } from "../lib/format";
import { platformOf } from "../lib/platform";
import type { FileNode } from "../lib/types";
import { useT } from "../localization";
import { Chevron } from "./Chevron";
import { ContextMenu, type ContextMenuItem } from "./ContextMenu";
import { CopyIcon, FilesIcon, PathIcon, RevealIcon } from "./Icons";

interface Row {
  node: FileNode;
  depth: number;
}

// What the right-click menu of a row does. The desktop app has these; a browser has no file manager
// to show a file in and cannot put a file on the clipboard, so there the rows have no menu.
export interface TreeActions {
  copyFile(path: string, isDir: boolean): void;
  copyPath(path: string): void;
  reveal(path: string): void;
}

// The system's own name for showing a file where it is.
const REVEAL_LABEL = { mac: "tree_reveal_mac", other: "tree_reveal_other", windows: "tree_reveal_windows" } as const;

// Drops files the explorer can't open, and folders left empty by that.
function prune(nodes: FileNode[]): FileNode[] {
  const kept: FileNode[] = [];
  for (const node of nodes) {
    if (node.isDir) {
      const children = prune(node.children);
      if (children.length > 0) {
        kept.push({ ...node, children });
      }
    } else if (isViewable(node.name)) {
      kept.push(node);
    }
  }
  return kept;
}

function flatten(nodes: FileNode[], collapsed: Set<string>, depth = 0, into: Row[] = []): Row[] {
  for (const node of nodes) {
    into.push({ depth, node });
    if (node.isDir && !collapsed.has(node.path)) {
      flatten(node.children, collapsed, depth + 1, into);
    }
  }
  return into;
}

function allDirectories(nodes: FileNode[], into: string[] = []): string[] {
  for (const node of nodes) {
    if (node.isDir) {
      into.push(node.path);
      allDirectories(node.children, into);
    }
  }
  return into;
}

export function FileTree({
  actions,
  onSelect,
  onShowAll,
  root,
  selected,
  showAll,
  single,
  tree,
}: {
  actions?: TreeActions;
  onSelect: (path: string) => void;
  onShowAll: (showAll: boolean) => void;
  root?: string;
  selected?: string;
  showAll: boolean;
  // one file was opened on its own: it is listed whatever its type
  single?: boolean;
  tree: FileNode[];
}) {
  const t = useT();
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  // the row that was right-clicked, and where
  const [menu, setMenu] = useState<{ isDir: boolean; path: string; x: number; y: number }>();
  const menuItems = (): ContextMenuItem[] => {
    if (!(menu && actions)) {
      return [];
    }
    const { isDir, path } = menu;
    return [
      { icon: <CopyIcon />, id: "copy", label: t(isDir ? "tree_copy_folder" : "tree_copy_file"), run: () => actions.copyFile(path, isDir) },
      { icon: <PathIcon />, id: "path", label: t(isDir ? "tree_copy_folder_path" : "tree_copy_file_path"), run: () => actions.copyPath(path) },
      { icon: <RevealIcon />, id: "reveal", label: t(REVEAL_LABEL[platformOf()]), run: () => actions.reveal(path) },
    ];
  };
  const visible = useMemo(() => (showAll || single ? tree : prune(tree)), [showAll, single, tree]);
  const rows = useMemo(() => flatten(visible, collapsed), [visible, collapsed]);
  const scroller = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: rows.length,
    estimateSize: () => 22,
    getScrollElement: () => scroller.current,
    overscan: 12,
  });
  const toggle = (path: string) => {
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (!next.delete(path)) {
        next.add(path);
      }
      return next;
    });
  };
  const selectedKey = selected ? pathKey(selected) : undefined;
  return (
    <div className="filetree">
      <div className="pane-header">
        <span className="pane-title">
          <FilesIcon />
          {t(single ? "tree_file" : "tree_files")}
        </span>
        {!single && (
          <>
            <label className="check" title={t("tree_all_title")}>
              <input checked={showAll} onChange={(e) => onShowAll(e.target.checked)} type="checkbox" />
              {t("tree_all")}
            </label>
            <button onClick={() => setCollapsed(new Set(allDirectories(visible)))} title={t("tree_collapse")} type="button">
              -
            </button>
            <button onClick={() => setCollapsed(new Set())} title={t("tree_expand")} type="button">
              +
            </button>
          </>
        )}
      </div>
      <div className="filetree-scroll" ref={scroller}>
        {root && rows.length === 0 && <div className="empty">{t(showAll ? "tree_empty_all" : "tree_empty_viewable")}</div>}
        <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
          {virtualizer.getVirtualItems().map((item) => {
            const { depth, node } = rows[item.index];
            const isSelected = selectedKey === pathKey(node.path);
            return (
              <div
                className={`tree-row${isSelected ? " selected" : ""}`}
                key={node.path}
                onClick={() => (node.isDir ? toggle(node.path) : onSelect(node.path))}
                onContextMenu={
                  actions &&
                  ((e) => {
                    e.preventDefault();
                    setMenu({ isDir: node.isDir, path: node.path, x: e.clientX, y: e.clientY });
                  })
                }
                style={{ height: item.size, transform: `translateY(${item.start}px)` }}
                title={`${node.path}\n${dateTimeText(node.modifiedMs)}`}
              >
                <span className="tree-name" style={{ paddingLeft: 6 + depth * 14 }}>
                  <Chevron leaf={!node.isDir} open={!collapsed.has(node.path)} />
                  <span className={node.isDir ? "tree-dir" : undefined}>{node.name}</span>
                </span>
                <span className="tree-size">{node.isDir ? "" : sizeText(node.size)}</span>
                <span className="tree-time">{node.isDir ? "" : dateTimeText(node.modifiedMs).slice(5, 16)}</span>
              </div>
            );
          })}
        </div>
      </div>
      {menu && actions && <ContextMenu items={menuItems()} onClose={() => setMenu(undefined)} x={menu.x} y={menu.y} />}
    </div>
  );
}
