import { animate } from "./inertia.mjs";
import { fixed, radians } from "./utils.mjs";

export function roundCompass2Widget() {
  const FONT = "roboto,droid sans,open sans,noto sans,arial,sans-serif";
  const widget = {
    name: "0RoundCompass2",
    storeKeys: {
      BRG: "nav.wp.course",
      VAR: "nav.gps.sail_instrument.VAR",
    },
    initFunction: function () {},
    finalizeFunction: function () {},
    renderCanvas: function (canvas, data) {
      canvas.style.height = "100%";
      animate(canvas, data, (ctx, course) => {
        const w = canvas.width,
          h = canvas.height;
        const color1 = data.nightMode ? "#d00" : "black";
        const color2 = data.nightMode ? "#66f" : "#d00";
        const half = data.half || h < 300 || h / w < 0.5;
        const cx = w / 2,
          cy = half ? h : h / 2,
          R = Math.min(cx, cy);
        const step_deg = 5;
        const F = (20 * R) / 300;
        ctx.font = F + "px " + FONT;

        ctx.save();
        ctx.clearRect(0, 0, w, h);
        ctx.translate(cx, cy);
        ctx.strokeStyle = color1;
        ctx.fillStyle = color1;
        ctx.save();

        // tick marks
        ctx.rotate(-radians(course));
        for (let v = 0; v < 360; v += step_deg) {
          ctx.beginPath();
          const s = !(v % 10) ? 1 : 0.6;
          ctx.moveTo(0, -0.75 * R);
          ctx.lineTo(0, (-0.75 - 0.1 * s) * R);
          ctx.lineWidth = Math.max(1, 3 * s * Math.min(1, R / 150));
          ctx.stroke();
          if (!(v % 10)) {
            let l = "" + v;
            let tw = ctx.measureText(l).width;
            ctx.fillText(l, -tw / 2, -0.95 * R + F);
          }
          ctx.rotate(radians(step_deg));
        }

        // target course marker
        if (data.bearing && data.BRG != null) {
          const BRG = data.BRG - (data.magnetic ? (data.VAR ?? 0) : 0);
          ctx.rotate(radians(BRG));
          ctx.beginPath();
          ctx.moveTo(0, -0.83 * R);
          ctx.lineTo(0, -0.75 * R);
          ctx.strokeStyle = "blue";
          ctx.lineWidth = F / 10;
          ctx.stroke();
        }

        // inner circle
        ctx.beginPath();
        ctx.arc(0, 0, 0.75 * R, 0, 2 * Math.PI);
        ctx.fillStyle = "black";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, 0, 0.54 * R, 0, 2 * Math.PI);
        ctx.strokeStyle = color1;
        ctx.lineWidth = 2;
        ctx.fillStyle = data.nightMode ? "black" : "white";
        ctx.fill();

        ctx.restore();
        ctx.save();
        ctx.fillStyle = data.nightMode ? color2 : "white";
        ctx.strokeStyle = data.nightMode ? color2 : "white";
        ctx.rotate(-radians(36 * (course % 10)));
        const G = 1.2 * F;
        ctx.font = G + "px " + FONT;
        for (let v = 0; v < 100; v++) {
          ctx.beginPath();
          const s = !(v % 10) ? 1 : !(v % 5) ? 0.8 : 0.6;
          ctx.moveTo(0, -0.75 * R);
          ctx.lineTo(0, (-0.73 + 0.08 * s) * R);
          ctx.lineWidth = Math.max(1, 3 * s * Math.min(1, R / 150));
          ctx.stroke();
          if (!(v % 10)) {
            let l = "" + v / 10;
            let tw = ctx.measureText(l).width;
            ctx.fillText(l, -tw / 2, -0.65 * R + G);
          }
          ctx.rotate(radians(3.6));
        }

        ctx.restore();
        // outer ring
        ctx.strokeStyle = color1;
        ctx.beginPath();
        ctx.arc(0, 0, 0.95 * R, 0, 2 * Math.PI);
        ctx.lineWidth = 2;
        ctx.stroke();
        // marker
        ctx.beginPath();
        ctx.moveTo(0, -0.95 * R);
        ctx.lineTo(0, -0.55 * R);
        ctx.strokeStyle = color2;
        ctx.lineWidth = F / 8;
        ctx.stroke();
        // value at center
        if (data.showValue) {
          let l = fixed(course, 1).padStart(3, "0");
          ctx.font = 4 * F + "px " + FONT;
          let tw = ctx.measureText(l).width;
          ctx.fillStyle = color1;
          ctx.fillText(l, -tw / 2, (half ? -0.15 * R : 0) + 1.5 * F);
        }
        ctx.restore();
      });
    },
  };

  const parameters = {
    value: true,
    mass: { type: "FLOAT", default: 300 },
    friction: { type: "FLOAT", default: 0.2 },
    showValue: { type: "BOOLEAN", default: false },
    half: { type: "BOOLEAN", default: false },
    bearing: { type: "BOOLEAN", default: true },
    magnetic: {
      type: "BOOLEAN",
      default: false,
      description: "convert bearing to magnetic",
    },
  };
  return { widget, parameters };
}
