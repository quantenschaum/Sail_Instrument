export const DEV = new URLSearchParams(window.location.search).get("dev") > 0;

if (DEV > 9) document.body.classList.add("dev");

export function log(...a) {
  if (!DEV) return;
  console.log(
    "%cSI",
    "background: green; color: white; padding: 2px 4px; border-radius: 3px;",
    ...a,
  );
}

export function pad(num, size, pad = "0") {
  return ("" + num).trim().padStart(size, pad);
}

export function clamp(lower, x, upper) {
  return Math.max(lower, Math.min(upper, x));
}

export function to360(a) {
  while (a < 360) {
    a += 360;
  }
  return a % 360;
}

export function to180(a) {
  return to360(a + 180) - 180;
}

export function radians(a) {
  return (a * Math.PI) / 180;
}

export function degrees(a) {
  return (a * 180) / Math.PI;
}

export function fixed(value, n) {
  if (value == null || !isFinite(value)) return "---";
  return value.toFixed(n);
}

export function knots(v) {
  return (3600 / 1852) * v;
}
