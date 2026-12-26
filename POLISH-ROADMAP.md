# Crescent City Kingpin — audit and 9/10 roadmap

## Baseline audit

The game is a Three.js/Vite single-player open-city game: walk and drive through New Orleans, fight gangs, run deliveries and heists, capture turf, and launder money. Existing systems already include interiors, missions, procedural audio, adaptive graphics, touch controls, and dual local saves.

Baseline: 275 tests passed; typecheck and production build passed. Desktop and 390×844 mobile browsers booted without uncaught errors.

Observed gaps:
- The build requested /assets/undefined because optional car model files are absent. The favicon was also missing.
- The title screen exposed the HUD underneath it and devoted most of its space to controls.
- Google Tag Manager and two Google Analytics properties loaded on startup.
- Deprecated Three.js clock and shadow settings produced warnings.
- A corrupted local save also discarded the reset marker, allowing an older IndexedDB backup to return.
- Touch actions did not track which pointer owned each button.
- The metadata described the game as desktop-only. There was no offline PWA, Capacitor configuration, billing integration, or bundled privacy policy.
- Sixteen touch actions competed for space on a phone.

## Roadmap

### (a) Bug fixes — P0, implemented
Load only existing car models; add favicon and icons; hide the HUD behind menus; preserve reset markers; order saves across clock changes; reject array-shaped player saves; isolate multi-touch pointers; update deprecated rendering APIs; handle WebGL context loss.

### (b) Gameplay juice and progression — P1, implemented
Six reputation ranks, three rotating daily challenges, ten career challenges, district discovery, style chains, reward animations, low-health feedback, and additional sound cues. Existing saves migrate automatically. Practice replays do not grant career rewards.

### (c) Visuals, audio, and branding — P1, implemented
Official Level 29 ENT logo, cleaner title screen, five cosmetic themes with character auras, audio settings, background audio suspension, and a cross-promotion hub.

### (d) Mobile UX and readiness — P1, implemented locally
Compact contextual touch controls with a More toggle, left-handed and larger controls, safe-area spacing, reduced motion, optional haptics, offline installation, Capacitor configuration, and native lifecycle hooks.

### (e) Monetization — P1 hooks implemented; store setup remains
Optional non-consumable cosmetics through Google Play Billing and StoreKit 2, localized store prices, restore purchases, and refund synchronization. No ads, advertising ID, subscriptions, loot boxes, or gameplay advantages.

## Remaining before a public mobile release
- Generate and compile native Android and iOS projects, then test on physical devices.
- Create store products and complete sandbox purchase tests.
- Publish the privacy policy at a public URL after approval.
- Complete store age ratings and privacy disclosures.
- Profile long play sessions on low-end phones; the Three.js vendor chunk remains larger than 500 kB.
