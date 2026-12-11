// Pictograme simple (SVG), aceeași grosime de linie peste tot.
function I({ d, size = 18, ...p }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...p}
    >
      {d}
    </svg>
  );
}
export var HomeIcon = (p) => (
  <I
    {...p}
    d={
      <>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V21h14V9.5" />
        <path d="M10 21v-6h4v6" />
      </>
    }
  />
);
export var BoxIcon = (p) => (
  <I
    {...p}
    d={
      <>
        <path d="m3 7.5 9-4.5 9 4.5-9 4.5z" />
        <path d="M3 7.5v9l9 4.5 9-4.5v-9" />
        <path d="M12 12v9" />
      </>
    }
  />
);
export var GridIcon = (p) => (
  <I
    {...p}
    d={
      <>
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
      </>
    }
  />
);
export var ListIcon = (p) => (
  <I
    {...p}
    d={
      <>
        <path d="M8 6h13M8 12h13M8 18h13" />
        <circle cx="3.5" cy="6" r="1" />
        <circle cx="3.5" cy="12" r="1" />
        <circle cx="3.5" cy="18" r="1" />
      </>
    }
  />
);
export var FileIcon = (p) => (
  <I
    {...p}
    d={
      <>
        <path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z" />
        <path d="M14 3v5h5M9 13h6M9 17h6" />
      </>
    }
  />
);
export var UserIcon = (p) => (
  <I
    {...p}
    d={
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
      </>
    }
  />
);
export var LogoutIcon = (p) => (
  <I
    {...p}
    d={
      <>
        <path d="M15 4h3.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H15" />
        <path d="M10 16l-4-4 4-4M6 12h10" />
      </>
    }
  />
);
export var PlusIcon = (p) => <I {...p} d={<path d="M12 5v14M5 12h14" />} />;
export var TrashIcon = (p) => (
  <I
    {...p}
    d={
      <>
        <path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13" />
      </>
    }
  />
);
export var ArrowIcon = (p) => <I {...p} d={<path d="M5 12h14M13 6l6 6-6 6" />} />;
export var CheckIcon = (p) => <I {...p} d={<path d="m5 12.5 4.5 4.5L19 7.5" />} />;
export var DownloadIcon = (p) => (
  <I
    {...p}
    d={
      <>
        <path d="M12 4v11M7 10.5l5 5 5-5" />
        <path d="M5 20h14" />
      </>
    }
  />
);
export var TruckIcon = (p) => (
  <I
    {...p}
    d={
      <>
        <path d="M3 6.5h11v9H3zM14 9.5h3.5L21 13v2.5h-7z" />
        <circle cx="7" cy="17.5" r="1.8" />
        <circle cx="17" cy="17.5" r="1.8" />
      </>
    }
  />
);
export var FactoryIcon = (p) => (
  <I
    {...p}
    d={
      <>
        <path d="M3 21V10l5 3V10l5 3V6h3l1 4h3v11z" />
        <path d="M7 17h2M12 17h2" />
      </>
    }
  />
);
export var SearchIcon = (p) => (
  <I
    {...p}
    d={
      <>
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4.5 4.5" />
      </>
    }
  />
);
export var ChartIcon = (p) => (
  <I
    {...p}
    d={
      <>
        <path d="M4 19h16" />
        <path d="m5 15 4-5 4 3 6-7" />
      </>
    }
  />
);
export var SendIcon = (p) => (
  <I
    {...p}
    d={
      <>
        <path d="M21 3 10 14" />
        <path d="m21 3-7 18-4-7-7-4z" />
      </>
    }
  />
);
export var ShieldIcon = (p) => (
  <I
    {...p}
    d={
      <>
        <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z" />
        <path d="m9 12 2 2 4-4" />
      </>
    }
  />
);
export var PhoneIcon = (p) => (
  <I
    {...p}
    d={
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1" />
    }
  />
);
export var MailIcon = (p) => (
  <I
    {...p}
    d={
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3.5 6 8.5 7 8.5-7" />
      </>
    }
  />
);
export var CloseIcon = (p) => <I {...p} d={<path d="M6 6l12 12M18 6 6 18" />} />;
