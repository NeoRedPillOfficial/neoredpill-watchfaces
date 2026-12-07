// NRP Mach watchface - Amazfit T-Rex 3 Pro 48mm (480 x 480)
// Static artwork is in assets/default.r/bg.png; everything that changes
// (hands, step arc, numbers, prices, date) is drawn here on top of it.
import * as hmUI from "@zos/ui";
import { Time, Step, HeartRate, Battery } from "@zos/sensor";
import { openSync, readSync, closeSync, O_RDONLY } from "@zos/fs";
import { launchApp } from "@zos/router";
import { COMPANION_APP_ID, PRICE_FILE, STALE_AFTER_MIN, COLORS } from "../libs/constants";

const time = new Time();
const step = new Step();
const heart = new HeartRate();
const battery = new Battery();

const NORMAL = hmUI.show_level.ONLY_NORMAL;
const AOD = hmUI.show_level.ONLY_AOD;
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

// ---------- helpers ----------
function text(x, y, w, h, size, color, level) {
  return hmUI.createWidget(hmUI.widget.TEXT, {
    x, y, w, h,
    text: "",
    text_size: size,
    color: color,
    align_h: hmUI.align.CENTER_H,
    align_v: hmUI.align.CENTER_V,
    show_level: level || NORMAL,
  });
}
function set(widget, props) {
  widget.setProperty(hmUI.prop.MORE, props);
}
function fmtPrice(p) {
  if (p === null || p === undefined || !isFinite(p)) return "--";
  if (p >= 1000) return "$" + Math.round(p).toLocaleString();
  if (p >= 1) return "$" + p.toFixed(2);
  if (p >= 0.01) return "$" + p.toFixed(4);
  const decimals = Math.min(10, 1 - Math.floor(Math.log10(p)));
  return "$" + p.toFixed(decimals);
}
function fmtThousands(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
function weekday(y, m, d) {
  // Sakamoto's algorithm: 0 = Sunday
  const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
  if (m < 3) y -= 1;
  return (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) + t[m - 1] + d) % 7;
}
function pad2(n) {
  return n < 10 ? "0" + n : String(n);
}
function readPrices() {
  try {
    const fd = openSync({ path: PRICE_FILE, flag: O_RDONLY, options: { appId: COMPANION_APP_ID } });
    const buf = new ArrayBuffer(1024);
    readSync({ fd: fd, buffer: buf });
    closeSync({ fd: fd });
    const str = String.fromCharCode.apply(null, new Uint8Array(buf)).replace(/\0/g, "");
    return JSON.parse(str);
  } catch (e) {
    return null; // companion app not installed / no data yet
  }
}

