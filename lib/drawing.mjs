import { clamp, knots, radians } from "./utils.mjs";

const FONT = "roboto,droid sans,open sans,noto sans,arial,sans-serif";
const red = "#f00";
const green = "#0f0";
const blue = "#00f";
const lightblue = "#3ba3f7";
const orange = "orange";

export function drawWindWidget(ctx, data) {
  // console.log("wind widget", data);
  if (data.HDT == null) return;
  const vmin = data.Vmin ?? 0;
  const rings = data.Rings ?? true;

  if (data.Hull) drawHull(ctx);

  if (rings) {
    if (knots(data.TWS) >= 5) drawPolar(ctx, data);
    drawLayline(ctx, data, -1, green);
    drawLayline(ctx, data, +1, red);
    drawCompassRing(ctx, data);
    drawOuterRing(ctx);
    drawWaypointMarker(ctx, data);
    if (knots(data.STW) >= vmin && data.WaterTrack) {
      drawCourseMarker(ctx, data, data.CTW, lightblue, -1);
    }
    if (knots(data.SOG) >= vmin) {
      drawCourseMarker(ctx, data, data.COG, orange, data.WaterTrack ? 1 : 0);
    }
    if (data.HeadingBox ?? true) drawHeadingBox(ctx, data);
  }

  if (knots(data.DFT) >= vmin) drawTideArrow(ctx, data);

  if ((data.ApparentWind ?? true) && knots(data.AWS) >= 1) {
    drawWindArrow(ctx, data, blue, "A");
  }

  if (knots(data.TWS) >= 1) {
    drawWindArrow(ctx, data, green, "T");
  }

  if (data.DisplayData) {
    if (data.DataCircular) displayDataCircle(ctx, data);
    else displayDataCorner(ctx, data);
  }
}

function drawHull(ctx) {
  const hull = new Path2D(
    "M -3.0000003e-6,-40.434787 C -24.47765,-21.32383 -16.645418,14.859467 -12.861753,40.422297 H -3.0000003e-6 12.861737 C 16.645397,14.859467 24.477637,-21.32383 -3.0000003e-6,-40.434787 Z",
  );
  ctx.save();
  ctx.scale(1.8, 1.8);
  ctx.fillStyle = "lightgray";
  ctx.lineWidth = 1;
  ctx.strokeStyle = "gray";
  ctx.translate;
  ctx.fill(hull);
  ctx.stroke(hull);
  ctx.restore();
}

function drawCircularText(
  ctx,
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
  ctx.save();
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

  ctx.fillStyle = "black";
  ctx.font = "bold " + fSize + " " + fName;

  // Reverse letters for align Left inward, align right outward
  // and align center inward.
  if (
    (["left", "center"].indexOf(align) > -1 && inwardFacing) ||
    (align == "right" && !inwardFacing)
  )
    text = text.split("").reverse().join("");

  // Setup letters and positioning
  ctx.translate(x, y); // Move to center
  startAngle += Math.PI * !inwardFacing; // Rotate 180 if outward
  ctx.textBaseline = "middle"; // Ensure we draw in exact center
  ctx.textAlign = "center"; // Ensure we draw in exact center

  // rotate 50% of total angle for center alignment
  if (align == "center") {
    for (let j = 0; j < text.length; j++) {
      const charWid = ctx.measureText(text[j]).width;
      startAngle +=
        ((charWid + (j == text.length - 1 ? 0 : kerning)) /
          (diameter / 2 - textHeight) /
          2) *
        -clockwise;
    }
  }

  // now rotate into final start position
  ctx.rotate(startAngle);

  // draw, rotate, and repeat
  for (let j = 0; j < text.length; j++) {
    const charWid = ctx.measureText(text[j]).width; // half letter
    // rotate half letter
    ctx.rotate((charWid / 2 / (diameter / 2 - textHeight)) * clockwise);
    // draw the character at "top" or "bottom"
    // depending on inward or outward facing

    ctx.fillText(
      text[j],
      0,
      (inwardFacing ? 1 : -1) * (0 - diameter / 2 + textHeight / 2),
    );

    ctx.rotate(
      ((charWid / 2 + kerning) / (diameter / 2 - textHeight)) * clockwise,
    ); // rotate half letter
  }

  // Return it
  ctx.restore();
}

