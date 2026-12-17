# Huff N' Puff Slot Trainer

Play-money simulator and honest strategy trainer for Light & Wonder's **Huff N' More Puff** and **Huff N' Lots of Puff**, built as a single-file iPhone web app.

Live: https://richdow.github.io/huff-puff-trainer/

* Rules, symbols, features, house-prize ranges, jackpot multiples, denominations and RTP ranges come from cited sources (official L&W help screen and product pages, GGB, a casino floor list, reviews). Every config number is tagged **confirmed** (with source) or **estimated**.
* Reel strips, wheel odds and prize weights are **modeled to match observed play and the chosen RTP, not the manufacturer's par sheet** (par sheets are confidential). Verified by a 10-million-spin Monte Carlo per machine and RTP setting (`source/shots/sim-report.md`).
* No strategy beats a slot's house edge in the long run. The app teaches bet sizing, bankroll and session limits, volatility, and checks persistent-state claims against what the sources support.
* Responsible gaming: 1-800-GAMBLER.

Artwork: the title/marquee images are official Huff N' Puff marketing art from igaming.lnw.com. Artwork © Light & Wonder, Inc. Huff N' Puff names are trademarks of Light & Wonder. This project is not affiliated with or endorsed by Light & Wonder. Build with `ART=original node build.mjs` to leave every L&W image out.

## Develop
```
cd source && npm i
node tools/calibrate.mjs      # solve each RTP setting exactly
npm test                      # unit tests
npm run test:mc               # 10M spins per machine/setting -> src/report.json
npm run build                 # -> site/index.html
npm run test:ui               # Playwright, 390x844 + 844x390
```
