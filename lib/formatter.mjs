import { clamp, pad, to180, to360 } from "./utils.mjs";

export function formatFloat(
  value, // value to format
  totaldigits, // total totaldigits, negative = signed
  fractionals, // fractional totaldigits, negative = fixed, positive = max
  leadingZeroes = false, // generate leading zeroes
  overflow = "#", // overflow character
  signs = "", // signs if other than default (1st=pos, 2nd=neg, i.e. "+-")
  absolute = false, // format as absolute value, discard sign
) {
  if (!totaldigits) totaldigits = 3;
  const signed = totaldigits < 0;
  totaldigits = Math.abs(totaldigits);
  const total = totaldigits;
  if (fractionals == null) fractionals = totaldigits - 1;
  const fixed = fractionals < 0;
  fractionals = clamp(0, Math.abs(fractionals), totaldigits - 1);
  // value = parseFloat(String(value)); // null-->NaN
  if (value == null || !isFinite(value)) {
    return (
      (signed ? " " : "") +
      "-".repeat(totaldigits - fractionals) +
      (fractionals ? "." + "-".repeat(fractionals) : "")
    );
  }
  if (absolute) value = Math.abs(value);
  if (totaldigits == 0) return value.toFixed(0);
  if (value < 0 && !signed) {
    totaldigits -= 1; // make room for unexpected sign
    fractionals = clamp(0, Math.abs(fractionals), totaldigits - 1);
  }
  const negativeSign = signs.substring(1, 2) || "-";
  const positiveSign = signs.substring(0, 1) || " ";
  const sign =
    value < 0 || Object.is(value, -0)
      ? negativeSign
      : signed
        ? positiveSign
        : "";
  value = Math.abs(value);
  let decPlaces = totaldigits - 1 - Math.floor(Math.log10(value));
  decPlaces = fixed ? fractionals : clamp(0, decPlaces, fractionals);
  const str = value.toFixed(decPlaces);
  const n = totaldigits + (str.includes(".") ? 1 : 0); // expected length of string
  if (overflow && str.length > n) {
    return overflow.repeat((signed ? 1 : 0) + total) + (fractionals ? "." : "");
  }
  const dot = fractionals && !str.includes(".") ? "." : "";
  if (leadingZeroes) {
    return sign + str.padStart(n, "0") + dot; // -001.23
  } else {
    return (sign + str).padStart(n + sign.length, " ") + dot; // __-1.23
  }
}

formatFloat.parameters = [
  {
    name: "digits",
    type: "NUMBER",
    default: 3,
    description:
      "number of (significant) digits in total, negative: padding space is added for sign",
  },
  {
    name: "fractionals",
    type: "NUMBER",
    default: 2,
    description:
      "max. number of fractional digits (after the decimal point, default = digits-1, 0 = integer, negative = fixed)",
  },
  {
    name: "leadingZeroes",
    type: "BOOLEAN",
    default: false,
    description: "output leading zeroes instead of leading spaces",
  },
  {
    name: "overflow",
    type: "STRING",
    default: "#",
    description:
      "character to show on over/under-flow (number needs more digits than allowed, if empty overflow is allowed)",
  },
  {
    name: "signs",
    type: "STRING",
    default: "",
    description:
      "sign character for negative and positive numbers, default = '- ', set to '-+' to show positive signs",
  },
  {
    name: "absolute",
    type: "BOOLEAN",
    default: false,
    description: "shownabsolute value, remove sign",
  },
];

export const formatStrDescription =
  "format string, #=digit or space, 0=digit or 0, prefix with -/+ for signed numbers, 0s after . means fixed fractionals otherwise it's the max number of fractionals, no . means integer, prefix with | for absolute";

export function formatFloatStr(value, format) {
  format = format.trim() || "#.##";
  const [fint, ffrc = ""] = format.split(".");
  const g = fint.startsWith("-") || fint.startsWith("+");
  const a = fint.startsWith("|");
  const fint2 = fint.substring(g || a ? 1 : 0);
  const d = (g ? -1 : 1) * (fint2.length + ffrc.length);
  const f = ffrc.startsWith("0");
  const m = (f ? -1 : 1) * ffrc.length;
  const l = fint2.startsWith("0");
  const s = fint.startsWith("+") ? "+" : " ";
  return formatFloat(value, d, m, l, "#", s, a);
}

formatFloatStr.parameters = [
  {
    name: "formatStr",
    type: "STRING",
    default: "##.#",
    description: formatStrDescription,
  },
];

