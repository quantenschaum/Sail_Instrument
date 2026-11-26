import { animate } from "./inertia.mjs";
import { fixed, to360 } from "./utils.mjs";

export function linearCompassWidget() {
  const FONT = "roboto,droid sans,open sans,noto sans,arial,sans-serif";
  const widget = {
    name: "0LinearCompass",
    storeKeys: {
      BRG: "nav.wp.course",
      VAR: "nav.gps.sail_instrument.VAR",
    },
    initFunction: function () {},
    finalizeFunction: function () {},
    renderCanvas: function (canvas, data) {
      animate(canvas, data, (ctx, course) => {
        const w = canvas.width,
          h = canvas.height;
        const range = data.range;
        const dir = data.flip ? 1 : -1;
        const color = data.nightMode ? "#d00" : "black";
        const color2 = data.nightMode ? "#66f" : "#d00";
        let H = Math.min(h / 4, 30);
        let cx = w / 2,
          cy = h / 2 + (data.showValue ? 0 : H / 2);
        if (h < 80) {
          H = h / 2;
          cy = h - 2;
        }
        const px_per_deg = w / range;
        const alt = data.altTicks; // alternate ticks
        const step_deg =
          px_per_deg > 4 ? 1 : px_per_deg > 2 ? 5 : alt ? 15 : 10;
        const font =
          Math.min(H, 30) * Math.min(1, px_per_deg / 2) + "px " + FONT;

        ctx.save();
        ctx.clearRect(0, 0, w, h);
        ctx.beginPath();
        ctx.lineWidth = 2;
        ctx.strokeStyle = color;
        ctx.moveTo(0, cy);
        ctx.lineTo(w, cy);
        ctx.stroke();

        const a = Math.floor((course - range / 2) / step_deg) * step_deg; //first tick
        const o = a - (course - range / 2); // translation offset
        ctx.translate(cx + dir * o * px_per_deg, cy); // translate course to center

        ctx.lineWidth = 2;
        ctx.strokeStyle = color;
        ctx.font = font;
        ctx.fillStyle = color;
        for (let i = -30; i <= range + 30; i += step_deg) {
          const v = to360(i + a); // tick value
          const x = dir * (i * px_per_deg - cx); // tick position
          let y;
          if (alt) y = !(v % 45) ? 1 : !(v % 15) ? 0.8 : !(v % 5) ? 0.6 : 0.4;
          else y = !(v % 30) ? 1 : !(v % 10) ? 0.8 : !(v % 5) ? 0.6 : 0.4;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, -y * H);
          ctx.lineWidth = Math.max(1, 3 * y);
          ctx.stroke();
          if (!(v % (alt ? 45 : 30))) {
            let l = "" + v;
            if (data.letters) {
              if (v == 0) l = "N";
              if (v == 90) l = "E";
              if (v == 180) l = "S";
              if (v == 270) l = "W";
              if (v == 45) l = "NE";
              if (v == 135) l = "SE";
              if (v == 225) l = "SW";
              if (v == 315) l = "NW";
            }
            let tw = ctx.measureText(l).width;
            ctx.fillText(l, x - tw / 2, -H * 1.1);
          }
        }

        // bearing marker
        if (data.bearing && data.BRG != null) {
          const BRG = data.BRG - (data.magnetic ? (data.VAR ?? 0) : 0);
          ctx.beginPath();
          const x = dir * ((BRG - a) * px_per_deg - cx); // tick position
          ctx.moveTo(x, -H / 3);
          ctx.lineTo(x - H / 4, -H);
          ctx.lineTo(x + H / 4, -H);
          ctx.closePath();
          ctx.fillStyle = "blue";
          ctx.fill();
        }

        ctx.restore();
        ctx.save();

        ctx.translate(cx, cy);
        if (data.showValue) {
          ctx.font = font;
          ctx.fillStyle = color;
          const l = fixed(course, 0);
          const tw = ctx.measureText(l).width;
          ctx.fillText(l, -tw / 2, 1.9 * H);
        }

        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(0, -H);
        ctx.lineWidth = 2;
        ctx.strokeStyle = color2;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, -H / 3);
        ctx.lineTo(-H / 3, H);
        ctx.lineTo(H / 3, H);
        ctx.closePath();
        ctx.fillStyle = color2;
        ctx.fill();

        ctx.restore();
      });
    },
  };

  const parameters = {
    value: true,
    mass: { type: "FLOAT", default: 100 },
    friction: { type: "FLOAT", default: 0.2 },
    range: { type: "NUMBER", default: 180 },
    showValue: { type: "BOOLEAN", default: false },
    flip: { type: "BOOLEAN", default: false },
    altTicks: { type: "BOOLEAN", default: false },
    letters: { type: "BOOLEAN", default: true },
    bearing: { type: "BOOLEAN", default: true },
    magnetic: {
      type: "BOOLEAN",
      default: false,
      description: "convert bearing to magnetic",
    },
  };
  return { widget, parameters };
}
