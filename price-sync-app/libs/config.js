// File the watchface reads. The watchface opens it using this app's appId.
export const PRICE_FILE = "prices.json";

// How often the background service asks the phone for new prices (minutes).
// 5 minutes is a good balance between fresh prices and battery life.
export const SYNC_EVERY_MIN = 5;
