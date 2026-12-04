import { formatHHMM } from "./formatter.mjs";
import { calcIntersections } from "./laylines.mjs";
import { to180 } from "./utils.mjs";

export function laylinesWidget(api) {
  const LatLon = api.LatLon();
  const widget = {
    name: "time/distance to WP",
    unit: "nm",
    caption: "TTW",
    storeKeys: {
      WP: "nav.wp.position",
      POS: "nav.gps.position",
      TWA: "nav.gps.sail_instrument.TWA",
      VMC: "nav.gps.sail_instrument.VMC",
      LLS: "nav.gps.sail_instrument.LLS",
      LLP: "nav.gps.sail_instrument.LLP",
      LLSV: "nav.gps.sail_instrument.LLSV",
      LLPV: "nav.gps.sail_instrument.LLPV",
    },
    formatter: api.formatter.formatDistance,
    formatterParameters: ["nm"],
    translateFunction: (props) => {
      let suffix = "";
      if (props.tack == "current") {
        suffix = to180(props.TWA) > 0 ? "-S" : "-P";
      }
      if (props.tack == "opposite") {
        suffix = to180(props.TWA) < 0 ? "-S" : "-P";
      }
      return {
        ...props,
        caption: (props.type == "time" ? "TTW" : "DTW") + suffix,
        unit:
          props.type == "time"
            ? ""
            : props.formatterParameters instanceof Array &&
                props.formatterParameters.length > 0
              ? props.formatterParameters[0]
              : props.unit,
      };
    },
    renderHtml: function (data) {
      // console.log(data);
      let val;
      try {
        let stb = to180(data.TWA) > 0;
        let is = calcIntersections(LatLon, data);
        // console.log(is);
        let direct;
        let dist_c, dist_o, dist_t;
        let time_c, time_o, time_t;
        if (!is) {
          // use direct distance and VMC
          direct = true;
          const WP = new LatLon(data.WP.lat, data.WP.lon);
          const POS = new LatLon(data.POS.lat, data.POS.lon);
          dist_c = POS.rhumbDistanceTo(WP);
          dist_o = dist_c;
          dist_t = dist_c;
          time_c = dist_c / data.VMC;
          time_o = time_c;
          time_t = time_c;
        } else {
          // distance on laylines with current speed and estimated speed on opposite tack
          direct = false;
          dist_c = (stb ? is.Boat.SB : is.Boat.BB).dist; // current tack
          dist_o = (stb ? is.Boat.BB : is.Boat.SB).dist; // opposite tack
          dist_t = dist_c + dist_o;
          time_c = dist_c / (stb ? data.LLSV : data.LLPV);
          time_o = dist_o / (stb ? data.LLPV : data.LLSV);
          time_t = time_c + time_o;
        }

        if (data.VMC < 0) time_c = time_o = time_t = NaN;

        if (data.type == "distance") {
          const dist =
            data.tack == "current"
              ? dist_c
              : data.tack == "opposite"
                ? dist_o
                : dist_t;
          val = api.formatter.formatDistance(dist, ...data.formatterParameters);
        } else {
          const time =
            data.tack == "current"
              ? time_c
              : data.tack == "opposite"
                ? time_o
                : time_t;
          val = formatHHMM(time);
        }
        if (direct && data.tack == "opposite") val = "---";
      } catch (error) {
        val = "---";
      }
      return (
        '<div class="widgetData"><span class="valueData">' +
        val +
        "</span></div>"
      );
    },
  };
  const parameters = {
    formatterParameters: true,
    caption: false,
    unit: false,
    type: {
      type: "SELECT",
      list: ["time", "distance"],
      default: "time",
    },
    tack: {
      type: "SELECT",
      list: ["total", "current", "opposite"],
      default: "total",
    },
  };
  return { widget, parameters };
}
