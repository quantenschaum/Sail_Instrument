import { convertTo, formatStrDescription, formatValue } from "./formatter.mjs";
import { clamp } from "./utils.mjs";

export const omniwidget = {
  name: "0Widget",
  storeKeys: {
    TIME: "nav.gps.rtime",
    LAT: "nav.gps.lat",
    LON: "nav.gps.lon",
    VALID: "nav.gps.valid",
  },
  // formatter: api.formatter.formatString,
  renderHtml: function (data) {
    let value = data.value;
    if (data.hide && data.value == null) return null;
    if (value instanceof Date) value = Math.round(value.getTime() / 1000); // as unix seconds
    if (data.format.startsWith("D"))
      value = { lat: data.LAT, lon: data.LON, ...data.value };
    else value = convertTo(value, data.unit);
    let str = formatValue(value, data)
      .replaceAll(":", "\uA789") // modified colon
      .replaceAll("-", "\u2012") // figure dash
      .replaceAll(" ", "\u2007"); // figure space
    // .replace(/\.$/, "\u2008"); // punctuation space
    if (str.endsWith(".")) str = "\u2008" + str.slice(0, -1);
    let cls = str.length > 8 ? "small" : str.length > 6 ? "medium" : "big";
    cls += data.format.startsWith("D") ? " mono" : "";
    if (data.validity && !data.VALID) cls += " error invalid";

    const useThresholds = ["0.00", "180", "360", "HH:MM"].includes(data.format);

    let style = "";
    if (useThresholds && isFinite(value)) {
      if (data.bar) {
        if (data.symmetric) {
          let p = (100 * (value - data.lower)) / (data.upper - data.lower);
          let a = clamp(0, p, 50);
          let b = clamp(50, p, 100);
          let c = p > 50 ? "lightgreen" : "coral";
          style = `background: linear-gradient(to right, transparent ${a}%, ${c} ${a}%, ${c} ${b}%, transparent ${b}%);`;
        } else {
          let p = clamp(
            0,
            (100 * (value - data.lower)) / (data.upper - data.lower),
            100,
          );
          let c = data.barColor;
          let d = data.upper > data.lower ? "to right" : "to left";
          if (data.vertical)
            d = data.upper > data.lower ? "to top" : "to bottom";
          style = `background: linear-gradient(${d}, ${c} ${p}%, transparent ${p}%);`;
        }
      } else {
        cls += value < data.lower || value > data.upper ? " warning" : "";
      }
    }

    return `<div class="widgetData ${cls}" style="${style}">${str}</div>`;
  },
};

omniwidget.parameters = {
  value: true,
  formatter: false,
  format: {
    type: "SELECT",
    description: "type of value, how to format",
    list: ["0.00", "180", "360", "HH:MM", "time", "DD", "DDM", "DMS"],
    default: "0.00",
  },
  formatStr: {
    type: "STRING",
    description: formatStrDescription,
    default: "##.#",
    condition: [{ format: "0.00" }, { format: "180" }, { format: "360" }],
  },
  seconds: {
    type: "BOOLEAN",
    description: "show seconds",
    default: false,
    condition: [{ format: "HH:MM" }, { format: "time" }],
  },
  utc: {
    type: "BOOLEAN",
    description: "time in UTC",
    default: false,
    condition: [{ format: "HH:MM" }, { format: "time" }],
  },
  lower: {
    type: "FLOAT",
    default: -99999,
    description: "lower warning threshold",
    condition: [
      { format: "0.00" },
      { format: "180" },
      { format: "360" },
      { format: "HH:MM" },
    ],
  },
  upper: {
    type: "FLOAT",
    default: +99999,
    description: "upper warning threshold",
    condition: [
      { format: "0.00" },
      { format: "180" },
      { format: "360" },
      { format: "HH:MM" },
    ],
  },
  percent: {
    type: "BOOLEAN",
    default: false,
    description: "show value as percent of thresholds",
    condition: [{ format: "0.00" }],
  },
  bar: {
    type: "BOOLEAN",
    default: false,
    description: "visualize value relative to thresholds as color bar",
    condition: [
      { format: "0.00" },
      { format: "180" },
      { format: "360" },
      { format: "HH:MM" },
    ],
  },
  vertical: {
    type: "BOOLEAN",
    default: false,
    description: "colorbar vertical, fill from bottom up",
    condition: [{ bar: true }],
  },
  symmetric: {
    type: "BOOLEAN",
    default: false,
    description: "color bar symmetric around center in R/G colors",
    condition: [{ bar: true }],
  },
  barColor: {
    type: "COLOR",
    default: "lightblue",
    description: "color of bar",
    condition: [{ bar: true, symmetric: false }],
  },
  validity: {
    type: "BOOLEAN",
    default: false,
    description: "show error if !gps.valid",
  },
  hide: {
    type: "BOOLEAN",
    default: false,
    description: "hide widget if value is not available",
  },
};

export function omniwidgetFactory() {
  return { widget: omniwidget, parameters: omniwidget.parameters };
}
