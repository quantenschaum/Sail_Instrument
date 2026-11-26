import { calcIntersections } from "./laylines.mjs";

const red = "red";
const green = "green";

export function layLinesOverlayWidget(api) {
  const LatLon = api.LatLon();
  const widget = {
    Opacity: 1,
    Laylinelength_nm: 10,
    Laylineoverlap: false,
    LaylineBoat: true,
    LaylineWP: true,

    name: "LayLines-Overlay",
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

  if (
    typeof props.LaylineBoat != "undefined" &&
    props.LaylineBoat == true &&
    intersections != null
  ) {
    let p1 = map.lonLatToPixel(
      intersections.Boat.BB.P1._lon,
      intersections.Boat.BB.P1._lat,
    );
    let p2 = map.lonLatToPixel(
      intersections.Boat.BB.P2._lon,
      intersections.Boat.BB.P2._lat,
    );
    drawLine(p1, p2, red);

    p1 = map.lonLatToPixel(
      intersections.Boat.SB.P1._lon,
      intersections.Boat.SB.P1._lat,
    );
    p2 = map.lonLatToPixel(
      intersections.Boat.SB.P2._lon,
      intersections.Boat.SB.P2._lat,
    );
    drawLine(p1, p2, green);
  }

  if (
    typeof props.LaylineWP != "undefined" &&
    props.LaylineWP == true &&
    intersections != null
  ) {
    let p1 = map.lonLatToPixel(
      intersections.WP.BB.P1._lon,
      intersections.WP.BB.P1._lat,
    );
    let p2 = map.lonLatToPixel(
      intersections.WP.BB.P2._lon,
      intersections.WP.BB.P2._lat,
    );
    drawLine(p1, p2, green);

    p1 = map.lonLatToPixel(
      intersections.WP.SB.P1._lon,
      intersections.WP.SB.P1._lat,
    );
    p2 = map.lonLatToPixel(
      intersections.WP.SB.P2._lon,
      intersections.WP.SB.P2._lat,
    );
    drawLine(p1, p2, red);
  }
  ctx.restore();
}
