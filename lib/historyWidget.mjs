import { clamp, to180, to360, knots, log } from "./utils.mjs";

const FONT = "roboto,droid sans,open sans,noto sans,arial,sans-serif";
const red = "#f00";
const green = "#0f0";
const blue = "#00f";

export function historyPlotWidget(historyStore) {
  const widget = {
    name: "WindPlot",
    caption: "TWD",
    unit: "°",
    history: 600,
    range: 20,
    aspect: 1,
    quantity: "TWD",
    storeKeys: {
      TIME: "nav.gps.rtime",
      COG: "nav.gps.course",
      SOG: "nav.gps.speed",
      HDT: "nav.gps.sail_instrument.HDT",
      STW: "nav.gps.sail_instrument.STW",
      AWA: "nav.gps.sail_instrument.AWA",
      AWS: "nav.gps.sail_instrument.AWS",
      TWA: "nav.gps.sail_instrument.TWA",
      TWD: "nav.gps.sail_instrument.TWD",
      TWS: "nav.gps.sail_instrument.TWS",
      AWAF: "nav.gps.sail_instrument.AWAF",
      AWSF: "nav.gps.sail_instrument.AWSF",
      TWAF: "nav.gps.sail_instrument.TWAF",
      TWDF: "nav.gps.sail_instrument.TWDF",
      TWSF: "nav.gps.sail_instrument.TWSF",
      SET: "nav.gps.sail_instrument.SET",
      DFT: "nav.gps.sail_instrument.DFT",
      SETF: "nav.gps.sail_instrument.SETF",
      DFTF: "nav.gps.sail_instrument.DFTF",
      HEL: "nav.gps.sail_instrument.HEL",
      DBS: "nav.gps.sail_instrument.DBS",
      DBT: "nav.gps.sail_instrument.DBT",
      DBK: "nav.gps.sail_instrument.DBK",
      VMG: "nav.gps.sail_instrument.VMG",
      VMC: "nav.gps.sail_instrument.VMC",
      TME: "nav.gps.sail_instrument.TME",
    },
    translateFunction: (props) => {
      //        console.log(props);
      const units = {
        TWD: "°",
        TWS: "kn",
        TWA: "°",
        AWA: "°",
        AWS: "kn",
        COG: "°",
        SOG: "kn",
        HDT: "°",
        STW: "°",
        HEL: "°",
        DBS: "m",
        twa: "",
        VMG: "kn",
        VMC: "kn",
        SET: "°",
        DFT: "kn",
      };
      return {
        ...props,
        caption: props.quantity,
        unit: units[props.quantity],
      };
    },
    // initFunction: function () {      log("init");    },
    // finalizeFunction: function () {      log("finalize");    },
    renderCanvas: function (canvas, data) {
      // log(data);
      if (data.TIME == null) return;
      const time = data.TIME.valueOf() / 1000;
      const tmax = data.history;
      const n = 5;

      const ctx = canvas.getContext("2d");
      ctx.save();
      canvas.style.height = "100%";
      canvas.style.width = "100%";
      if (data.aspect > 0) canvas.style.aspectRatio = 1 / data.aspect;
      const bcr = canvas.getBoundingClientRect();
      const { width, height } = bcr;
      canvas.width = width;
      canvas.height = height;

      const q = data.quantity;
      const v = data[q.toUpperCase()];
      const valid = typeof v == "number" && isFinite(v);
      //      console.log(data.quantity,v);
      if (!valid) return;

      historyStore.add(data);
      const history = historyStore.get();

      function maxrange(name, c) {
        let min = data[name];
        let max = min;
        if (c != null) min = max = 0;
        for (const d of history) {
          const v = c != null ? to180(d[name] - c) : d[name];
          if (v) {
            min = Math.min(min, v);
            max = Math.max(max, v);
          }
        }
        return Math.ceil(Math.max(1, max - min));
      }

      const night = data.nightMode;
      const r = data.range;
      let xtick = (x) => x.toFixed(1).replace(".0", "");
      let c0 = (d) => (d.AWA < 0 ? red : d.AWA > 0 ? green : blue);
      let c1 = () => (night ? "#ded714" : blue);
      let v0, c, m;
      let v1 = false;
      let tackPlot = false;

      if (data.quantity == "AWA") {
        c = Math.round(data.AWAF);
        m = r > 0 ? r : maxrange(q, c);
        xtick = (x) => to180(x).toFixed(1).replace(".0", "");
        v0 = (d) => to180(d.AWA - c) / m;
        v1 = (d) => to180(d.AWAF - c) / m;
      } else if (data.quantity == "AWS") {
        c = r > 0 ? r / 2 : Math.round(knots(data.AWSF) * 10) / 10;
        m = c;
        v0 = (d) => (knots(d.AWS) - c) / m;
        v1 = (d) => (knots(d.AWSF) - c) / m;
        c0 = () => "gray";
      } else if (data.quantity == "TWA") {
        c = Math.round(data.TWAF);
        m = r > 0 ? r : maxrange(q, c);
        xtick = (x) => to180(x).toFixed(1).replace(".0", "");
        v0 = (d) => to180(d.TWA - c) / m;
        v1 = (d) => to180(d.TWAF - c) / m;
      } else if (data.quantity == "twa") {
        tackPlot = true;
        c = 0;
        m = 2;
        xtick = () => "";
        v0 = (d) => (to180(d.TWA) > 0 ? +1 : -1) / m;
        v1 = () => 0;
        c1 = (d) =>
          Math.abs(d.TWA) < 70
            ? blue
            : Math.abs(d.TWA) < 130
              ? "#06c4d1"
              : "#ded714";
      } else if (data.quantity == "TWD") {
        c = Math.round(data.TWDF);
        m = r > 0 ? r : maxrange(q, c);
        xtick = (x) => to360(x).toFixed(1).replace(".0", "");
        v0 = (d) => to180(d.TWD - c) / m;
        v1 = (d) => to180(d.TWDF - c) / m;
      } else if (data.quantity == "TWS") {
        c = r > 0 ? r / 2 : Math.round(knots(data.TWSF) * 10) / 10;
        m = c;
        v0 = (d) => (knots(d.TWS) - c) / m;
        v1 = (d) => (knots(d.TWSF) - c) / m;
        c0 = () => "gray";
      } else if (data.quantity == "SET") {
        c = Math.round(data.SETF);
        m = r > 0 ? r : maxrange(q, c);
        xtick = (x) => to360(x).toFixed(1).replace(".0", "");
        v0 = (d) => to180(d.SET - c) / m;
        v1 = (d) => to180(d.SETF - c) / m;
        c0 = () => "gray";
      } else if (data.quantity == "DFT") {
        c = r > 0 ? r / 2 : Math.round(knots(data.DFTF) * 10) / 10;
        m = c;
        v0 = (d) => (knots(d.DFT) - c) / m;
        v1 = (d) => (knots(d.DFTF) - c) / m;
        c0 = () => "gray";
      } else if (data.quantity == "COG") {
        c = Math.round(data.COG);
        m = r > 0 ? r : maxrange(q, c);
        xtick = (x) => to360(x).toFixed(1).replace(".0", "");
        v0 = (d) => to180(d.COG - c) / m;
        c0 = () => blue;
      } else if (data.quantity == "SOG") {
        c = Math.round(knots(data.SOG) * 10) / 10;
        m = c;
        v0 = (d) => (knots(d.SOG) - c) / m;
        c0 = () => "gray";
      } else if (data.quantity == "VMG") {
        c = Math.round(knots(data.VMG) * 10) / 10;
        m = c;
        v0 = (d) => (knots(d.VMG) - c) / m;
        c0 = () => "gray";
      } else if (data.quantity == "VMC") {
        c = Math.round(knots(data.VMC) * 10) / 10;
        m = c;
        v0 = (d) => (knots(d.VMC) - c) / m;
        c0 = () => "gray";
      } else if (data.quantity == "HDT") {
        c = Math.round(data.HDT);
        m = r > 0 ? r : maxrange(q, c);
        xtick = (x) => to360(x).toFixed(1).replace(".0", "");
        v0 = (d) => to180(d.HDT - c) / m;
        c0 = () => blue;
      } else if (data.quantity == "STW") {
        c = r > 0 ? r / 2 : Math.round(knots(data.STW) * 10) / 10;
        m = c;
        v0 = (d) => (knots(d.STW) - c) / m;
        c0 = () => "gray";
      } else if (data.quantity == "HEL") {
        c = 0;
        m = r > 0 ? r : maxrange(q);
        v0 = (d) => d.HEL / m;
        c0 = () => blue;
      } else if (data.quantity == "DBS") {
        c = r > 0 ? r / 2 : Math.round(data.DBS * 10) / 10;
        m = c;
        v0 = (d) => (d.DBS - c) / m;
        c0 = () => blue;
      }

      //      console.log(q,data[q],r,c,m);

      const f = 20;
      const labelOffset = -1 * f;
      const x0 = 0;
      const x1 = width;
      const xc = (x0 + x1) / 2;
      const dx = x1 - x0;
      const y0 = 0;
      const y1 = height;
      const dy = y1 - y0;

      ctx.beginPath();
      ctx.moveTo(xc, y0);
      ctx.lineTo(xc, y1);
      ctx.moveTo(xc - dx / 4, y0);
      ctx.lineTo(xc - dx / 4, y1);
      ctx.moveTo(xc + dx / 4, y0);
      ctx.lineTo(xc + dx / 4, y1);
      ctx.lineWidth = 1;
      ctx.strokeStyle = "gray";
      const d = dy / n;
      ctx.textAlign = "left";
      for (let i = 1; i <= n; i++) {
        ctx.moveTo(x0, y0 + i * d);
        ctx.lineTo(x1, y0 + i * d);
      }
      ctx.stroke();

      function line(val, col, width, dash = [], split = false) {
        if (!val) return;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        let p = null;
        let c = "";
        ctx.beginPath();
        let t0 = 0;
        for (const d of history) {
          const t = Math.max(0, time - d.TME);
          if (t > tmax) continue;
          const dt = Math.abs(t - t0);
          t0 = t;
          const gap = dt > 10;
          const x = xc + (val(d) * dx) / 2;
          const y = y0 + (t * dy) / tmax;
          const s = col(d);
          if (c != s || p == null || gap) {
            if ((split || gap) && p != null) {
              p = null;
              continue;
            }
            if (p == null) p = [x, y];
            ctx.stroke();
            ctx.beginPath();
            ctx.strokeStyle = c = s;
            ctx.moveTo(clamp(x0, p[0], x1), p[1]);
          }
          ctx.lineTo(clamp(x0, x, x1), y);
          p = [x, y];
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (tackPlot) {
        line(v0, c0, 5, [], true);
        line(v1, c1, 15);
      } else {
        line(v0, c0, 2);
        line(v1, c1, 3, [8, 2]);
      }

      if (width > 150) {
        ctx.fillStyle = "black";
        ctx.textAlign = "center";
        ctx.font = "bold " + f.toFixed(0) + "px " + FONT;
        ctx.fillText(xtick(c), xc, y0 - labelOffset);
        ctx.font = f.toFixed(0) + "px " + FONT;
        // ctx.fillText(xtick(c - m / 1), x0, y0 - labelOffset);
        // ctx.fillText(xtick(c + m / 1), x1, y0 - labelOffset);
        ctx.fillText(xtick(c - m / 2), xc - dx / 4, y0 - labelOffset);
        ctx.fillText(xtick(c + m / 2), xc + dx / 4, y0 - labelOffset);
        ctx.textAlign = "left";
        for (let i = 1; i <= n; i++) {
          ctx.fillText(
            ((i * tmax) / 60 / n).toFixed(1).replace(".0", ""),
            x0 + 3,
            y0 + (i * dy) / n - 5,
          );
        }
      }

      ctx.restore();
    },
  };
  const parameters = {
    caption: false,
    unit: false,
    quantity: {
      type: "SELECT",
      list: [
        "TWD",
        "TWS",
        "TWA",
        "AWA",
        "AWS",
        "COG",
        "SOG",
        "HDT",
        "STW",
        "HEL",
        "DBS",
        "twa",
        "VMG",
        "VMC",
        "SET",
        "DFT",
      ],
      default: "TWD",
    },
    history: {
      type: "NUMBER",
      default: 600,
      description: "time range (s)",
      list: [0, 3600],
    },
    range: {
      type: "FLOAT",
      default: 0,
      description: "values range, ust this range if >0",
      list: [0, 1000],
    },
    aspect: {
      type: "FLOAT",
      default: 0,
      description: "aspect ratio for chart page",
      list: [0, 10, 0.1],
    },
  };
  return { widget, parameters };
}
