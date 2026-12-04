import { to360 } from "./utils.mjs";
import { GREEN, RED } from "./color.mjs";

export function calcIntersections(LatLon, props) {
  const POS = new LatLon(props.POS.lat, props.POS.lon);
  if (!props.WP) return;

  const WP = new LatLon(props.WP.lat, props.WP.lon);
  const is_SB = LatLon.intersection(POS, props.LLS, WP, to360(props.LLP + 180));
  const is_BB = LatLon.intersection(POS, props.LLP, WP, to360(props.LLS + 180));

  function calcEndpoint(intersection, pos) {
    const dist = pos.rhumbDistanceTo(intersection);
    const maxLength = props.Laylinelength_nm * 1852;
    if (dist / 1000 > 20000) return null;

    const endpoint =
      dist > maxLength || (dist < maxLength && props.Laylineoverlap)
        ? pos.rhumbDestinationPoint(maxLength, pos.rhumbBearingTo(intersection))
        : intersection;
    return { pos: endpoint, dist };
  }

  let is_BB_boat, is_BB_WP, is_SB_boat, is_SB_WP;
  if (is_BB) {
    is_BB_boat = calcEndpoint(is_BB, POS);
    is_BB_WP = calcEndpoint(is_BB, WP);
  }
  if (is_SB) {
    is_SB_boat = calcEndpoint(is_SB, POS);
    is_SB_WP = calcEndpoint(is_SB, WP);
  }

  if (is_SB_boat && is_SB_WP && is_BB_boat && is_BB_WP) {
    return {
      Boat: {
        SB: {
          P1: POS,
          P2: is_SB_boat.pos,
          dist: is_SB_boat.dist,
          color: GREEN,
        },
        BB: {
          P1: POS,
          P2: is_BB_boat.pos,
          dist: is_BB_boat.dist,
          color: RED,
        },
      },
      WP: {
        SB: {
          P1: WP,
          P2: is_SB_WP.pos,
          dist: is_SB_WP.dist,
          color: RED,
        },
        BB: {
          P1: WP,
          P2: is_BB_WP.pos,
          dist: is_BB_WP.dist,
          color: GREEN,
        },
      },
    };
  }
}
