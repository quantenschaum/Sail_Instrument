import { animate } from "./inertia.mjs";
import { fixed, radians } from "./utils.mjs";

export function roundCompassWidget() {
  const FONT = "roboto,droid sans,open sans,noto sans,arial,sans-serif";
  const widget = {
    name: "0RoundCompass",
    storeKeys: {
      BRG: "nav.wp.course",
      VAR: "nav.gps.sail_instrument.VAR",
    },
    initFunction: function () {},
    finalizeFunction: function () {},
    renderCanvas: function (canvas, data) {
      canvas.style.height = "100%";
      canvas.style.width = "100%";
      animate(canvas, data, (ctx, course) => {
        const w = canvas.width;
        const h = canvas.height;
        const color1 = data.nightMode ? "#d00" : "black";
        const color2 = data.nightMode ? "#66f" : "#d00";
        const half = data.half || h < 300 || h / w < 0.5;
        const cx = w / 2,
          cy = half ? h : h / 2,
          R = Math.min(cx, cy);
        const alt = data.altTicks; // alternate ticks
        const step_deg = R > 300 ? 1 : R > 150 ? 5 : alt ? 15 : 10;
        const F = (40 * R) / 300;
        ctx.font = F + "px " + FONT;

        ctx.save();
        ctx.clearRect(0, 0, w, h);
        ctx.translate(cx, cy);
        ctx.save();
        ctx.strokeStyle = color1;
        ctx.fillStyle = color1;

        // tick marks
        ctx.rotate(-radians(course));
        for (let v = 0; v < 360; v += step_deg) {
          ctx.beginPath();
          let s; // tick length
          if (alt) s = !(v % 45) ? 1 : !(v % 15) ? 0.8 : !(v % 5) ? 0.6 : 0.4;
          else s = !(v % 30) ? 1 : !(v % 10) ? 0.8 : !(v % 5) ? 0.6 : 0.4;
          ctx.moveTo(0, -0.95 * R);
          ctx.lineTo(0, (-0.95 + 0.12 * s) * R);
          ctx.lineWidth = Math.max(1, 4 * s * Math.min(1, R / 150));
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
            ctx.fillText(l, -tw / 2, -0.85 * R + F);
          }
          ctx.rotate(radians(step_deg));
        }

        // target course marker
        if (data.bearing && data.BRG != null) {
          const BRG = data.BRG - (data.magnetic ? (data.VAR ?? 0) : 0);
          ctx.rotate(radians(BRG));
          ctx.beginPath();
          ctx.moveTo(0, -0.9 * R);
          ctx.lineTo(-0.02 * R, -0.85 * R);
          ctx.lineTo(0.02 * R, -0.85 * R);
          ctx.closePath();
          ctx.fillStyle = "blue";
          ctx.fill();
        }

        ctx.restore();
        // outer ring
        ctx.beginPath();
        ctx.arc(0, 0, 0.95 * R, 0, 2 * Math.PI);
        ctx.strokeStyle = color1;
        ctx.lineWidth = 2;
        ctx.stroke();
        // marker
        ctx.beginPath();
        ctx.moveTo(0, -0.91 * R);
        ctx.lineTo(-0.03 * R, -0.99 * R);
        ctx.lineTo(0.03 * R, -0.99 * R);
        ctx.closePath();
        ctx.fillStyle = color2;
        ctx.fill();
        // value at center
        if (data.showValue) {
          let l = fixed(course, 0).padStart(3, "0");
          ctx.font = 2 * F + "px " + FONT;
          let tw = ctx.measureText(l).width;
          ctx.fillStyle = color1;
          ctx.fillText(l, -tw / 2, (half ? -0.3 * R : 0) + 0.7 * F);
        }
        ctx.restore();
      });
    },
  };

  const parameters = {
    value: true,
    mass: { type: "FLOAT", default: 100 },
    friction: { type: "FLOAT", default: 0.2 },
    showValue: { type: "BOOLEAN", default: false },
    half: { type: "BOOLEAN", default: false },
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
