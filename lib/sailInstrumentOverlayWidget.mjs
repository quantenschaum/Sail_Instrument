import { degrees } from "./utils.mjs";
import { drawWindWidget } from "./windDrawing.mjs";

export function sailInstrumentOverlayWidget() {
  const widget = {
    // Editable Parameters
    Displaysize: 100,
    Opacity: 1,
    Widgetposition: "Boatposition",
    name: "Sail_Instrument_Overlay",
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
      VMIN: "nav.gps.sail_instrument.VMIN",
      VMC: "nav.gps.sail_instrument.VMC",
      VMG: "nav.gps.sail_instrument.VMG",
    },
    initFunction: function () {},
    finalizeFunction: function () {},
    renderCanvas: function (canvas, data, map) {
      //        log(data);
      const s = map.getScale();

      const ctx = map.getContext();
      ctx.save();

      if (data.Widgetposition == "Mapcenter") {
        const [w, h] = map.getDimensions();
        ctx.translate(w / 2, h / 2);
      } else if (data.Widgetposition == "Boatposition") {
        if (data?.POS?.lon == null || data?.POS?.lat == null) return;
        const [tx, ty] = map.lonLatToPixel(data.POS.lon, data.POS.lat);
        ctx.translate(tx, ty);
      }

      ctx.scale(s, s);
      ctx.scale(data.Displaysize / 100, data.Displaysize / 100);

      ctx.globalAlpha *= data.Opacity;
      if (data.NightInvert && data.nightMode)
        ctx.filter = "invert(100%) hue-rotate(180deg)";
      drawWindWidget(ctx, data, 0, -degrees(map.getRotation()));
      ctx.restore();
    },
  };
  const parameters = {
    Widgetposition: {
      type: "SELECT",
      list: ["Boatposition", "Mapcenter"],
      default: "Boatposition",
    },
    Displaysize: {
      type: "NUMBER",
      default: 100,
      description: "scale % of the overlay",
    },
    Opacity: {
      type: "NUMBER",
      default: 1,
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
    },
    HeadingBox: {
      type: "BOOLEAN",
      default: false,
      description: "show heading box",
    },
    NightInvert: {
      type: "BOOLEAN",
      default: false,
      description: "invert colors in night mode",
    },
    ApparentWind: {
      type: "BOOLEAN",
      default: false,
      description: "show apparent wind arrow",
    },
  };
  return { widget, parameters };
}
