// The app screen on the watch. Open it once after installing:
// it asks for background permission and starts the price service.
import { BasePage } from "@zeppos/zml/base-page";
import * as hmUI from "@zos/ui";
import * as appService from "@zos/app-service";
import { queryPermission, requestPermission } from "@zos/app";
import { syncPrices, readSaved } from "../libs/price-sync";

const SERVICE = "app-service/index";
const PERMS = ["device:os.bg_service"];
const W = 480;

function fmtPrice(p) {
  if (p === null || p === undefined) return "--";
  if (p >= 1000) return "$" + Math.round(p).toLocaleString();
  if (p >= 1) return "$" + p.toFixed(2);
  if (p >= 0.01) return "$" + p.toFixed(4);
  const decimals = Math.min(10, 1 - Math.floor(Math.log10(p)));
  return "$" + p.toFixed(decimals);
}
function fmtChange(c) {
  if (c === null || c === undefined) return "";
  return (c >= 0 ? "+" : "") + c.toFixed(2) + "%";
}
function hhmm(ms) {
  if (!ms) return "--:--";
  const d = new Date(ms);
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

Page(
  BasePage({
    state: { ui: {} },

    build() {
      const ui = this.state.ui;
      hmUI.setStatusBarVisible && hmUI.setStatusBarVisible(false);
      const text = (y, h, size, color, t) =>
        hmUI.createWidget(hmUI.widget.TEXT, {
          x: 40, y: y, w: W - 80, h: h, text: t, text_size: size, color: color,
          align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V,
        });

      text(50, 40, 28, 0xeb1e28, "NRP PRICE SYNC");
      ui.neo = text(120, 50, 32, 0xffffff, "NEO  --");
      ui.nrp = text(175, 50, 32, 0xffffff, "NRP  --");
      ui.status = text(235, 40, 22, 0x999999, "Starting...");

      hmUI.createWidget(hmUI.widget.BUTTON, {
        x: 120, y: 300, w: 240, h: 64, radius: 32,
        normal_color: 0xeb1e28, press_color: 0x8c0f16,
        text: "Refresh now", text_size: 28, color: 0xffffff,
        click_func: () => this.refresh(),
      });

      this.show(readSaved());
      this.ensureService();
      this.refresh();
    },

    show(data) {
      const ui = this.state.ui;
      if (!data) return;
      if (data.neo) ui.neo.setProperty(hmUI.prop.MORE, { text: "NEO  " + fmtPrice(data.neo.p) + "  " + fmtChange(data.neo.c) });
      if (data.nrp) ui.nrp.setProperty(hmUI.prop.MORE, { text: "NRP  " + fmtPrice(data.nrp.p) + "  " + fmtChange(data.nrp.c) });
      ui.status.setProperty(hmUI.prop.MORE, { text: "Last sync " + hhmm(data.t) });
    },

    refresh() {
      this.state.ui.status.setProperty(hmUI.prop.MORE, { text: "Updating..." });
      syncPrices(this).then((data) => this.show(data));
    },

    ensureService() {
      const running = appService.getAllAppServices().includes(SERVICE);
      if (running) return;
      const start = () =>
        appService.start({
          url: SERVICE,
          param: "service=" + SERVICE + "&action=start",
          complete_func: (info) => console.log("service start: " + JSON.stringify(info)),
        });
      const [status] = queryPermission({ permissions: PERMS });
      if (status === 2) {
        start();
      } else {
        requestPermission({
          permissions: PERMS,
          callback([result]) {
            if (result === 2) start();
          },
        });
      }
    },
  })
);
