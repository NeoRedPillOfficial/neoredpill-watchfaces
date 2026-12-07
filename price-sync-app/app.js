import { BaseApp } from "@zeppos/zml/base-app";

App(
  BaseApp({
    globalData: {},
    onCreate() {
      console.log("NRP Price Sync: app created");
    },
    onDestroy() {
      console.log("NRP Price Sync: app destroyed");
    },
  })
);
