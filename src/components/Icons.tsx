// Small line icons in the style of the File menu's: 16 by 16, drawn in the current colour.
const LINE = { fill: "none", stroke: "currentColor", strokeLinecap: "round" as const, strokeLinejoin: "round" as const, strokeWidth: 1.2 };

function Icon({ children, size = 14 }: { children: React.ReactNode; size?: number }) {
  return (
    <svg aria-hidden="true" className="pane-icon" height={size} viewBox="0 0 16 16" width={size}>
      {children}
    </svg>
  );
}

// a folder with a branch under it
export function FilesIcon() {
  return (
    <Icon>
      <path d="M1.5 2.5h4l1.2 1.3h4.8v3h-10z" {...LINE} />
      <path d="M3.5 6.8v5.7h3 M3.5 9.6h3" {...LINE} />
      <rect height="2.4" rx="0.6" width="4.5" x="8" y="8.4" {...LINE} />
      <rect height="2.4" rx="0.6" width="4.5" x="8" y="11.6" {...LINE} />
    </Icon>
  );
}

export function TagIcon() {
  return (
    <Icon>
      <path d="M1.8 2.2h5.4l7 7-5 5-7-7z" {...LINE} />
      <circle cx="5" cy="5.4" fill="currentColor" r="0.9" />
    </Icon>
  );
}

// a page with lines of text
export function DetailIcon() {
  return (
    <Icon>
      <path d="M3.5 1.5h6l3 3v10h-9z M9.5 1.5v3h3" {...LINE} />
      <path d="M5.5 8h5 M5.5 10.5h5" {...LINE} />
    </Icon>
  );
}

// stacked bars: the sessions of a log
export function SessionIcon() {
  return (
    <Icon>
      <rect height="3" rx="0.7" width="12" x="2" y="2.5" {...LINE} />
      <rect height="3" rx="0.7" width="12" x="2" y="6.5" {...LINE} />
      <rect height="3" rx="0.7" width="12" x="2" y="10.5" {...LINE} />
    </Icon>
  );
}

export function SearchIcon() {
  return (
    <svg aria-hidden="true" className="search-icon" height="13" viewBox="0 0 16 16" width="13">
      <circle cx="6.8" cy="6.8" r="4.6" {...LINE} />
      <path d="M10.3 10.3 14 14" {...LINE} strokeWidth={1.5} />
    </svg>
  );
}

// the thick plus and minus of the category controls
export function PlusIcon() {
  return (
    <svg aria-hidden="true" height="10" viewBox="0 0 10 10" width="10">
      <path d="M5 1.5v7 M1.5 5h7" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </svg>
  );
}

export function MinusIcon() {
  return (
    <svg aria-hidden="true" height="10" viewBox="0 0 10 10" width="10">
      <path d="M1.5 5h7" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
    </svg>
  );
}

function MenuIcon({ children }: { children: React.ReactNode }) {
  return (
    <svg aria-hidden="true" className="menu-icon" height="14" viewBox="0 0 16 16" width="14">
      {children}
    </svg>
  );
}

// two sheets, one behind the other
export function CopyIcon() {
  return (
    <MenuIcon>
      <rect height="9" rx="1" width="7.5" x="6" y="5.5" {...LINE} />
      <path d="M3.5 10.5h-1v-8h7.5v1" {...LINE} />
    </MenuIcon>
  );
}

// a sheet with lines of text
export function CopyTextIcon() {
  return (
    <MenuIcon>
      <rect height="12" rx="1" width="10" x="3" y="2" {...LINE} />
      <path d="M5.5 5.5h5 M5.5 8h5 M5.5 10.5h3" {...LINE} />
    </MenuIcon>
  );
}

// two links of a chain: where a thing is, not the thing
export function PathIcon() {
  return (
    <MenuIcon>
      <g transform="rotate(-45 8 8)">
        <rect height="4.4" rx="2.2" width="6.6" x="1.2" y="5.8" {...LINE} />
        <rect height="4.4" rx="2.2" width="6.6" x="8.2" y="5.8" {...LINE} />
        <path d="M5.6 8h4.8" {...LINE} />
      </g>
    </MenuIcon>
  );
}

// a folder with an arrow leaving it
export function RevealIcon() {
  return (
    <MenuIcon>
      <path d="M8 13h-6.5v-9.5h4l1.5 1.5h6.5v3" {...LINE} />
      <path d="M10 13.5l4.5-4.5 M11.3 9h3.2v3.2" {...LINE} />
    </MenuIcon>
  );
}

// a dashed frame around everything
export function SelectAllIcon() {
  return (
    <MenuIcon>
      <rect height="11" rx="1" strokeDasharray="2.2 1.8" width="11" x="2.5" y="2.5" {...LINE} />
      <rect fill="currentColor" height="4" stroke="none" width="4" x="6" y="6" />
    </MenuIcon>
  );
}
