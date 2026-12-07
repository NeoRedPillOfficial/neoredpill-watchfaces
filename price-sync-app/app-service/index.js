// Background service on the watch. Runs without the app being open and,
// every few minutes, asks the phone for new prices and saves them to a
// file that the watchface reads.
import { BasePage } from "@zeppos/zml/base-page";
import { Time } from "@zos/sensor";
import { log } from "@zos/utils";
import * as appServiceMgr from "@zos/app-service";
import { syncPrices } from "../libs/price-sync";
import { SYNC_EVERY_MIN } from "../libs/config";

const logger = log.getLogger("nrp.app-service");
const time = new Time();

AppService(
  BasePage({
    onEvent(e) {
      logger.log("service event: " + e);
      if (typeof e === "string" && e.indexOf("action=exit") !== -1) {
        appServiceMgr.exit();
      }
    },
    onInit() {
      logger.log("service started");
      syncPrices(this);
      time.onPerMinute(() => {
        if (time.getMinutes() % SYNC_EVERY_MIN === 0) {
          syncPrices(this);
        }
      });
    },
    onDestroy() {
      logger.log("service stopped");
    },
  })
);
