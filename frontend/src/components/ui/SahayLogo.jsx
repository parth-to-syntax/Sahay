export function SahayLogo({ className = "w-4 h-4" }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Back tilted document */}
      <path
        d="M17 14L19 7C19.5 5.4 21 4.5 22.6 4.9L56.4 13.4C58 13.8 59 15.4 58.6 17L57 23"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Middle document */}
      <path
        d="M11 22V17C11 15.3 12.3 14 14 14H50C51.7 14 53 15.3 53 17V22"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Main folder body */}
      <path
        d="M6 25C6 22.8 7.8 21 10 21H31.5C33.1 21 34.5 20.1 35.2 18.7L36.2 16.8C36.9 15.4 38.3 14.5 39.9 14.5H54C56.2 14.5 58 16.3 58 18.5V52C58 54.2 56.2 56 54 56H10C7.8 56 6 54.2 6 52V25Z"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Clipped employee ID card */}
      <rect
        x="11"
        y="28"
        width="20"
        height="21"
        rx="2.5"
        transform="rotate(-5 21 38.5)"
        stroke="currentColor"
        strokeWidth="2.8"
      />
      {/* Paperclip */}
      <path
        d="M17 22.5V30.5C17 31.9 18.1 33 19.5 33C20.9 33 22 31.9 22 30.5V21C22 19.3 20.7 18 19 18C17.3 18 16 19.3 16 21V25"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Person silhouette inside card */}
      <circle cx="21" cy="36" r="3" stroke="currentColor" strokeWidth="2.4" />
      <path
        d="M16.2 44.5C16.8 41.9 18.7 40.5 21 40.5C23.3 40.5 25.2 41.9 25.8 44.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Right-side folder detail lines */}
      <line x1="39" y1="36" x2="51" y2="36" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <line x1="39" y1="43" x2="51" y2="43" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
