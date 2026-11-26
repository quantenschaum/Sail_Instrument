import { fixed, to180 } from "./utils.mjs";

export function svgCompassWidget() {
  const widget = {
    name: "0SVGCompass",
    initFunction: function () {},
    finalizeFunction: function () {},
    renderCanvas: function (canvas, data) {
      //      console.log('canvas',canvas,data);
      let rot = data.value;
      if (canvas.div) {
        //        console.log('UPDATE');
        if (data.showValue) {
          const val = canvas.div.getElementsByTagName("div")[2];
          val.textContent = fixed(rot, 0);
        }
        const ele = canvas.div.getElementsByTagName("div")[0];
        //        console.log(ele);
        let rot0 = ele.rot ?? rot;
        let delta = to180(rot - rot0);
        rot = rot0 + delta;
        //        console.log(rot);
        ele.style.transform = `${canvas.t} rotate(${-rot}deg)`;
        if (!ele.style.transition) ele.style.transition = "all 1s ease-in-out";
        ele.rot = rot;
        return;
      }
      //      console.log('INIT');
      canvas.div = canvas.parentElement;
      //      console.log('div',canvas.div);
      const bbox = canvas.div.getBoundingClientRect();
      const w = bbox.width;
      const h = bbox.height;
      const half = data.half || h < w / 2;
      const a = Math.min(w, half ? 2 * h : h);
      // console.log(a);
      let s = half ? "height:200%" : "";
      let t = half ? `translate(0px,${h / 2}px)` : "";
      canvas.t = t;
      canvas.div.style.position = "relative";
      canvas.div.innerHTML = `<div class="SIcompass" style="transform: ${t} rotate(${-rot}deg); ${s}"></div><div class="SImarker" style="transform: ${t}; ${s}"></div>`;
      canvas.style.display = "none";
      if (data.showValue) {
        canvas.div.innerHTML += `<div class="SIvalue" style="font-size:${a / 7}px; ${half ? "bottom:0;" : ""}">${fixed(rot, 0)}</div>`;
      }
    },
  };

  const parameters = {
    value: true,
    showValue: { type: "BOOLEAN", default: false },
    half: { type: "BOOLEAN", default: false },
  };
  return { widget, parameters };
}
