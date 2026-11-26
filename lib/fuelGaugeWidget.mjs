import { fixed } from "./utils.mjs";

const FONT = "roboto,droid sans,open sans,noto sans,arial,sans-serif";

export function fuelGaugeWidget() {
  const widget = {
    name: "0FuelGauge",
    caption: "Fuel",
    initFunction: function () {},
    finalizeFunction: function () {},
    renderCanvas: function (canvas, data) {
      //      console.log(data);
      canvas.style.height = "100%";
      canvas.style.width = "100%";
      const ctx = canvas.getContext("2d");
      const bcr = canvas.getBoundingClientRect();
      //      console.log(bcr);
      const w = bcr.width;
      const h = bcr.height;
      canvas.width = w;
      canvas.height = h;

      let p, v;
      let m = data.maxValue;
      if (data.relative) {
        p = data.value * (data.percent ? 1 / 100 : 1);
        v = p * m;
      } else {
        v = data.value;
        p = v / m;
      }

      const b = 5;
      const H = (h - 2 * b) * Math.max(0, Math.min(1, p));

      ctx.fillStyle = data.color;
      ctx.strokeStyle = "black";
      ctx.lineWidth = 2;
      ctx.fillRect(b, h - b, w - 2 * b, -H);
      ctx.strokeRect(b, b, w - 2 * b, h - 2 * b);

      let fs = 30 * Math.min(Math.min(w / 200, h / 60), 1);
      ctx.font = fs + "px " + FONT;
      ctx.fillStyle = "black";
      let l =
        fixed(p * 100, 0) +
        "% " +
        data.formatter(v, ...data.formatterParameters) +
        (data.unit ?? "");
      let tw = ctx.measureText(l).width;
      ctx.fillText(l, w / 2 - tw / 2, h / 2 + fs / 2);
    },
  };
  const parameters = {
    value: true,
    formatter: true,
    formatterParameters: true,
    color: { type: "COLOR", default: "#8888ff" },
    maxValue: { type: "FLOAT", default: 1 },
    relative: { type: "BOOLEAN", default: false },
    percent: { type: "BOOLEAN", default: false },
  };
  return { widget, parameters };
}
