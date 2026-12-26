/**
 * arcade wordmark (rounded, stroke 20 on an x-height of 100). The second "a" carries the signal bars.
 * Letters follow the foreground token (black in light mode, light in dark mode); the signal uses the primary token.
 * Source files and variants: src/assets/Logo/.
 */
export function Brand() {
  return (
    <div className="brand">
      <svg className="brand__logo" viewBox="0 -54 587 154" role="img" aria-label="arcade" xmlns="http://www.w3.org/2000/svg">
        <g className="brand__letters" fill="none" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="50" cy="50" r="40" />
          <path d="M90 50V90" />
          <path d="M127.7 10V90" />
          <path d="M127.7 50A40 40 0 0 1 167.7 10" />
          <path d="M249.98 21.72A40 40 0 1 0 249.98 78.28" />
          <circle cx="312.2" cy="50" r="40" />
          <path d="M352.2 50V90" />
          <circle cx="423.7" cy="50" r="40" />
          <path d="M463.7 -30V90" />
          <path d="M497 50H577" />
          <path d="M577 50A40 40 0 1 0 566.73 76.77" />
        </g>
        <g className="brand__signal" fill="none" strokeWidth="20" strokeLinecap="round" strokeLinejoin="round">
          <path d="M277.69 -7.43A67 67 0 0 1 346.71 -7.43" />
          <path d="M263.79 -30.57A94 94 0 0 1 360.61 -30.57" />
        </g>
      </svg>
    </div>
  );
}
