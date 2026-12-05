import { degrees, log, radians } from "./utils.mjs";
import { drawWindWidget } from "./sailInstrument.mjs";

export function sailInstrumentOverlay() {
  const widget = {
    name: "SailInstrumentOverlay",
    type: "map",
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
      VMCA: "nav.gps.sail_instrument.VMCA",
      VMCB: "nav.gps.sail_instrument.VMCB",
      POLAR: "nav.gps.sail_instrument.POLAR",
      VMC: "nav.gps.sail_instrument.VMC",
      VMG: "nav.gps.sail_instrument.VMG",
    },
    initFunction: function () {},
    finalizeFunction: function () {},
    renderCanvas: function (canvas, data, context) {
      // log(data, context);
      if (data?.POS?.lon == null || data?.POS?.lat == null || data.HDT == null)
        return;
      const scale = data.Scale * context.getScale();
      const ctx = context.getContext();
      ctx.save();
      const [tx, ty] = context.lonLatToPixel(data.POS.lon, data.POS.lat);
      ctx.translate(tx, ty);
      ctx.rotate(radians(data.HDT));
      ctx.scale(scale, scale);
      ctx.globalAlpha = data.Opacity;
      drawWindWidget(ctx, {
        ...data,
        textrotation: -data.HDT - degrees(context.getRotation()),
      });

      ctx.restore();
    },
  };
  const parameters = {
    Scale: {
      type: "FLOAT",
      default: 1,
      list: [0.1, 10, 0.1],
      description: "scale factor for the overlay",
    },
    Opacity: {
      type: "FLOAT",
      default: 1,
      list: [0, 1, 0.1],
      description: "opacity of the overlay",
    },
    Rings: {
      type: "BOOLEAN",
      default: false,
      description: "show compass rings with markers",
    },
    WaterTrack: {
      type: "BOOLEAN",
      default: false,
      description: "show water track marker",
      condition: [{ Rings: true }],
    },
    HeadingBox: {
      type: "BOOLEAN",
      default: false,
      description: "show heading box",
      condition: [{ Rings: true }],
    },
    ApparentWind: {
      type: "BOOLEAN",
      default: false,
      description: "show apparent wind arrow",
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
