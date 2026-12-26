import React from "react";

const LIGHT_INK = "#242424";
const LIGHT_ACCENT = "#EF7138";

const DARK_INK = "#F4F1EC";
const DARK_ACCENT = "#F0783E";

const CELL = 11.5;
const GAP = 3;
const PITCH = CELL + GAP;
const OFF = (64 - (2 * PITCH + CELL)) / 2;
const SMALL = 2.4;
const BAR = 10;

const LEFT_CELLS = [
  [0, 0],
  [1, 0],
  [0, 1],
  [0, 2],
  [1, 2],
];

const SHAPES = [
  ...LEFT_CELLS.map(([c, r]) => [
    OFF + c * PITCH,
    OFF + r * PITCH,
    CELL,
    CELL,
    [SMALL, SMALL, SMALL, SMALL],
  ]),
  [OFF + 2 * PITCH, OFF, CELL, 2 * PITCH + CELL, [SMALL, BAR, BAR, SMALL]],
];

const TONES = {
  dark: {
    tile: DARK_INK,
    ink: "#211E1B",
    dot: DARK_ACCENT,
    text: DARK_INK,
  },

  light: {
    tile: LIGHT_INK,
    ink: "#FFFFFF",
    dot: LIGHT_ACCENT,
    text: LIGHT_INK,
  },

  bare: {
    tile: null,
    ink: `var(--color-text-primary, ${LIGHT_INK})`,
    dot: `var(--color-primary, ${LIGHT_ACCENT})`,
    text: `var(--color-text-primary, ${LIGHT_INK})`,
  },

  mono: {
    tile: null,
    ink: "currentColor",
    dot: "currentColor",
    text: "currentColor",
  },
};

const shapePath = ([x, y, width, height, radii]) => {
  const [tl, tr, br, bl] = radii;

  return `
    M ${x + tl} ${y}
    H ${x + width - tr}
    Q ${x + width} ${y} ${x + width} ${y + tr}
    V ${y + height - br}
    Q ${x + width} ${y + height} ${x + width - br} ${y + height}
    H ${x + bl}
    Q ${x} ${y + height} ${x} ${y + height - bl}
    V ${y + tl}
    Q ${x} ${y} ${x + tl} ${y}
    Z
  `;
};

export const LogoMark = ({
  size = 40,
  tone = "dark",
  title = "Dikhavo",
  className = "",
}) => {
  const colors = TONES[tone] || TONES.dark;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={title ? "img" : undefined}
      aria-label={title || undefined}
      aria-hidden={!title}
      className={className}
      style={{ flexShrink: 0 }}
    >
      {colors.tile && (
        <rect width="64" height="64" rx="16" fill={colors.tile} />
      )}

      {SHAPES.map((shape, index) => (
        <path key={index} d={shapePath(shape)} fill={colors.ink} />
      ))}

      <circle cx="32" cy="32" r="3.1" fill={colors.dot} />
    </svg>
  );
};

const Logo = ({
  size = 40,
  tone = "dark",
  showText = true,
  className = "",
  textClassName = "",
}) => {
  const colors = TONES[tone] || TONES.dark;

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark size={size} tone={tone} />

      {showText && (
        <span
          className={`font-bold tracking-tight ${textClassName}`}
          style={{
            color: colors.text,
            fontFamily: "inherit",
          }}
        >
          Dikhavo
        </span>
      )}
    </div>
  );
};

export default Logo;
