// Точка входа. Данные — data/site-data.js, интерфейс — ui/app.js, 3D — three/scene.js.

import data from "../../data/site-data.js";
import { initApp } from "./ui/app.js";
import "./ui/cookie.js";

initApp(data);

/* 3D включаем только там, где он не испортит впечатление:
   слабое устройство, экономия трафика или отсутствие WebGL → остаётся
   статичный технический чертёж. */
const canvas = document.getElementById("hero-canvas");
const connection = navigator.connection || {};
const weakDevice =
  (navigator.hardwareConcurrency || 8) <= 3 ||
  (navigator.deviceMemory || 8) <= 2 ||
  Boolean(connection.saveData) ||
  /(^|-)2g$/.test(connection.effectiveType || "");

function webglAvailable() {
  if (!window.WebGLRenderingContext) return false;
  try {
    const probe = document.createElement("canvas");
    const ctx = probe.getContext("webgl2") || probe.getContext("webgl");
    if (!ctx) return false;
    const lose = ctx.getExtension("WEBGL_lose_context");
    lose && lose.loseContext();
    return true;
  } catch (_) {
    return false;
  }
}

// Три.js весит больше всего остального вместе взятого, поэтому грузим его
// отдельно и только когда сцена действительно нужна.
const idle =
  window.requestIdleCallback || ((fn) => window.setTimeout(fn, 300));

if (canvas && !weakDevice && webglAvailable()) {
  idle(async () => {
    try {
      const { initHeroScene } = await import("./three/scene.js");
      initHeroScene({
        canvas,
        onFail() {
          canvas.remove();
        }
      });
    } catch (_) {
      canvas.remove();
    }
  });
} else if (canvas) {
  canvas.remove();
}
