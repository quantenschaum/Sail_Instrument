import { clamp, degrees, fixed, log, radians, to180, to360 } from "./utils.mjs";
import { omniwidget } from "./omniwidget.mjs";
import { formatFloat, formatFloatStr, formatHHMM } from "./formatter.mjs";
import { createHistoryStore } from "./history.mjs";
import { calcIntersections } from "./laylines.mjs";
import { animate } from "./inertia.mjs";
import { drawWindWidget, knots } from "./windDrawing.mjs";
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

  const { widget: LaylineWidget, parameters: LaylineWidgetParameters } =
    createLaylineWidget({ api, LatLon, calcIntersections, to180, formatHHMM });

  api.registerWidget(LaylineWidget, LaylineWidgetParameters);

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
  api.registerWidget(SailInstrumentOverlay, SailInstrumentOverlayParameters);

  const { widget: LayLines_Overlay, parameters: LayLines_OverlayParameter } =
    createLayLinesOverlayWidget({ LatLon });

  api.registerWidget(LayLines_Overlay, LayLines_OverlayParameter);
  /*##################################################################################################*/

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