export function formatDMS(coordinate, axis, format = "DDM", hemFirst = true) {
  coordinate = parseFloat(coordinate);
  if (!isFinite(coordinate)) {
    let str = "____\u00B0__.___'";
    if (format == "DD") str = "____._____\u00B0"; // use _ to prevent line breaks
    if (format == "DMS") str = "____\u00B0__'__._\"";
    return hemFirst ? "_" + str : str + "_";
  }
  coordinate = to180(coordinate); // normalize to ±180°
  let deg = Math.abs(coordinate);
  let padding = 2;
  let str = "\u00A0";
  let hem = coordinate < 0 ? "S" : "N";
  if (axis == "lon") {
    str = "";
    padding = 3;
    hem = coordinate < 0 ? "W" : "E";
  }
  if (format == "DD") {
    str += pad(deg.toFixed(5), padding + 6) + "\u00B0";
  } else if (format == "DMS") {
    let SEC = Math.round(deg * 3600_0) / 10;
    let sec = SEC % 60;
    let MIN = Math.floor(SEC / 60);
    let min = MIN % 60;
    let DEG = Math.floor(MIN / 60);
    str +=
      pad(DEG.toFixed(0), padding) +
      "\u00B0" +
      pad(min.toFixed(0), 2) +
      "'" +
      pad(sec.toFixed(1), 4) +
      '"';
  } else {
    let MIN = Math.round(deg * 60_000) / 1000;
    let min = MIN % 60;
    let DEG = Math.floor(MIN / 60);
    str += pad(DEG, padding) + "\u00B0" + pad(min.toFixed(3), 6) + "'";
  }
  return hemFirst ? hem + str : str + hem;
}

export function formatPos(pos, format = "DDM", hemFirst = true) {
  let lat = formatDMS(pos.lat, "lat", format, hemFirst);
  let lon = formatDMS(pos.lon, "lon", format, hemFirst);
  return lat + "\u2009" + lon + "\u2009";
}

const mpf = 0.3048; // meter/foot

export function convertTo(value, unit) {
  let f = 1.0;
  if (unit == "ft") f = 1 / mpf; // feet
  if (unit == "yd") f = 1 / mpf / 3; // yards
  if (unit == "ftm") f = 1 / mpf / 6; // fathom
  if (unit == "km") f = 1 / 1000;
  if (unit == "nm") f = 1 / 1852;
  if (unit == "cbl") f = 1 / 185.2; // cable
  if (unit == "kn") f = 3600 / 1852;
  if (unit == "km/h") f = 3.6;
  if (unit == "hPa") f = 1 / 100;
  if (unit == "C" || unit == "°C") return value - 273.15;
  if (unit == "bft") {
    const v = (value * 3600) / 1852;
    if (v <= 1) return 0;
    if (v <= 3) return 1;
    if (v <= 6) return 2;
    if (v <= 10) return 3;
    if (v <= 16) return 4;
    if (v <= 21) return 5;
    if (v <= 27) return 6;
    if (v <= 33) return 7;
    if (v <= 40) return 8;
    if (v <= 47) return 9;
    if (v <= 55) return 10;
    if (v <= 63) return 11;
    if (v > 63) return 12;
  }
  return value * f;
}

export function formatTime(value, seconds = false, utc = false) {
  value = parseInt(value);
  if (!isFinite(value)) return "--:--" + (seconds ? ":--" : "");
  const d = new Date(value * 1000);
  let hms = utc
    ? [d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()]
    : [d.getHours(), d.getMinutes(), d.getSeconds()];
  if (!seconds) hms = hms.slice(0, 2);
  return hms.map((v) => pad(v, 2)).join(":");
}

export function formatHHMM(value, seconds = false) {
  value = parseInt(value);
  if (!isFinite(value) || value < 0) return "--:--" + (seconds ? ":--" : "");
  const SEC = Math.round(Math.abs(value));
  const sec = SEC % 60;
  const MIN = Math.floor(SEC / 60);
  const min = MIN % 60;
  const HOUR = Math.floor(MIN / 60);
  let hms = [HOUR, min, sec];
  if (!seconds) hms = hms.slice(0, 2);
  return hms.map((v) => pad(v, 2)).join(":");
}

export function formatValue(value, opts) {
  if (opts.format == "180") value = to180(value);
  if (opts.format == "360") value = to360(value);
  if (opts.format == "time") return formatTime(value, opts.seconds, opts.utc);
  if (opts.format == "HH:MM") return formatHHMM(value, opts.seconds);
  if (opts.format.startsWith("D")) return formatPos(value, opts.format);
  if (opts.percent)
    value = (100 * (value - opts.lower)) / (opts.upper - opts.lower);
  return formatFloatStr(value, opts.formatStr);
}
