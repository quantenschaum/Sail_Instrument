import { drawWindWidget } from "./windDrawing.mjs";

export function sailInstrumentWidget() {
  const widget = {
    name: "Sail_InstrumentWidget",
    caption: "",
    unit: "",
    storeKeys: {
      BRG: "nav.wp.course",
      POS: "nav.gps.position",
      HDT: "nav.gps.sail_instrument.HDTF",
      COG: "nav.gps.sail_instrument.COGF",
      SOG: "nav.gps.sail_instrument.SOGF",
      STW: "nav.gps.sail_instrument.STWF",
      CTW: "nav.gps.sail_instrument.CTWF",
      LAY: "nav.gps.sail_instrument.LAY",
      AWD: "nav.gps.sail_instrument.AWDF",
      AWS: "nav.gps.sail_instrument.AWSF",
      TWD: "nav.gps.sail_instrument.TWDF",
      TWDS: "nav.gps.sail_instrument.TWDS",
      TWS: "nav.gps.sail_instrument.TWSF",
      SET: "nav.gps.sail_instrument.SETF",
      DFT: "nav.gps.sail_instrument.DFTF",
      VMG: "nav.gps.sail_instrument.VMG",
      VMC: "nav.gps.sail_instrument.VMC",
      VMCA: "nav.gps.sail_instrument.VMCA",
      VMCB: "nav.gps.sail_instrument.VMCB",
      POLAR: "nav.gps.sail_instrument.POLAR",
      VMIN: "nav.gps.sail_instrument.VMIN",
    },
    initFunction: function () {},
    finalizeFunction: function () {},
    renderCanvas: function (canvas, data) {
      //console.log(data);
      const ctx = canvas.getContext("2d");
      ctx.save();
      // Set scale factor for all values
      canvas.style.height = "100%";
      canvas.style.width = "100%";
      canvas.style.aspectRatio = 1;
      const bcr = canvas.getBoundingClientRect();
      const w = bcr.width;
      const h = bcr.height;
      canvas.width = w;
      canvas.height = h;
      const size = 300;
      const f1 = w / size;
      const f2 = h / size;
      const f = Math.min(f1, f2);
      ctx.scale(f, f);
      ctx.translate(w / 2 / f, h / 2 / f);

      ctx.globalAlpha *= data.Opacity;

      // draw triangle symbolizing the boat
      ctx.beginPath();
      const radius = 100;
      ctx.moveTo(0, -0.75 * radius);
      ctx.lineTo(-0.3 * radius, 0.75 * radius);
      ctx.lineTo(+0.3 * radius, 0.75 * radius);
      ctx.closePath();
      ctx.fillStyle = "gray";
      ctx.lineWidth = 0.01 * radius;
      ctx.strokeStyle = "black";
      ctx.fill();
      ctx.stroke();

      drawWindWidget(ctx, data, -data.HDT);

      ctx.restore();
    },
  };
  const parameters = {
    WaterTrack: {
      type: "BOOLEAN",
      default: false,
      description: "show water track marker",
    },
    HeadingBox: {
      type: "BOOLEAN",
      default: true,
      description: "show heading box",
    },
    DisplayData: {
      type: "BOOLEAN",
      default: true,
      description: "show data in corners",
    },
    DataCircular: {
      type: "BOOLEAN",
      default: false,
      description: "show data on circle",
    },
  };
  return { widget, parameters };
}
