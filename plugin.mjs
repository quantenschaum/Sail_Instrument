import {
  clamp,
  degrees,
  fixed,
  log,
  radians,
  to180,
  to360,
} from "./lib/utils.mjs";
import { omniwidget } from "./lib/omniwidget.mjs";
import { formatFloat, formatFloatStr, formatHHMM } from "./lib/formatter.mjs";
import { createHistoryStore } from "./lib/history.mjs";
import { calcIntersections } from "./lib/laylines.mjs";
import { animate } from "./lib/inertia.mjs";
import { drawWindWidget, knots } from "./lib/windDrawing.mjs";
import { createLaylineWidget } from "./lib/laylineWidget.mjs";
import { createHistoryPlotWidget } from "./lib/historyPlotWidget.mjs";
import { createSailInstrumentWidget } from "./lib/sailInstrumentWidget.mjs";
import { createSailInstrumentOverlayWidget } from "./lib/sailInstrumentOverlayWidget.mjs";
import { createLayLinesOverlayWidget } from "./lib/layLinesOverlayWidget.mjs";
import { createFuelGaugeWidget } from "./lib/fuelGaugeWidget.mjs";
import { createLinearCompassWidget } from "./lib/linearCompassWidget.mjs";
import { createRoundCompassWidget } from "./lib/roundCompassWidget.mjs";
import { createRoundCompass2Widget } from "./lib/roundCompass2Widget.mjs";
import { createSVGCompassWidget } from "./lib/svgCompassWidget.mjs";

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

  const {
    widget: SailInstrumentWidget,
    parameters: SailInstrumentWidgetParameters,
  } = createSailInstrumentWidget({ drawWindWidget });
  api.registerWidget(SailInstrumentWidget, SailInstrumentWidgetParameters);

  const {
    widget: SailInstrumentOverlay,
    parameters: SailInstrumentOverlayParameters,
  } = createSailInstrumentOverlayWidget({ drawWindWidget, degrees });
  api.registerWidget(SailInstrumentOverlay, SailInstrumentOverlayParameters);

  const { widget: LayLines_Overlay, parameters: LayLines_OverlayParameter } =
    createLayLinesOverlayWidget({ LatLon });
  api.registerWidget(LayLines_Overlay, LayLines_OverlayParameter);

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

  api.registerFormatter("0floatstr", formatFloatStr);
  api.registerFormatter("0float", formatFloat);
  api.registerWidget(omniwidget, omniwidget.parameters);
};
