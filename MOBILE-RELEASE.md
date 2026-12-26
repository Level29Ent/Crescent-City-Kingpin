# Crescent City Kingpin — mobile release preparation

This branch is local preparation only. No store products, signed builds, or deployments have been created.

## Build

- npm install
- npm test
- npm run typecheck
- npm run build

The production build is written to dist/. It uses relative paths, includes an installable web manifest, and precaches the game for offline play. The build rejects advertising and tracking code.

## Capacitor

1. Install Capacitor 8: npm install @capacitor/core @capacitor/android @capacitor/ios @capacitor/app @capacitor/haptics and npm install --save-dev @capacitor/cli.
2. Run npm run build, then npx cap add android and/or npx cap add ios.
3. Run node scripts/install-native.mjs.
4. On iOS, ensure CrescentBillingPlugin.swift and PrivacyInfo.xcprivacy belong to the App target in Xcode. StoreKit 2 requires iOS 15 or later.
5. Run npx cap sync after later web builds.
6. Create the three non-consumable products listed in native/products.json in App Store Connect and Google Play Console. The game displays localized prices returned by the store. Suggested prices are documentation only.
7. Test purchases, cancellation, pending approval, restoration, and refunds with StoreKit testing/sandbox and Google Play license testers.
8. Inspect the merged Android manifest to confirm advertising ID permissions are absent.

The native adapters have not been compiled into signed Android or iOS applications in this environment.

## Store review

- All gameplay is available without payment. Purchases are fixed, one-time cosmetic items or a supporter badge. Both premium themes can also be earned by playing.
- Digital purchases use Google Play Billing or StoreKit only. The web version does not sell or simulate purchases.
- Publish public/privacy.html at a public HTTPS URL and enter that URL in both store consoles.
- Complete age-rating questionnaires for fictional violence, crime, and simulated gambling with in-game currency only. Declare the optional leaderboard data in App Privacy and Google Play Data safety.
- If server-side receipt verification is added later, verify Google Play purchase tokens and Apple transactions before granting entitlements.

## Privacy

The privacy policy is bundled at public/privacy.html. Contact: admin@level29ent.com.
