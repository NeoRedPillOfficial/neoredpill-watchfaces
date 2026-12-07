import { log } from "@zos/utils";
import { readFileSync, writeFileSync } from "@zos/fs";
import { PRICE_FILE } from "./config";

const logger = log.getLogger("nrp.price-sync");

// Last saved data (or null). Keeps old values when one source fails.
export function readSaved() {
  try {
    const str = readFileSync({ path: PRICE_FILE, options: { encoding: "utf8" } });
    return str ? JSON.parse(str) : null;
  } catch (e) {
    return null;
  }
}

function save(data) {
  writeFileSync({
    path: PRICE_FILE,
    data: JSON.stringify(data),
    options: { encoding: "utf8" },
  });
}

// vm = a ZML page/service object that has .request()
export function syncPrices(vm) {
  return vm
    .request({ method: "GET_PRICES" })
    .then((res) => {
      const fresh = res && res.result ? res.result : res;
      const old = readSaved() || {};
      const merged = {
        neo: fresh && fresh.neo ? fresh.neo : old.neo || null,
        nrp: fresh && fresh.nrp ? fresh.nrp : old.nrp || null,
        t: fresh && (fresh.neo || fresh.nrp) ? fresh.t : old.t || 0,
      };
      save(merged);
      logger.log("saved " + JSON.stringify(merged));
      return merged;
    })
    .catch((e) => {
      logger.log("sync failed: " + (e && e.message ? e.message : e));
      return readSaved();
    });
}
