import { calcIntersections } from "./laylines.mjs";

const red = "red";
const green = "green";

export function laylinesOverlay(api) {
  const LatLon = api.LatLon();
  const widget = {
    name: "LayLinesOverlay",
    type: "map",
    storeKeys: {
      WP: "nav.wp.position",
      POS: "nav.gps.position",
      LLS: "nav.gps.sail_instrument.LLS",
      LLP: "nav.gps.sail_instrument.LLP",
      TWD: "nav.gps.sail_instrument.TWD",
    },
    initFunction: function () {},
    finalizeFunction: function () {},
    renderCanvas: function (canvas, data, map) {
      if (data.POS == null || data.POS.lon == null || data.POS.lat == null)
        return;
      const ctx = map.getContext();
      try {
        ctx.save();
        ctx.globalAlpha = data.Opacity;
        const intersections = calcIntersections(LatLon, data);
        if (intersections == null) return;
        drawMapLaylines(map, ctx, intersections, data);
      } finally {
        ctx.restore();
      }
    },
  };

  const parameters = {
    Opacity: {
      type: "NUMBER",
      default: 1,
    },
    Laylinelength_nm: {
      type: "NUMBER",
      default: 10,
    },
    Laylineoverlap: {
      type: "BOOLEAN",
      default: false,
    },
    LaylineBoat: {
      type: "BOOLEAN",
      default: true,
    },
    LaylineWP: {
      type: "BOOLEAN",
      default: true,
    },
  };

  return { widget, parameters };
}

function drawMapLaylines(map, ctx, intersections, props) {
  ctx.save();
  const scale = map.getScale();

  function drawLine(p1, p2, color) {
    ctx.beginPath();
    ctx.moveTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.lineWidth = scale * 2;
    ctx.strokeStyle = color;
    ctx.setLineDash([scale * 8, scale * 6]);
    ctx.stroke();
  }

  function topx(p) {
    return map.lonLatToPixel(p._lon, p._lat);
  }

  if (props.LaylineBoat == true && intersections != null) {
    const { BB, SB } = intersections.Boat;
    drawLine(topx(BB.P1), topx(BB.P2), red);
    drawLine(topx(SB.P1), topx(SB.P2), green);
  }

  if (props.LaylineWP == true && intersections != null) {
    const { BB, SB } = intersections.WP;
    drawLine(topx(BB.P1), topx(BB.P2), green);
    drawLine(topx(SB.P1), topx(SB.P2), red);
  }

  ctx.restore();
}
