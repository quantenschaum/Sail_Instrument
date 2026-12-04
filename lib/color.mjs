import { log } from "./utils.mjs";

export const BLACK = "black";
export const WHITE = "white";
export const GRAY = "gray";
export const DARK_GRAY = "#666";
export const LIGHT_GRAY = "#EEE";
export const RED = "#F00";
export const GREEN = "#0F0";
export const BLUE = "#00F";
export const YELLOW = "#FF0";
export const CYAN = "#0FF";
export const MAGENTA = "#F0F";
export const DARK_RED = "#D00";
export const LIGHT_BLUE = "#3ba3f7";
export const ORANGE = "orange";

export function colorForAngle(a, min = 30, max = 180) {
  if (max <= min) throw new RangeError("max must be greater than min");
  const t = Math.max(0, Math.min(1, (a - min) / (max - min)));
  return `hsl(${t * 240}, 100%, 50%)`;
}
