import { useEffect, useState } from "react";
import { LogoMark } from "@/components/common/Logo";

const CSS = `
.dk-loader {
  --dk-primary: #D95F27;
  --dk-accent: #F17A42;
  --dk-background: #F5F3EF;
  --dk-text: #211E1B;
  --dk-muted: #89827A;
}

.dk-loader[data-theme="dark"],
[data-theme="dark"] .dk-loader {
  --dk-primary: #E87536;
  --dk-accent: #F5935B;
  --dk-background: #141414;
  --dk-text: #F2F2F2;
  --dk-muted: #898989;
}

/* Full-page / inline layout */
.dk-screen {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 26px;
  background: var(--dk-background);
}

.dk-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  padding: 32px;
}

/* Logo animation */
.dk-mark {
  position: relative;
  width: var(--dk-sz);
  height: var(--dk-sz);
}

.dk-mark svg {
  display: block;
}

.dk-scan {
  position: absolute;
  left: 14%;
  right: 14%;
  top: 17%;
  height: max(2px, calc(var(--dk-sz) * .03));
  border-radius: 3px;
  background: var(--dk-accent);
  box-shadow: 0 0 10px color-mix(in srgb, var(--dk-accent) 40%, transparent);
  animation: dk-scan 1.8s ease-in-out infinite;
  will-change: transform;
}

/* Brand text */
.dk-text {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  text-align: center;
}

.dk-word {
  margin: 0;
  font-family: "Plus Jakarta Sans", system-ui, sans-serif;
  font-weight: 800;
  font-size: 27px;
  letter-spacing: -0.8px;
  color: var(--dk-text);
}

.dk-label {
  margin: 0;
  font-family: "Plus Jakarta Sans", system-ui, sans-serif;
  font-size: 13px;
  font-weight: 500;
  color: var(--dk-muted);
}

/* Accessibility */
.dk-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  border: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

/* Inline spinner */
.dk-sp {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
}

.dk-lbl {
  font: inherit;
  color: inherit;
  line-height: 1.3;
  white-space: nowrap;
}

.dk-sp[data-tone="brand"] {
  --dk-ink: var(--dk-primary);
  --dk-dot: #FFFFFF;
}

.dk-sp[data-tone="light"] {
  --dk-ink: #FFFFFF;
  --dk-dot: var(--dk-primary);
}

.dk-sp[data-tone="current"] {
  --dk-ink: currentColor;
  --dk-dot: transparent;
}

.dk-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--dk-c);
  height: var(--dk-c);
  background: var(--dk-ink);
  border-radius: 22%;
  animation: dk-morph 1.4s ease-in-out infinite;
}

.dk-cell i {
  display: block;
  width: var(--dk-d);
  height: var(--dk-d);
  border-radius: 50%;
  background: var(--dk-dot);
}

.dk-sp[data-tone="current"] .dk-cell {
  -webkit-mask: radial-gradient(
    circle at 50% 50%,
    transparent calc(var(--dk-d) / 2),
    #000 calc(var(--dk-d) / 2 + .5px)
  );
  mask: radial-gradient(
    circle at 50% 50%,
    transparent calc(var(--dk-d) / 2),
    #000 calc(var(--dk-d) / 2 + .5px)
  );
}

.dk-sp[data-tone="current"] .dk-cell i {
  display: none;
}

/* Animations */
@keyframes dk-scan {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(calc(var(--dk-sz) * .62));
  }
}

@keyframes dk-morph {
  0% {
    border-radius: 22%;
    transform: rotate(0deg);
  }
  50% {
    border-radius: 50%;
    transform: rotate(90deg);
  }
  100% {
    border-radius: 22%;
    transform: rotate(180deg);
  }
}

@keyframes dk-fade {
  50% {
    opacity: .4;
  }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .dk-scan {
    animation: dk-fade 1.6s ease-in-out infinite;
    transform: translateY(calc(var(--dk-sz) * .31));
  }

  .dk-cell {
    animation: dk-fade 1.6s ease-in-out infinite;
    border-radius: 22%;
    transform: none;
  }
}
`;

function ensureStyles() {
  if (typeof document === "undefined") return;

  if (document.getElementById("dk-loader-css")) return;

  const el = document.createElement("style");
  el.id = "dk-loader-css";
  el.textContent = CSS;
  document.head.appendChild(el);
}

/**
 * Full-page loader.
 *
 * <Loader />
 * <Loader fullScreen={false} />
 * <Loader delay={200} />
 */
export default function Loader({
  fullScreen = true,
  label = "Getting your catalog ready",
  delay = 0,
  size = 96,
}) {
  ensureStyles();

  const [visible, setVisible] = useState(delay === 0);

  useEffect(() => {
    if (delay === 0) {
      setVisible(true);
      return undefined;
    }

    setVisible(false);

    const timer = setTimeout(() => {
      setVisible(true);
    }, delay);

    return () => clearTimeout(timer);
  }, [delay]);

  if (!visible) return null;

  return (
    <div
      className={`dk-loader ${fullScreen ? "dk-screen" : "dk-block"}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="dk-mark" style={{ "--dk-sz": `${size}px` }}>
        <LogoMark size={size} tone="bare" title="" />
        <span className="dk-scan" aria-hidden="true" />
      </div>

      <div className="dk-text">
        <p className="dk-word">Dikhavo</p>
        <p className="dk-label">{label}</p>
      </div>
    </div>
  );
}

/**
 * Small inline spinner.
 *
 * tone="brand"   Orange cell + white dot
 * tone="light"   White cell + orange dot
 * tone="current" Inherits text color
 */
export function QRSpinner({ size = 24, tone = "brand", label }) {
  ensureStyles();

  const style = {
    "--dk-c": `${size * 0.83}px`,
    "--dk-d": `${size * 0.29}px`,
  };

  return (
    <span
      className="dk-loader dk-sp"
      data-tone={tone}
      style={{ gap: `${size * 0.4}px` }}
      role="status"
    >
      <span className="dk-cell" style={style} aria-hidden="true">
        <i />
      </span>

      <span className={label ? "dk-lbl" : "dk-sr"}>{label ?? "Loading"}</span>
    </span>
  );
}

export const Spinner = QRSpinner;
