// Side service: runs inside the Zepp app on the phone and has internet.
// The watch asks it for prices; it downloads them and sends them back.
import { BaseSideService } from "@zeppos/zml/base-side";

// ---- Price sources -------------------------------------------------------
// NRP: Bifinance public market API (array of tickers, NRP_USDT pair)
const BIFINANCE_URL = "https://api.bifinance.com/api/market/v2/all-tickers-and-pairs";
const NRP_PAIR = "NRP_USDT";

// Bifinance's "price_change_percent_24h" looks like a fraction
// (e.g. "0.0311" = +3.11%). If the watch shows a change 100x too big
// or too small compared with the Bifinance website, flip this to false.
const BIFINANCE_CHANGE_IS_FRACTION = true;

// NEO: Binance first, CoinGecko as backup, Bifinance NEO_USDT as last try
const NEO_BINANCE_URL = "https://api.binance.com/api/v3/ticker/24hr?symbol=NEOUSDT";
const NEO_COINGECKO_URL =
  "https://api.coingecko.com/api/v3/simple/price?ids=neo&vs_currencies=usd&include_24hr_change=true";
// -------------------------------------------------------------------------

function getJson(url) {
  return fetch({ url: url, method: "GET" }).then((res) => {
    let body = res.body;
    if (typeof body === "string") body = JSON.parse(body);
    if (!body) throw new Error("empty response");
    return body;
  });
}

function num(v) {
  const n = parseFloat(v);
  if (!isFinite(n)) throw new Error("bad number: " + v);
  return n;
}

let bifinanceCache = null; // one download per sync, shared by NRP + NEO fallback
function getBifinance() {
  if (bifinanceCache) return bifinanceCache;
  bifinanceCache = getJson(BIFINANCE_URL).then((body) => {
    return Array.isArray(body) ? body : body.data || [];
  });
  return bifinanceCache;
}

function fromBifinance(pair) {
  return getBifinance().then((list) => {
    const t = list.find((x) => x.trading_pairs === pair);
    if (!t) throw new Error(pair + " not found");
    let change = num(t.price_change_percent_24h);
    if (BIFINANCE_CHANGE_IS_FRACTION) change = change * 100;
    return { p: num(t.last_price), c: change };
  });
}

function getNeo() {
  return getJson(NEO_BINANCE_URL)
    .then((b) => ({ p: num(b.lastPrice), c: num(b.priceChangePercent) }))
    .catch(() =>
      getJson(NEO_COINGECKO_URL).then((b) => ({
        p: num(b.neo.usd),
        c: num(b.neo.usd_24h_change),
      }))
    )
    .catch(() => fromBifinance("NEO_USDT"))
    .catch((e) => {
      console.log("NEO failed: " + e);
      return null;
    });
}

function getNrp() {
  return fromBifinance(NRP_PAIR).catch((e) => {
    console.log("NRP failed: " + e);
    return null;
  });
}

function getPrices() {
  bifinanceCache = null;
  return Promise.all([getNeo(), getNrp()]).then(([neo, nrp]) => ({
    neo: neo,
    nrp: nrp,
    t: Date.now(),
  }));
}

AppSideService(
  BaseSideService({
    onInit() {
      console.log("NRP Price Sync side service ready");
    },
    onRequest(req, res) {
      if (req.method === "GET_PRICES") {
        getPrices()
          .then((data) => res(null, { result: data }))
          .catch((e) => res({ message: String(e) }));
      }
    },
    onRun() {},
    onDestroy() {},
  })
);
