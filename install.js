/* Shared by the home page and app.html: knows the device and holds the browser's install box. */
window.BelyaApp = (() => {
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && "ontouchend" in document);
  const android = /android/i.test(ua);
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  let box = null;
  const changed = () => document.dispatchEvent(new Event("belya-install"));
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("/sw.js").catch(() => {});
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); box = e; changed(); });
  addEventListener("appinstalled", () => { box = null; app.installed = true; changed(); });
  const app = {
    ios, android, standalone, installed: false,
    canPrompt: () => !!box,
    install: async () => {
      if (!box) return;
      const b = box; box = null;
      b.prompt();
      await b.userChoice.catch(() => {});
      changed();
    }
  };
  return app;
})();
