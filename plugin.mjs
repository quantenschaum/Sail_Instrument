import { log } from "./lib/utils.mjs";
import { omniWidget } from "./lib/omniWidget.mjs";
import { formatFloat, formatFloatStr } from "./lib/formatter.mjs";
import { historyStore } from "./lib/history.mjs";
import { laylinesWidget } from "./lib/laylinesWidget.mjs";
import { historyPlotWidget } from "./lib/historyWidget.mjs";
import { sailInstrumentWidget } from "./lib/sailInstrumentWidget.mjs";
import { sailInstrumentOverlay } from "./lib/sailInstrumentOverlay.mjs";
import { fuelGaugeWidget } from "./lib/fuelGaugeWidget.mjs";
import { linearCompassWidget } from "./lib/linearCompassWidget.mjs";
import { roundCompassWidget } from "./lib/roundCompassWidget.mjs";
import { roundCompass2Widget } from "./lib/roundCompass2Widget.mjs";
import { svgCompassWidget } from "./lib/svgCompassWidget.mjs";
import { laylinesOverlay } from "./lib/laylinesOverlay.mjs";

export default async (api) => {
  log("start", api, api.getAvNavVersion());

  const historyData = historyStore(api);
  const widgetFactories = [
    () => laylinesWidget(api),
    () => historyPlotWidget(historyData),
    () => sailInstrumentWidget(),
    () => sailInstrumentOverlay(),
    () => laylinesOverlay(api),
    () => fuelGaugeWidget(),
    () => linearCompassWidget(),
    () => roundCompassWidget(),
    () => roundCompass2Widget(),
    () => svgCompassWidget(),
    () => omniWidget(),
  ];

  api.registerFormatter("0floatstr", formatFloatStr);
  api.registerFormatter("0float", formatFloat);
  for (const factory of widgetFactories) {
    const { widget, parameters } = factory();
    api.registerWidget(widget, parameters);
  }
  log("widgets registered");
};
