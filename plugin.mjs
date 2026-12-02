import { log } from "./lib/utils.mjs";
import { omniwidgetFactory } from "./lib/omniwidget.mjs";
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

  const historyData = historyStore(api);
  const widgetFactories = [
    () => laylineWidget(api),
    () => historyPlotWidget(historyData),
    () => sailInstrumentWidget(),
    () => sailInstrumentOverlayWidget(),
    () => layLinesOverlayWidget(api),
    () => fuelGaugeWidget(),
    () => linearCompassWidget(),
    () => roundCompassWidget(),
    () => roundCompass2Widget(),
    () => svgCompassWidget(),
    () => omniwidgetFactory(),
  ];

  api.registerFormatter("0floatstr", formatFloatStr);
  api.registerFormatter("0float", formatFloat);
  for (const factory of widgetFactories) {
    const { widget, parameters } = factory();
    api.registerWidget(widget, parameters);
  }
  log("widgets registered");
};