function displayDataCorner(ctx, data) {
  function val(label, x, y, speed = true, digits = 1) {
    let value = data[label];
    let radius = 100;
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

function displayDataCircle(ctx, data) {
  function val(label, angle, speed = true, digits = 1) {
    let value = data[label];
    if (typeof value == "number" && isFinite(value)) {
      value = speed ? knots(value) : value;
      value = value.toFixed(digits);
      if (label.endsWith("F")) label = label.substring(0, label.length - 1);
      let inward = Math.abs(angle) < 90;
      let radius = 200 * 1.35 * (inward ? 1 : 0.94);
      drawCircularText(
        ctx,
        label + " " + value,
        0,
        0,
        radius,
        angle,
        "center",
        false,
        inward,
        FONT,
        "15pt",
        -2,
      );
      return true;
    }
    return false;
  }

  val("AWS", -45);
  val("TWS", 45);
  if (!val("VMC", -135)) val("VMG", -135);
  if (!val("STW", +135)) val("SOG", 135);
}

function drawPolar(ctx, data, color = "darkblue") {
  if (data.HDT == null || data.TWD == null || data.POLAR == null) return;
  ctx.save();
  ctx.beginPath();
  ctx.rotate(radians(data.TWD - data.HDT));
  const r = 70;
  //console.log(data.POLAR);
  const v = data.POLAR.split(",").map(parseFloat);
  //console.log(v,v.length);
  for (let s = 1; s > -2; s -= 2) {
    for (let i = 0; i < v.length; i += 1) {
      const a = (s * 180 * i) / (v.length - 1) + 180;
      const x = r * Math.sin((a * Math.PI) / 180) * v[i];
      const y = r * Math.cos((a * Math.PI) / 180) * v[i];
      if (i == 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  }
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.restore();
}

function drawWaypointMarker(ctx, data) {
  if (data.HDT == null || data.BRG == null) return;
  ctx.save();
  ctx.beginPath();
  ctx.rotate(radians(data.BRG - data.HDT));
  ctx.arc(0, -88, 6, 0, 2 * Math.PI);
  ctx.strokeStyle = "black";
  ctx.lineWidth = 1;
  ctx.fillStyle = "yellow";
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawLayline(ctx, data, sign, color) {
  if (data.TWD == null || data.LAY == null || data.HDT == null) return;
  const radius = 90;
  const angle = data.TWD + sign * data.LAY - data.HDT;
  const spread = data.TWDS;
  ctx.save();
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
  if (spread) {
    ctx.globalAlpha *= 0.3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, radius, radians(-spread - 90), radians(+spread - 90));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

function drawHeadingBox(ctx, data) {
  if (data.HDT == null) return;
  ctx.save();
  const radius = 100;

  function roundRect(x, y, w, h, c) {
    const r = x + w;
    const b = y + h;
    ctx.beginPath();
    ctx.strokeStyle = "black";
    ctx.lineWidth = "4";
    ctx.moveTo(x + c, y);
    ctx.lineTo(r - c, y);
    ctx.quadraticCurveTo(r, y, r, y + c);
    ctx.lineTo(r, y + h - c);
    ctx.quadraticCurveTo(r, b, r - c, b);
    ctx.lineTo(x + c, b);
    ctx.quadraticCurveTo(x, b, x, b - c);
    ctx.lineTo(x, y + c);
    ctx.quadraticCurveTo(x, y, x + c, y);
    ctx.stroke();
  }

  const Muster = "000";
  ctx.font = "bold 20px " + FONT;
  const m = ctx.measureText(Muster);
  const w = m.width;
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  roundRect(
    (-1.2 * w) / 2,
    -radius - (1.2 * h) / 2,
    1.2 * w,
    1.2 * h,
    (0.1 * radius) / 4,
  );
  ctx.fillStyle = "white";
  ctx.fill();
  ctx.textAlign = "center";
  ctx.font = "bold 20px " + FONT;
  ctx.fillStyle = "black";
  ctx.fillText(Math.round(data.HDT), 0, -radius + h / 2);
  ctx.restore();
}

function drawCourseMarker(ctx, data, CRS, color, part = 0) {
  // part: +1=upper, -1=lower, 0=both
  if (data.HDT == null || CRS == null) return;
  ctx.save();
  const thickness = 20;
  ctx.rotate(radians(CRS - data.HDT));
  let xc = 0;
  let yc = -100;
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
  ctx.lineWidth = 1;
  ctx.strokeStyle = "black";
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawWindArrow(ctx, data, color, label) {
  const XWD = label == "A" ? data.AWD : data.TWD;
  if (data.HDT == null || XWD == null) return;
  ctx.save();
  const radius1 = 100;
  const radius2 = 130;
  const thickness = 25;
  ctx.rotate(radians(XWD - data.HDT));
  ctx.beginPath();
  if (label == "A") ctx.moveTo(0, -radius1 + 0.75 * thickness);
  else ctx.moveTo(0, -radius1 + 0.25 * thickness);
  ctx.lineTo(-0.75 * thickness, -radius2 - 0.25 * thickness);
  ctx.lineTo(+0.75 * thickness, -radius2 - 0.25 * thickness);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.lineWidth = 1;
  ctx.strokeStyle = "black";
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = "bold 25px " + FONT;
  ctx.fillText(label, 0, -0.87 * radius2);
  ctx.restore();
}

function drawTideArrow(ctx, data) {
  if (data.SET == null || data.HDT == null || data.DFT == null) return;
  const h = (1 - clamp(0, knots(data.DFT) / 3, 1)) * 120;
  const color = `hsl(${h},60%,40%)`;
  const label = knots(data.DFT).toFixed(1);
  const radius = 100;
  ctx.save();
  ctx.rotate(radians(data.SET - data.HDT));
  ctx.beginPath();
  ctx.moveTo(0, 0.3 * radius);
  ctx.lineTo(-0.25 * radius, 0.75 * radius);
  ctx.lineTo(+0.25 * radius, 0.75 * radius);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.lineWidth = 1;
  ctx.strokeStyle = color;
  ctx.fill();
  ctx.strokeStyle = "black";
  ctx.stroke();
  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  ctx.font = "bold 15px " + FONT;
  ctx.fillText(label, 0, 0.7 * radius);
  ctx.restore();
}

function drawOuterRing(ctx) {
  ctx.save();
  const radius = 125;
  const colors = ["#0F0", "#000", "#F00"];

  let partLength = (2 * Math.PI) / 2;
  let start = -Math.PI / 2;
  let gradient = null;
  let startColor = null;
  let endColor = null;

  for (let i = 0; i < 2; i++) {
    startColor = colors[i];
    endColor = colors[(i + 1) % colors.length];

    const xStart = Math.cos(start) * radius;
    const xEnd = Math.cos(start + partLength) * radius;
    const yStart = Math.sin(start) * radius;
    const yEnd = Math.sin(start + partLength) * radius;

    ctx.beginPath();

    gradient = ctx.createLinearGradient(xStart, yStart, xEnd, yEnd);
    gradient.addColorStop(0, startColor);
    gradient.addColorStop(1.0, endColor);

    ctx.strokeStyle = gradient;
    ctx.arc(0, 0, radius, start, start + partLength);
    ctx.lineWidth = 20;
    ctx.stroke();
    ctx.closePath();

    start += partLength;
  }

  for (let i = 0; i < 360; i += 10) {
    ctx.save();
    ctx.rotate((i / 180) * Math.PI);
    if (i % 30 == 0) {
      ctx.beginPath(); // Start a new path
      ctx.moveTo(0, -radius + 9);
      ctx.lineTo(0, -radius - 9);
      ctx.lineWidth = 2;
      ctx.strokeStyle = i == 0 ? "black" : "white";
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.fillStyle = "#ccc";
      ctx.lineWidth = 4;
      ctx.arc(0, -radius, 2.5, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawCompassRing(ctx, data) {
  if (data.HDT == null) return;
  ctx.save();
  ctx.rotate(radians(-data.HDT));
  ctx.beginPath();
  ctx.arc(0, 0, 100, 0, 2 * Math.PI);
  ctx.lineWidth = 20;
  ctx.strokeStyle = "#eee";
  ctx.stroke();
  ctx.font = "bold 12px " + FONT;
  for (let i = 0; i < 360; i += 10) {
    ctx.save();
    ctx.rotate((i / 180) * Math.PI);
    if (i % 30 == 0) {
      ctx.fillStyle = "black";
      ctx.textAlign = "center";
      ctx.fillText(i.toString().padStart(3, "0"), 0, -95);
    } else {
      ctx.beginPath();
      ctx.fillStyle = "#666";
      ctx.arc(0, -100, 2.5, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}
