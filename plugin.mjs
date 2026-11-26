import { log } from "./lib/utils.mjs";
import { omniwidget } from "./lib/omniwidget.mjs";
import { formatFloat, formatFloatStr } from "./lib/formatter.mjs";
import { historyStore } from "./lib/history.mjs";
import { laylineWidget } from "./lib/laylineWidget.mjs";
import { historyPlotWidget } from "./lib/historyPlotWidget.mjs";
import { sailInstrumentWidget } from "./lib/sailInstrumentWidget.mjs";
import { sailInstrumentOverlayWidget } from "./lib/sailInstrumentOverlayWidget.mjs";
import { layLinesOverlayWidget } from "./lib/layLinesOverlayWidget.mjs";
import { fuelGaugeWidget } from "./lib/fuelGaugeWidget.mjs";
import { linearCompassWidget } from "./lib/linearCompassWidget.mjs";
import { roundCompassWidget } from "./lib/roundCompassWidget.mjs";
import { roundCompass2Widget } from "./lib/roundCompass2Widget.mjs";
import { svgCompassWidget } from "./lib/svgCompassWidget.mjs";

export default async (api) => {
  log("start", api, api.getAvNavVersion());

  const { widget: LaylineWidget, parameters: LaylineWidgetParameters } =
    laylineWidget(api);
  api.registerWidget(LaylineWidget, LaylineWidgetParameters);

  const historyData = historyStore(api);
  const { widget: HistoryPlotWidget, parameters: HistoryPlotWidgetParameters } =
    historyPlotWidget(historyData);
  api.registerWidget(HistoryPlotWidget, HistoryPlotWidgetParameters);

  const {
    widget: SailInstrumentWidget,
    parameters: SailInstrumentWidgetParameters,
  } = sailInstrumentWidget();
  api.registerWidget(SailInstrumentWidget, SailInstrumentWidgetParameters);

  const {
    widget: SailInstrumentOverlay,
    parameters: SailInstrumentOverlayParameters,
  } = sailInstrumentOverlayWidget();
  api.registerWidget(SailInstrumentOverlay, SailInstrumentOverlayParameters);

  const { widget: LayLines_Overlay, parameters: LayLines_OverlayParameter } =
    layLinesOverlayWidget(api);
  api.registerWidget(LayLines_Overlay, LayLines_OverlayParameter);

  const { widget: FuelGaugeWidget, parameters: FuelGaugeWidgetParameters } =
    fuelGaugeWidget();
  api.registerWidget(FuelGaugeWidget, FuelGaugeWidgetParameters);

  const {
    widget: LinearCompassWidget,
    parameters: LinearCompassWidgetParameters,
  } = linearCompassWidget();
  api.registerWidget(LinearCompassWidget, LinearCompassWidgetParameters);

  const {
    widget: RoundCompassWidget,
    parameters: RoundCompassWidgetParameters,
  } = roundCompassWidget();
  api.registerWidget(RoundCompassWidget, RoundCompassWidgetParameters);

  const {
    widget: RoundCompass2Widget,
    parameters: RoundCompass2WidgetParameters,
  } = roundCompass2Widget();
  api.registerWidget(RoundCompass2Widget, RoundCompass2WidgetParameters);

  const { widget: SVGCompass, parameters: SVGCompassParameters } =
    svgCompassWidget();
  api.registerWidget(SVGCompass, SVGCompassParameters);

  api.registerFormatter("0floatstr", formatFloatStr);
  api.registerFormatter("0float", formatFloat);
  api.registerWidget(omniwidget, omniwidget.parameters);
};
