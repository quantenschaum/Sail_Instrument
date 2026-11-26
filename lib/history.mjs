import { log } from "./utils.mjs";

export function historyStore(api) {
  const base = api.getBaseUrl();
  let history = [];

  async function add(data) {
    const time = data.TME;
    if (time == null) return;
    let hist = [...history];
    let t0 = hist.at(-1)?.TME ?? 0;

    if (t0 < time - 15) {
      const maxage = Math.min(time - t0, data.history);
      log("fetch history", maxage);
      const url = `${base}api/history?maxage=${maxage}`;
      const r = await fetch(url).then((r) => r.json());
      hist.push(...r.data.filter((e) => e.TME > t0));
      t0 = hist.at(-1)?.TME ?? 0;
    }

    if (t0 < time) hist.push({ ...data });

    const tmin = time - 3600;
    while (hist.length > 0 && hist[0].TME < tmin) {
      hist.shift();
    }

    history = hist;
  }

  return {
    add,
    get: () => history,
  };
}
