import { log } from "./utils.mjs";
import { drawWindWidget } from "./sailInstrument.mjs";

export function sailInstrumentWidget() {
  const widget = {
    name: "SailInstrument",
    caption: "",
    unit: "",
    Hull: true,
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
      const { width, height } = bcr;
      canvas.width = width;
      canvas.height = height;
      log(width, height);
      const size = 300;
      const scale = Math.min(width, height) / size;
      ctx.translate(width / 2, height / 2);
      ctx.scale(scale, scale);

      ctx.globalAlpha *= data.Opacity ?? 1;

      drawWindWidget(ctx, data);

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
      condition: [{ DisplayData: true }],
    },
    Vmin: {
      type: "FLOAT",
      default: 0.2,
      list: [0, 5, 0.1],
      description: "min speed to show COG marker and tide arrow (kn)",
    },
  };
  return { widget, parameters };
}