WatchFace({
  build() {
    const ui = {};

    // ---------- NORMAL (screen on) ----------
    hmUI.createWidget(hmUI.widget.IMG, { x: 0, y: 0, src: "bg.png", show_level: NORMAL });

    // Glowing red step line: 40 small pieces on top of the dark groove in bg.png.
    // Piece k lights up once steps reach (k+1)/40 of the daily goal.
    const STEP_POS = [[10, 284], [4, 274], [1, 257], [0, 239], [0, 215], [1, 192], [5, 169], [11, 147], [19, 126], [29, 106], [41, 87], [55, 70], [71, 54], [89, 40], [108, 28], [128, 18], [149, 10], [171, 4], [194, 1], [217, 0], [240, 0], [256, 1], [272, 4], [288, 10], [306, 18], [318, 28], [326, 40], [332, 54], [333, 70], [355, 87], [357, 106], [355, 126], [378, 148], [399, 170], [405, 192], [424, 215], [424, 239], [416, 257], [380, 274], [382, 284]];
    ui.stepSegs = STEP_POS.map((xy, k) =>
      hmUI.createWidget(hmUI.widget.IMG, {
        x: xy[0],
        y: xy[1],
        src: "step_" + (k < 10 ? "0" + k : k) + ".png",
        show_level: NORMAL,
      })
    );

    ui.steps = text(153, 105, 174, 42, 40, COLORS.white);
    ui.stepGoal = text(165, 155, 149, 17, 14, COLORS.grey);
    ui.hr = text(46, 223, 89, 35, 32, COLORS.white);
    ui.batt = text(344, 227, 89, 35, 32, COLORS.white);
    // Battery level: 5 small bars inside the battery icon, switched on/off
    ui.battBars = [378, 382, 386, 390, 394].map((x) =>
      hmUI.createWidget(hmUI.widget.FILL_RECT, {
        x: x, y: 207, w: 3, h: 10, radius: 1, color: COLORS.red, show_level: NORMAL,
      })
    );

    ui.neoPrice = text(85, 322, 154, 32, 27, COLORS.white);
    ui.neoChange = text(123, 352, 99, 22, 16, COLORS.grey);
    ui.nrpPrice = text(241, 322, 154, 32, 27, COLORS.white);
    ui.nrpChange = text(281, 352, 99, 22, 16, COLORS.grey);

    ui.date = text(178, 398, 124, 25, 20, COLORS.white);
    ui.sync = text(184, 426, 112, 15, 11, COLORS.dim);

    // Tap the price boxes to open the companion app (forces a refresh)
    const tap = hmUI.createWidget(hmUI.widget.IMG, {
      x: 93, y: 296, w: 294, h: 87, src: "tap.png", show_level: NORMAL,
    });
    tap.addEventListener(hmUI.event.CLICK_UP, () => {
      launchApp({ appId: COMPANION_APP_ID, url: "page/index" });
    });

    hmUI.createWidget(hmUI.widget.TIME_POINTER, {
      hour_centerX: 240, hour_centerY: 240, hour_posX: 13, hour_posY: 118, hour_path: "hour.png",
      minute_centerX: 240, minute_centerY: 240, minute_posX: 11, minute_posY: 183, minute_path: "minute.png",
      second_centerX: 240, second_centerY: 240, second_posX: 5, second_posY: 208, second_path: "second.png",
      second_cover_path: "cover.png", second_cover_x: 225, second_cover_y: 225,
      show_level: NORMAL,
    });

    // ---------- AOD (always-on display): black, hands + date only ----------
    ui.aodDate = text(160, 330, 160, 24, 18, 0x8a8a8a, AOD);
    ui.aodPrices = text(90, 140, 300, 24, 16, 0x8a8a8a, AOD);
    hmUI.createWidget(hmUI.widget.TIME_POINTER, {
      hour_centerX: 240, hour_centerY: 240, hour_posX: 13, hour_posY: 118, hour_path: "aod_hour.png",
      minute_centerX: 240, minute_centerY: 240, minute_posX: 11, minute_posY: 183, minute_path: "aod_minute.png",
      minute_cover_path: "cover.png", minute_cover_x: 225, minute_cover_y: 225,
      show_level: AOD,
    });

    // ---------- updaters ----------
    const updateSteps = () => {
      const cur = step.getCurrent() || 0;
      const goal = step.getTarget() || 10000;
      set(ui.steps, { text: fmtThousands(cur) });
      set(ui.stepGoal, { text: "/ " + fmtThousands(goal) });
      const lit = Math.min(40, Math.floor((cur / goal) * 40 + 0.5));
      ui.stepSegs.forEach((w, k) => w.setProperty(hmUI.prop.VISIBLE, k < lit));
    };
    const updateHeart = () => {
      const bpm = heart.getLast();
      set(ui.hr, { text: bpm ? String(bpm) : "--" });
    };
    const updateBattery = () => {
      const pct = battery.getCurrent() || 0;
      set(ui.batt, { text: pct + "%" });
      const bars = pct <= 0 ? 0 : Math.min(5, Math.ceil(pct / 20));
      ui.battBars.forEach((w, k) => w.setProperty(hmUI.prop.VISIBLE, k < bars));
    };
    const updateDate = () => {
      const y = time.getFullYear(), m = time.getMonth(), d = time.getDate();
      set(ui.date, { text: d + " " + MONTHS[m - 1] });
      set(ui.aodDate, { text: DAYS[weekday(y, m, d)] + " · " + d + " " + MONTHS[m - 1] });
    };
    const showCoin = (priceW, changeW, coin) => {
      if (!coin) {
        set(priceW, { text: "--" });
        set(changeW, { text: "no data", color: COLORS.grey });
        return;
      }
      const price = fmtPrice(coin.p);
      set(priceW, { text: price, text_size: price.length > 8 ? 21 : 27 });
      const up = coin.c >= 0;
      set(changeW, {
        text: (up ? "+" : "-") + Math.abs(coin.c).toFixed(2) + "%",
        color: up ? COLORS.up : COLORS.down,
      });
    };
    const updatePrices = () => {
      const data = readPrices();
      if (!data) {
        showCoin(ui.neoPrice, ui.neoChange, null);
        showCoin(ui.nrpPrice, ui.nrpChange, null);
        set(ui.sync, { text: "OPEN PRICE APP", color: COLORS.orange });
        set(ui.aodPrices, { text: "" });
        return;
      }
      showCoin(ui.neoPrice, ui.neoChange, data.neo);
      showCoin(ui.nrpPrice, ui.nrpChange, data.nrp);
      const when = data.t ? new Date(data.t) : null;
      const label = when ? pad2(when.getHours()) + ":" + pad2(when.getMinutes()) : "--:--";
      const stale = !data.t || Date.now() - data.t > STALE_AFTER_MIN * 60000;
      set(ui.sync, { text: (stale ? "OLD " : "SYNC ") + label, color: stale ? COLORS.orange : COLORS.dim });
      set(ui.aodPrices, {
        text: "NEO " + fmtPrice(data.neo && data.neo.p) + "   NRP " + fmtPrice(data.nrp && data.nrp.p),
      });
    };
    const updateAll = () => {
      updateSteps();
      updateHeart();
      updateBattery();
      updateDate();
      updatePrices();
    };

    updateAll();
    step.onChange(updateSteps);
    heart.onLastChange(updateHeart);
    battery.onChange(updateBattery);
    // AOD is a separate instance, so per-minute updates keep both fresh
    time.onPerMinute(() => {
      updateDate();
      updatePrices();
    });
    hmUI.createWidget(hmUI.widget.WIDGET_DELEGATE, {
      resume_call: updateAll,
      pause_call: () => {},
    });
  },

  onDestroy() {
    console.log("NRP Mach destroyed");
  },
});
