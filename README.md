# NeoRedPill Watchfaces

**Crypto on your wrist.**

An open-source software project by NeoRedPill, bringing the Neo blockchain ecosystem into everyday life through custom smartwatch faces for Amazfit and Zepp OS.

## NRP Mach — Mustang Edition

<p align="center">
  <img src="preview.png" alt="NRP Mach watchface with NEO and NRP market data" width="420">
</p>

*Illustrative preview. The prices, heart rate and other values shown in this image are examples, not current readings.*

### Features

- NEO and NeoRedPill (NRP) market prices, with automatic sync scheduled every five minutes.
- Color-coded 24-hour price changes.
- Last sync time and an orange OLD indicator after 30 minutes without a successful sync.
- Analog hour, minute and second hands, date, heart rate, battery and daily step count.
- A 40-segment step progress arc, with a custom carbon-fiber and red Mustang rider design.
- Always-on display with time, date and cached coin prices.
- Tap the price area to open the companion application and refresh.

## Supported devices

- **Amazfit T-Rex 3 Pro (48 mm)** — original development target, 480 × 480 round display.
- Zepp OS API 3.0 or later, subject to device compatibility.
- Other devices have not been verified.

## Architecture

Both components must be installed for the price display to work.

| Directory | Purpose |
| --- | --- |
| `watchface/` | Watchface UI, graphics and on-device metrics. Reads cached market prices. |
| `price-sync-app/` | NRP Price Sync companion mini program. Requests prices through the Zepp phone app and caches them on the watch. |
| `preview.png` | Illustrative watchface preview. |

### Market data

- NRP: BiFinance public market API (NRP/USDT).
- NEO: Binance (NEO/USDT), with CoinGecko (NEO/USD) and BiFinance (NEO/USDT) as fallbacks.

The watchface does not execute trades, request wallet credentials or require private API keys. USDT quotes are displayed using a dollar symbol. Market values can differ across providers and can be delayed.

## Developer installation

This is the developer-mode installation workflow, not a Zepp Store listing.

1. Enable Developer Mode in Zepp: Profile → Settings → About, then tap the Zepp logo seven times.
2. Install [Node.js LTS](https://nodejs.org/) on a computer and install the Zepp development CLI:

   ```bash
   npm install -g @zeppos/zeus-cli
   zeus login
   ```

3. In the [Zepp Developer Console](https://console.zepp.com/), register one Mini Program and one Watchface. Set their assigned app IDs in:
   - `price-sync-app/app.json`
   - `watchface/app.json`
   - `watchface/libs/constants.js` — `COMPANION_APP_ID` must match the Mini Program ID.

4. Install the price-sync app first:

   ```bash
   cd price-sync-app
   npm install
   zeus preview
   ```

   Select the appropriate device target, then scan the QR code in Zepp Developer Mode.

5. Install the watchface:

   ```bash
   cd ../watchface
   npm install
   zeus preview
   ```

   Scan the new QR code in Zepp Developer Mode.

6. Open **NRP Price Sync** on the watch and grant the requested background-service permission. Select **NRP Mach** as your watchface. The connected Zepp phone app needs internet access for market data.

To build installation packages, run `zeus build` in each project's directory. Output is written to the respective `dist/` directory.

## Configuration and testing

- Sync interval: `SYNC_EVERY_MIN` in `price-sync-app/libs/config.js` (default: 5).
- Stale data indicator: `STALE_AFTER_MIN` in `watchface/libs/constants.js` (default: 30).
- Check BiFinance percentage formatting against its market data. If its 24h change uses percentage units rather than fractions, adjust `BIFINANCE_CHANGE_IS_FRACTION` in `price-sync-app/app-side/index.js`.
- Test the step arc against the configured step target on a real watch.
- Static dial artwork is in `watchface/assets/default.r/bg.png` (480 × 480). Preserve the panel layout when replacing it.
- If one price provider fails but the other succeeds, the current source retains the older value and updates a shared sync timestamp. Individual per-coin freshness indicators are a planned improvement.

## Roadmap

- More NeoRedPill and Neo ecosystem watchface designs.
- GAS price tracking and additional market information.
- Support for more compatible Amazfit devices.
- Improved price freshness indicators, error handling and power efficiency.
- Submission of the watchface and companion app to the official Zepp Store, subject to approval.

## Contributing

Feedback, issues and pull requests are welcome. Please include the device model, Zepp OS version, and clear reproduction steps when reporting bugs. Do not submit account credentials or API secrets.

## License

The repository's LICENSE file applies to the original source code made available by NeoRedPill. Third-party dependencies remain subject to their respective licenses. NeoRedPill and Neo brand marks, personal portraits and other artwork are not granted a separate trademark or artwork license through the software license.

## About NeoRedPill

Developing practical and creative products for the Neo ecosystem.

- Website: https://neoredpill.com/
- GitHub: https://github.com/NeoRedPillOfficial

Market information is provided for informational purposes and is not investment advice.
