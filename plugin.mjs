import { clamp, degrees, fixed, log, radians, to180, to360 } from "./utils.mjs";
import { omniwidget } from "./omniwidget.mjs";
import { formatFloat, formatFloatStr, formatHHMM } from "./formatter.mjs";
import { createHistoryStore } from "./history.mjs";
import { calcIntersections } from "./laylines.mjs";
import { animate } from "./inertia.mjs";
import { createLaylineWidget } from "./laylineWidget.mjs";
import { createHistoryPlotWidget } from "./historyPlotWidget.mjs";
import { createSailInstrumentWidget } from "./sailInstrumentWidget.mjs";
import { createSailInstrumentOverlayWidget } from "./sailInstrumentOverlayWidget.mjs";
import { createLayLinesOverlayWidget } from "./layLinesOverlayWidget.mjs";
import { createFuelGaugeWidget } from "./fuelGaugeWidget.mjs";
import { createLinearCompassWidget } from "./linearCompassWidget.mjs";
import { createRoundCompassWidget } from "./roundCompassWidget.mjs";
import { createRoundCompass2Widget } from "./roundCompass2Widget.mjs";
import { createSVGCompassWidget } from "./svgCompassWidget.mjs";

export default async (api) => {
  log("start", api, api.getAvNavVersion());

  const LatLon = api.LatLon();
  const base = api.getBaseUrl();

  const FONT = "roboto,droid sans,open sans,noto sans,arial,sans-serif";

  const { widget: LaylineWidget, parameters: LaylineWidgetParameters } =
    createLaylineWidget({ api, LatLon, calcIntersections, to180, formatHHMM });

  api.registerWidget(LaylineWidget, LaylineWidgetParameters);

  function drawCircularText(
    ctxRef,
    text,
    x,
    y,
    diameter,
    startAngle,
    align,
    textInside,
    inwardFacing,
    fName,
    fSize,
    kerning,
    night = false,
  ) {
    // text:         The text to be displayed in circular fashion
    // diameter:     The diameter of the circle around which the text will
    //               be displayed (inside or outside)
    // startAngle:   In degrees, Where the text will be shown. 0 degrees
    //               if the top of the circle
    // align:        Positions text to left right or center of startAngle
    // textInside:   true to show inside the diameter. False to show outside
    // inwardFacing: true for base of text facing inward. false for outward
    // fName:        name of font family. Make sure it is loaded
    // fSize:        size of font family. Don't forget to include units
    // kearning:     0 for normal gap between letters. positive or
    //               negative number to expand/compact gap in pixels
    //------------------------------------------------------------------------
    ctxRef.save();
    align = align.toLowerCase();
    const clockwise = align == "right" ? 1 : -1; // draw clockwise for aligned right. Else Anticlockwise
    startAngle = radians(startAngle);

    // calculate height of the font
    const div = document.createElement("div");
    div.innerHTML = text;
    div.style.position = "absolute";
    div.style.top = "-10000px";
    div.style.left = "-10000px";
    div.style.fontFamily = fName;
    div.style.fontSize = fSize;
    document.body.appendChild(div);
    const textHeight = div.offsetHeight;
    document.body.removeChild(div);

    // in cases where we are drawing outside diameter,
    // expand diameter to handle it
    // in cases where we are drawing outside diameter,
    // expand diameter to handle it
    if (!textInside) {
      if (inwardFacing) diameter += textHeight * 2;
      else diameter += textHeight * 3;
    }

    ctxRef.fillStyle = night ? "#a00" : "black";
    ctxRef.font = "bold " + fSize + " " + fName;

    // Reverse letters for align Left inward, align right outward
    // and align center inward.
    if (
      (["left", "center"].indexOf(align) > -1 && inwardFacing) ||
      (align == "right" && !inwardFacing)
    )
      text = text.split("").reverse().join("");

    // Setup letters and positioning
    ctxRef.translate(x, y); // Move to center
    startAngle += Math.PI * !inwardFacing; // Rotate 180 if outward
    ctxRef.textBaseline = "middle"; // Ensure we draw in exact center
    ctxRef.textAlign = "center"; // Ensure we draw in exact center

    // rotate 50% of total angle for center alignment
    if (align == "center") {
      for (let j = 0; j < text.length; j++) {
        const charWid = ctxRef.measureText(text[j]).width;
        startAngle +=
          ((charWid + (j == text.length - 1 ? 0 : kerning)) /
            (diameter / 2 - textHeight) /
            2) *
          -clockwise;
      }
    }

    // now rotate into final start position
    ctxRef.rotate(startAngle);

    // draw, rotate, and repeat
    for (let j = 0; j < text.length; j++) {
      const charWid = ctxRef.measureText(text[j]).width; // half letter
      // rotate half letter
      ctxRef.rotate((charWid / 2 / (diameter / 2 - textHeight)) * clockwise);
      // draw the character at "top" or "bottom"
      // depending on inward or outward facing

      ctxRef.fillText(
        text[j],
        0,
        (inwardFacing ? 1 : -1) * (0 - diameter / 2 + textHeight / 2),
      );

      ctxRef.rotate(
        ((charWid / 2 + kerning) / (diameter / 2 - textHeight)) * clockwise,
      ); // rotate half letter
    }

    // Return it
    ctxRef.restore();
  }

  const historyStore = createHistoryStore(base, log);

  const { widget: HistoryPlotWidget, parameters: HistoryPlotWidgetParameters } =
    createHistoryPlotWidget({ historyStore, clamp, to180, to360, knots });

  api.registerWidget(HistoryPlotWidget, HistoryPlotWidgetParameters);

  /*################################################################################################*/

  const {
    widget: SailInstrumentWidget,
    parameters: SailInstrumentWidgetParameters,
  } = createSailInstrumentWidget({ drawWindWidget });

  api.registerWidget(SailInstrumentWidget, SailInstrumentWidgetParameters);

  /*################################################################################################*/

  const {
    widget: SailInstrumentOverlay,
    parameters: SailInstrumentOverlayParameters,
  } = createSailInstrumentOverlayWidget({ drawWindWidget, degrees });

  function knots(v) {
    return (3600 / 1852) * v;
  }

  const red = "red";
  const green = "rgb(0,255,0)";
  const blue = "blue";
  const lightblue = "#3ba3f7";

  const orange = "orange";

  function drawWindWidget(ctx, data, maprotation, textrotation = 0) {
    //        console.log("dww",data);
    const size = 100;
    let vmin = data.VMIN ?? 0;
    let rings = data.Rings ?? true;
    let displayData = !!data.DisplayData;
    let showWaterTrack = !!data.WaterTrack;
    if (rings) drawCompassRing(ctx, size, maprotation, data.nightMode);
    if (data.HDT >= 0) {
      if (rings) drawOuterRing(ctx, size, maprotation + data.HDT);
    } else {
      return; // cannot draw anything w/o HDT
    }
    if (knots(data.DFT) >= vmin && data.SET >= 0) {
      let h = (1 - clamp(0, knots(data.DFT) / 3, 1)) * 120;
      drawTideArrow(
        ctx,
        size,
        maprotation + data.SET,
        `hsl(${h},60%,40%)`,
        knots(data.DFT).toFixed(1),
      );
    }
    if (knots(data.TWS) >= 1 && rings) {
      if (data.POLAR) {
        drawPolar(
          ctx,
          size,
          maprotation,
          data,
          data.nightMode ? "#aaa" : "black",
        );
      }
      drawLayline(
        ctx,
        size,
        maprotation + data.TWD - data.LAY,
        data.TWDS,
        green,
      );
      drawLayline(ctx, size, maprotation + data.TWD + data.LAY, data.TWDS, red);
      if (data.VMCA >= 0) {
        drawLayline(ctx, size, maprotation + data.VMCA, 0, blue);
      }
      if (data.VMCB >= 0) {
        drawLayline(ctx, size, maprotation + data.VMCB, 0, "lightblue");
      }
    }
    if ((data.ApparentWind ?? true) && knots(data.AWS) >= 1) {
      drawWindArrow(ctx, size, maprotation + data.AWD, blue, "A");
    }
    if (knots(data.TWS) >= 1) {
      let noTarget =
        data.BRG == null ||
        (Math.abs(to180(data.TWD - data.BRG)) > data.LAY &&
          Math.abs(to180(data.TWD - data.BRG)) < 90) ||
        (Math.abs(to180(data.TWD - data.BRG)) < data.LAY &&
          Math.abs(to180(data.TWD - data.BRG)) > 90);
      let a = noTarget
        ? 0
        : Math.min(
            1,
            Math.min(
              Math.abs(to180(data.TWD - data.LAY - data.HDT)),
              Math.abs(to180(data.TWD + data.LAY - data.HDT)),
            ) / 10,
          );
      let h = a * 210 + (1 - a) * 120;
      drawWindArrow(
        ctx,
        size,
        maprotation + data.TWD,
        `hsl(${h},100%,50%)`,
        "T",
      );
    }
    if (rings) {
      if (data.BRG >= 0) {
        const a = (data.HeadingBox ?? true) ? 1 : 1.09;
        drawWaypointMarker(ctx, a * size, maprotation + data.BRG);
      }
      if (knots(data.STW) >= vmin && data.CTW >= 0 && showWaterTrack) {
        drawCourseMarker(ctx, size, maprotation + data.CTW, lightblue, -1);
      }
      if (knots(data.SOG) >= vmin && data.COG >= 0) {
        drawCourseMarker(
          ctx,
          size,
          maprotation + data.COG,
          orange,
          showWaterTrack ? 1 : 0,
        );
      }
      if (data.HDT >= 0 && (data.HeadingBox ?? true)) {
        drawHeadingBox(
          ctx,
          size,
          maprotation + data.HDT,
          Math.round(data.HDT),
          data.nightMode,
        );
      }
    }
    if (displayData) {
      if (data.DataCircular) displayDataCircle(ctx, size, data, textrotation);
      else displayDataCorner(ctx, size, data);
    }
  }

  function displayDataCorner(ctx, size, data) {
    function val(label, x, y, speed = true, digits = 1) {
      let value = data[label];
      let radius = size;
      if (typeof value == "number" && isFinite(value)) {
        let night = data.nightMode;
        value = speed ? knots(value) : value;
        value = value.toFixed(digits);
        if (label.endsWith("F")) label = label.substring(0, label.length - 1);
        ctx.textAlign = x < 0 ? "left" : "right";
        ctx.textBaseline = y < 0 ? "top" : "bottom";
        ctx.font = "bold " + 0.15 * radius + "px " + FONT;
        ctx.fillStyle = night ? "#555" : "gray";
        ctx.fillText(label, x * radius, 0.8 * y * radius);
        ctx.font = "bold " + 0.3 * radius + "px " + FONT;
        ctx.fillStyle = night ? "#a00" : "black";
        ctx.strokeStyle = night ? "black" : "white";
        ctx.lineWidth = 0.03 * radius;
        ctx.strokeText(value, x * radius, y * radius);
        ctx.fillText(value, x * radius, y * radius);
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";

        return true;
      }
      return false;
    }

    val("AWS", -1.4, -1.4);
    val("TWS", +1.4, -1.4);
    if (!val("VMC", -1.4, +1.4)) val("VMG", -1.4, +1.4);
    if (!val("STW", +1.4, +1.4)) val("SOG", +1.4, +1.4);
  }

  function displayDataCircle(ctx, size, data, rotation) {
    function val(label, size, angle, speed = true, digits = 1) {
      let value = data[label];
      if (typeof value == "number" && isFinite(value)) {
        value = speed ? knots(value) : value;
        value = value.toFixed(digits);
        if (label.endsWith("F")) label = label.substring(0, label.length - 1);
        let inward = Math.abs(angle) < 90;
        let radius = size * 2 * 1.35 * (inward ? 1 : 0.94);
        drawCircularText(
          ctx,
          label + " " + value,
          0,
          0,
          radius,
          angle + rotation,
          "center",
          false,
          inward,
          FONT,
          (size / 100) * 15 + "pt",
          -2,
          data.nightMode,
        );
        return true;
      }
      return false;
    }

    val("AWS", size, -45);
    val("TWS", size, 45);
    if (!val("VMC", size, -135)) val("VMG", size, -135);
    if (!val("STW", size, +135)) val("SOG", size, 135);
  }

  api.registerWidget(SailInstrumentOverlay, SailInstrumentOverlayParameters);

  function drawPolar(ctx, size, angle, data, color) {
    ctx.save();
    ctx.beginPath();
    ctx.rotate(((angle + data.TWD) * Math.PI) / 180);
    let r = 0.7 * size;
    //console.log(data.POLAR);
    let v = [];
    data.POLAR.split(",").forEach(function (s) {
      v.push(parseFloat(s));
    });
    //console.log(v,v.length);
    for (let s = 1; s > -2; s -= 2) {
      for (let i = 0; i < v.length; i += 1) {
        let a = (s * 180 * i) / (v.length - 1) + 180;
        let x = r * Math.sin((a * Math.PI) / 180) * v[i];
        let y = r * Math.cos((a * Math.PI) / 180) * v[i];
        if (i == 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }
    ctx.lineWidth = 0.02 * r;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.restore();
  }

  /*##################################################################################################*/
  const { widget: LayLines_Overlay, parameters: LayLines_OverlayParameter } =
    createLayLinesOverlayWidget({ LatLon });

  api.registerWidget(LayLines_Overlay, LayLines_OverlayParameter);
  /*##################################################################################################*/

  function drawWaypointMarker(ctx, radius, angle) {
    ctx.save();
    ctx.beginPath();
    const thickness = radius / 4;
    ctx.rotate(radians(angle));
    ctx.arc(0, -radius + thickness / 3, thickness / 4, 0, 2 * Math.PI);
    ctx.strokeStyle = "black";
    ctx.lineWidth = 0.05 * thickness;
    ctx.fillStyle = "yellow";
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawLayline(ctx, radius, angle, adev, color) {
    ctx.save();
    radius = 0.9 * radius;
    ctx.rotate(radians(angle));

    // Laylines
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.lineWidth = 0.02 * radius;
    ctx.strokeStyle = color;
    let d = 0.04 * radius;
    ctx.setLineDash([d, d]);
    ctx.stroke();

    // sectors
    if (adev) {
      ctx.globalAlpha *= 0.3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, radius, radians(-adev - 90), radians(+adev - 90));
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHeadingBox(ctx, radius, angle, Text, night = false) {
    ctx.save();
    ctx.rotate(radians(angle));

    function roundRect(x, y, w, h, radius) {
      let r = x + w;
      let b = y + h;
      ctx.beginPath();
      ctx.strokeStyle = "black";
      ctx.lineWidth = "4";
      ctx.moveTo(x + radius, y);
      ctx.lineTo(r - radius, y);
      ctx.quadraticCurveTo(r, y, r, y + radius);
      ctx.lineTo(r, y + h - radius);
      ctx.quadraticCurveTo(r, b, r - radius, b);
      ctx.lineTo(x + radius, b);
      ctx.quadraticCurveTo(x, b, x, b - radius);
      ctx.lineTo(x, y + radius);
      ctx.quadraticCurveTo(x, y, x + radius, y);
      ctx.stroke();
    }

    let Muster = "888";
    ctx.font = "bold " + radius / 5 + "px " + FONT;
    let metrics = ctx.measureText(Muster);
    let w = metrics.width;
    let h = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
    roundRect(
      (-1.2 * w) / 2,
      -radius - (1.2 * h) / 2,
      1.2 * w,
      1.2 * h,
      (0.1 * radius) / 4,
    );
    ctx.fillStyle = night ? "#333" : "white";
    ctx.fill();
    ctx.textAlign = "center";
    ctx.font = "bold " + radius / 5 + "px " + FONT;
    ctx.fillStyle = night ? "red" : "black";
    ctx.fillText(Text, 0, -radius + h / 2);
    ctx.restore();
  }

  function drawCourseMarker(ctx, radius, angle, color, part = 0) {
    // part: +1=upper, -1=lower, 0=both
    ctx.save();

    const thickness = radius / 4;

    ctx.rotate(radians(angle));
    let xc = 0;
    let yc = -radius;
    let xl = -0.3 * thickness;
    let xr = +0.3 * thickness;
    let yt = yc - 0.9 * thickness;
    let yb = yc + 0.9 * thickness;
    ctx.beginPath();
    if (part > 0) {
      // upper triangle
      ctx.moveTo(xl, yt);
      ctx.lineTo(xr, yt);
      ctx.lineTo(xc, yc);
    } else if (part < 0) {
      // lower triangle
      ctx.moveTo(xl, yb);
      ctx.lineTo(xr, yb);
      ctx.lineTo(xc, yc);
    } else {
      // hourglass
      ctx.moveTo(xl, yb);
      ctx.lineTo(xr, yb);
      ctx.lineTo(xl, yt);
      ctx.lineTo(xr, yt);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.lineWidth = 0.05 * thickness;
    ctx.strokeStyle = color;
    ctx.strokeStyle = "black";
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawWindArrow(ctx, radius, angle, color, Text) {
    ctx.save();

    let radius_kompassring = radius; //0.525*Math.min(x,y);
    let radius_outer_ring = radius * 1.3; //= 0.65*Math.min(x,y);
    let thickness = radius / 4;

    ctx.rotate(radians(angle));

    ctx.beginPath();
    if (Text == "A")
      ctx.moveTo(0, -radius_kompassring + 0.75 * thickness); // Move pen to bottom-center corner
    else ctx.moveTo(0, -radius_kompassring + 0.25 * thickness); // Move pen to bottom-center corner
    ctx.lineTo(-0.75 * thickness, -radius_outer_ring - 0.25 * thickness); // Line to top left corner
    ctx.lineTo(+0.75 * thickness, -radius_outer_ring - 0.25 * thickness); // Line to top-right corner
    ctx.closePath(); // Line to bottom-center corner
    ctx.fillStyle = color;
    ctx.lineWidth = 0.05 * thickness;
    ctx.strokeStyle = color;
    ctx.fill();
    ctx.strokeStyle = "rgb(0,0,0)";
    ctx.stroke(); // Render the path				ctx.fillStyle='rgb(255,255,255)';

    ctx.fillStyle = "rgb(255,255,255)";
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.font = "bold " + radius / 4 + "px " + FONT;
    ctx.fillText(Text, 0, -0.87 * radius_outer_ring);
    ctx.restore();
  }

  function drawTideArrow(ctx, radius, angle, color, label) {
    ctx.save();
    ctx.rotate(radians(angle));
    ctx.beginPath();
    ctx.moveTo(0, 0.3 * radius);
    ctx.lineTo(-0.25 * radius, 0.75 * radius);
    ctx.lineTo(+0.25 * radius, 0.75 * radius);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.lineWidth = 0.01 * radius;
    ctx.strokeStyle = color;
    ctx.fill();
    ctx.strokeStyle = "rgb(0,0,0)";
    ctx.stroke();
    ctx.fillStyle = "rgb(255,255,255)";
    ctx.textAlign = "center";
    ctx.font = "bold " + 0.15 * radius + "px " + FONT;
    ctx.fillText(label, 0, 0.7 * radius);
    ctx.restore();
  }

  function drawOuterRing(ctx, radius, angle) {
    ctx.save();
    ctx.rotate((angle / 180) * Math.PI);

    const thickness = 0.2 * radius;
    radius *= 1.25;
    const colors = ["#0F0", "#000", "#F00"];

    let partLength = (2 * Math.PI) / 2;
    let start = -Math.PI / 2;
    let gradient = null;
    let startColor = null;
    let endColor = null;

    for (let i = 0; i < 2; i++) {
      startColor = colors[i];
      endColor = colors[(i + 1) % colors.length];

      // x start / end of the next arc to draw
      let xStart = Math.cos(start) * radius;
      let xEnd = Math.cos(start + partLength) * radius;
      // y start / end of the next arc to draw
      let yStart = Math.sin(start) * radius;
      let yEnd = Math.sin(start + partLength) * radius;

      ctx.beginPath();

      gradient = ctx.createLinearGradient(xStart, yStart, xEnd, yEnd);
      gradient.addColorStop(0, startColor);
      gradient.addColorStop(1.0, endColor);

      ctx.strokeStyle = gradient;
      ctx.arc(0, 0, radius, start, start + partLength);
      ctx.lineWidth = thickness;
      ctx.stroke();
      ctx.closePath();

      start += partLength;
    }

    for (let i = 0; i < 360; i += 10) {
      ctx.save();
      ctx.rotate((i / 180) * Math.PI);
      if (i % 30 == 0) {
        ctx.beginPath(); // Start a new path
        ctx.moveTo(0, -radius + (0.9 * thickness) / 2); // Move the pen to (30, 50)
        ctx.lineTo(0, -radius - (0.9 * thickness) / 2); // Draw a line to (150, 100)
        ctx.lineWidth = 0.1 * thickness;
        ctx.strokeStyle = i == 0 ? "black" : "white";
        ctx.stroke(); // Render the path				ctx.fillStyle='rgb(255,255,255)';
      } else {
        ctx.beginPath();
        ctx.fillStyle = "lightgray";
        ctx.strokeStyle = "lightgray";
        ctx.lineWidth = 0.05 * thickness;
        ctx.arc(0, -radius, 0.1 * thickness, 0, 2 * Math.PI, false);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawCompassRing(ctx, radius, angle, night = false) {
    ctx.save();
    ctx.rotate(radians(angle));
    let thickness = 0.2 * radius; //1*Math.min(x,y)
    ctx.beginPath();
    let fontsize = Math.round((radius / 100) * 12);
    ctx.arc(0, 0, radius, 0, 2 * Math.PI, false);
    ctx.lineWidth = thickness;
    ctx.strokeStyle = night ? "#333" : "rgb(230,230,230)";
    ctx.stroke();
    for (let i = 0; i < 360; i += 10) {
      ctx.save();
      ctx.rotate((i / 180) * Math.PI);
      if (i % 30 == 0) {
        ctx.fillStyle = night ? "#aaa" : "black";
        ctx.textAlign = "center";
        ctx.font = `bold ${fontsize}` + "px " + FONT;
        ctx.fillText(i.toString().padStart(3, "0"), 0, -radius + thickness / 4);
      } else {
        ctx.beginPath();
        ctx.fillStyle = "rgb(100,100,100)";
        ctx.arc(0, -radius, 0.1 * thickness, 0, 2 * Math.PI, false);
        ctx.fill();
        ctx.lineWidth = 0.05 * thickness;
        ctx.strokeStyle = "rgb(100,100,100)";
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  const { widget: FuelGaugeWidget, parameters: FuelGaugeWidgetParameters } =
    createFuelGaugeWidget({ fixed });

  api.registerWidget(FuelGaugeWidget, FuelGaugeWidgetParameters);

  const {
    widget: LinearCompassWidget,
    parameters: LinearCompassWidgetParameters,
  } = createLinearCompassWidget({ animate, to360, fixed });

  api.registerWidget(LinearCompassWidget, LinearCompassWidgetParameters);

  const {
    widget: RoundCompassWidget,
    parameters: RoundCompassWidgetParameters,
  } = createRoundCompassWidget({ animate, radians, fixed });

  api.registerWidget(RoundCompassWidget, RoundCompassWidgetParameters);

  const {
    widget: RoundCompass2Widget,
    parameters: RoundCompass2WidgetParameters,
  } = createRoundCompass2Widget({ animate, radians, fixed });

  api.registerWidget(RoundCompass2Widget, RoundCompass2WidgetParameters);

  const { widget: SVGCompass, parameters: SVGCompassParameters } =
    createSVGCompassWidget({ fixed, to180 });

  api.registerWidget(SVGCompass, SVGCompassParameters);

  // universal widget for formatting single value

  api.registerFormatter("0floatstr", formatFloatStr);
  api.registerFormatter("0float", formatFloat);
  api.registerWidget(omniwidget, omniwidget.parameters);
};
