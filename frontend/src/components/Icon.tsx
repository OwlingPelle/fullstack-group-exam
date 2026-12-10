import type { SVGProps } from "react";

// 'home' is included in the available icon names.
export type IconName = "cart" | "menu" | "user" | "home" | "planet" | "lock" | "arrow-left" | "remove" | "chat" | "close" | "droid";

interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName;
}

function Icon({ name, ...props }: IconProps) {
  if (name === "planet") {
    return (
      <svg viewBox="0 0 220 160" xmlns="http://www.w3.org/2000/svg" {...props}>
        <defs>
          <clipPath id="planet-icon-clip">
            <circle cx="110" cy="82" r="64" />
          </clipPath>
        </defs>
        <g clipPath="url(#planet-icon-clip)">
          <circle cx="110" cy="82" r="64" className="planet-base" />
          <path
            d="M39 67 C48 37 76 18 110 18 C145 18 170 39 181 68 L181 83 L39 83 Z"
            className="planet-stripe-gold"
          />
          <path
            d="M35 76 C64 67 87 72 111 76 C139 81 164 76 185 63 L180 111 C158 127 135 139 110 140 C79 140 52 122 39 100 Z"
            className="planet-stripe-red"
          />
        </g>
        <ellipse
          cx="110"
          cy="82"
          rx="91"
          ry="15"
          className="planet-ring"
          transform="rotate(-12 110 82)"
        />
      </svg>
    );
  }

  const sharedProps = {
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: 2,
    viewBox: "0 0 24 24",
    "aria-hidden": true as const,
    ...props,
  };

  if (name === "cart") {
    return (
      <svg {...sharedProps}>
        <path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 1.9-1.4L22 8H6" />
        <circle cx="10" cy="20" r="1" />
        <circle cx="18" cy="20" r="1" />
      </svg>
    );
  }

  if (name === "remove") {
  return (
    <svg
      viewBox="0 0 24 24"
      height="24"
      width="24"
      fill="#e3e3e3"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <path d="M7,21q-0.82,0-1.41-0.59T5,19V6H4V4H9V3h6V4h5V6H19V19q0,0.82-0.59,1.41T17,21H7ZM17,6H7V19H17V6ZM9,17h2V8H9v9Zm4,0h2V8H13v9ZM7,6V19V6Z" />
    </svg>
  );
}

  // if (name === "menu") {
  //   return (
  //     <svg {...sharedProps}>
  //       <path d="M4 6h16M4 12h16M4 18h16" />
  //     </svg>
  //   );
  // }

    // Kniv och gaffel – ikonen för menysidan i bottenmenyn
  if (name === "menu") {
    return (
      <svg {...sharedProps}>
        {/* Gaffelns huvud: en U-form med tre pinnar */}
        <path d="M6 3v5a2 2 0 0 0 4 0V3" />
        {/* Gaffelns mittpinne och skaft */}
        <path d="M8 3v18" />
        {/* Kniven: rundat blad till vänster, rakt skaft nedåt */}
        <path d="M17 21V3c-2 1.5-3 4.5-3 9h3" />
      </svg>
    );
  }

  // Home icon.
  if (name === "home") {
    return (
      <svg {...sharedProps}>
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    );
  }

  if (name === "lock") {
    return (
      <svg {...sharedProps}>
        <rect x="5" y="11" width="14" height="10" rx="2" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      </svg>
    );
  }

  if (name === "arrow-left") {
    return (
      <svg {...sharedProps}>
        <path d="M15 5l-7 7 7 7" />
      </svg>
    );
  }

  // Pratbubbla: öppnar chatten
  if (name === "chat") {
    return (
      <svg {...sharedProps}>
        <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
      </svg>
    );
  }

  // krysss – stänger chatten
  if (name === "close") {
    return (
      <svg {...sharedProps}>
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    );
  }

    // svävande droid med hjälp av ai:
  if (name === "droid") {
    return (
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...props}>
        {/* Antenn med en lysande kula i toppen */}
        <path d="M12 3.5v2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="12" cy="2.5" r="1.2" className="droid-light" />
        {/* Öron på sidorna */}
        <rect x="2.5" y="9.5" width="2" height="4" rx="1" fill="currentColor" />
        <rect x="19.5" y="9.5" width="2" height="4" rx="1" fill="currentColor" />
        {/* Huvudet/kroppen */}
        <rect x="4" y="6" width="16" height="11" rx="5" fill="currentColor" />
        {/* Mörkt visir med ett lysande öga */}
        <rect x="7.5" y="9" width="9" height="4.5" rx="2.25" className="droid-visor" />
        <circle cx="12" cy="11.25" r="1.3" className="droid-light" />
        {/* Svävstrålar under – droiden har inga ben */}
        <path d="M9.5 19.5h5M11 22h2" className="droid-thruster" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg {...sharedProps}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  );
}

export default Icon;
