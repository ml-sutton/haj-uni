# HAJ Test Documentation

This document explains the **89 tests** implemented under `__tests__/`, how to run them, and how each maps to the [Test Plan](./TestPlan.md) (**48 planned** IDs: U1–U24 and E1–E24, plus additional cases in `prescriptionLabelParser.test.ts` and multi-assertion suites).

## Running tests

```bash
npm test              # single run
npm run test:ci       # CI run with coverage report (coverage/ directory)
npm run test:watch    # watch mode
```

Configuration lives in `jest.config.js` and `jest.setup.ts` at the project root. Coverage is collected from `utils/**`, `const/**`, and `components/**` (see `collectCoverageFrom` in `jest.config.js`).

**Latest coverage (after U12–U24 unit tests):** ~88% lines, ~85% statements on `utils/`, `const/`, and `components/`.

## Installed tooling

| Package | Role |
|---------|------|
| `jest`, `jest-expo` | Test runner aligned with Expo SDK 54 |
| `@testing-library/react-native` | Render components, query by role/label/text, fire events |
| `@types/jest` | TypeScript types for Jest |
| `react-test-renderer` | Peer dependency for React 19 renderer |
| `jest-styled-components` | Snapshot helpers for `styled-components` (wired in setup; UI currently uses React Native `StyleSheet`) |

Shared helpers:

- `__tests__/helpers/renderWithTheme.tsx` — wraps UI in `ThemeProvider` for realistic colours.
- `__tests__/helpers/mockUser.ts` — builds valid `User` / `Medication` / `Note` fixtures.
- `__tests__/helpers/mockExpoRouter.ts` — central `expo-router` mock (`push`, `replace`, `usePathname`, `useSegments`).

Global setup (`jest.setup.ts`) also mocks AsyncStorage, SecureStore, database reads, LinearGradient, safe-area insets, SVG line art, and AdMob.

---

## Unit tests (`__tests__/unit/`)

### U1 — `geo.test.ts` — zero distance (BVA)

**File:** `__tests__/unit/geo.test.ts`  
**Function:** `distanceMeters`  
**Idea:** Identical latitude/longitude is the minimum sensible input; haversine distance must be exactly zero, not a small floating-point artefact treated as “nearby”.

### U2 — `geo.test.ts` — distance formatting boundary (BVA)

**Function:** `formatDistance`  
**Idea:** Product copy switches at 1 km. **999 m** stays in metres; **1000 m** becomes `"1.0 km"`. Values on either side of the boundary catch off-by-one regressions.

### U3 — `geo.test.ts` — walk duration partitions (EP)

**Function:** `formatDuration`  
**Idea:** Three equivalence classes: under one hour (minutes only), one hour or more with leftover minutes, and exact hours with no remainder.

### U4 — `geo.test.ts` — closest pharmacy (ST)

**Function:** `findClosestPharmacy`  
**Idea:** Start state: user position + unordered pharmacy list. End state: single pharmacy tagged with minimum `distanceMeters`. Ordering of input array must not affect the winner.

### U5 — `medicationSupply.test.ts` — depleted supply (BVA)

**Function:** `isMedicationSupplyDepleted`  
**Idea:** Boundary at `quantity === 0`. Negative quantity is treated as depleted (invalid data should not show “in stock”).

### U6 — `medicationSupply.test.ts` — dose taken (DTT / ST)

**Function:** `medicationsAfterDoseTaken`  
**Idea:** Decision: matching `medicationId`, `dosageId`, and `doseId`. Effects: `quantity - 1` (floored at 0 elsewhere), `takenTime` becomes a `Date`, other doses unchanged.

### U7 — `batteryPolicy.test.ts` — percent display (EP)

**Function:** `formatBatteryPercent`  
**Idea:** Sample fractions across low, threshold-adjacent, and full ranges to ensure rounding to whole percentages.

### U8 — `batteryPolicy.test.ts` — location gate (DTT)

**Function:** `isBatteryTooLowForLocation`  
**Idea:** Decision table with mocked `expo-battery`:

| Battery available | Level | Expected |
|-------------------|-------|----------|
| Yes | &lt; 0.30 | `true` (block location) |
| Yes | ≥ 0.30 | `false` |
| Yes | −1 (unknown) | `false` (fail open) |
| No | — | `false` |

### U9 — `greetings.test.ts` — time-of-day greeting (DTT / EP)

**Function:** `getGreeting`  
**Idea:** `Date.prototype.getHours` is stubbed per partition boundary (11→12, 16→17, 20→21) so tests are deterministic without changing production code.

### U10 — `rewardedAdService.test.ts` — AdMob unit id (EP)

**Function:** `getRewardedAdUnitId`  
**Idea:** Returns env-configured unit id when set; empty string when unset.

### U11 — `rewardedAdService.test.ts` — platform support (EP)

**Function:** `isRewardedAdSupported`  
**Idea:** Native iOS/Android vs web partition.

### U12 — `doseQueries.test.ts` — active window (BVA)

**File:** `__tests__/unit/doseQueries.test.ts`  
**Function:** `getDoseActiveWindow`  
**Idea:** Window is exactly five minutes before and ten minutes after `scheduledTime` (supports active-dose flows exercised in UI).

### U13 — `doseQueries.test.ts` — in active window (DTT)

**Function:** `isUntakenDoseInActiveWindow`  
**Idea:** Taken doses never active; untaken only between `startMs` and `endMs`.

### U14 — `doseQueries.test.ts` — earliest active dose (ST)

**Function:** `findActiveUntakenDose`  
**Idea:** When multiple doses are active, returns the one with the soonest `scheduledTime`.

### U15 — `doseQueries.test.ts` — find by id (EP)

**Function:** `findDoseById`  
**Idea:** Known id returns `{ medication, dosage, dose }`; unknown id returns `null`.

### U16 — `doseQueries.test.ts` — flatten dosages (EP)

**Function:** `flattenDosagesFromMedications`  
**Idea:** One flat array of all dosages across medications.

### U17 — `medicationSupply.test.ts` — depleted list (EP)

**Function:** `getDepletedMedications`  
**Idea:** Pairs with **E3–E4** (`FindPharmaciesButton`): only `quantity <= 0` medications are returned.

### U18 — `medicationSupply.test.ts` — undo dose (ST)

**Function:** `medicationsAfterDoseUntaken`  
**Idea:** Reverses a taken dose: `takenTime` cleared, `quantity` incremented by one.

### U19 — `id.test.ts` — generateId (EP)

**File:** `__tests__/unit/id.test.ts`  
**Function:** `generateId`  
**Idea:** Produces `timestamp-random` base-36 strings; successive calls differ.

### U20 — `openMapsDirections.test.ts` — maps URLs (ST)

**File:** `__tests__/unit/openMapsDirections.test.ts`  
**Function:** `openMapsDirections`  
**Idea:** Pairs with **E3**: uses native `maps://` when `Linking.canOpenURL` succeeds; otherwise Google Maps web walking URL. Mocks `Platform.select` and `Linking` via `jest.spyOn` (no full `react-native` mock).

### U21 — `notificationMessages.test.ts` — reminder copy (DTT / EP)

**File:** `__tests__/unit/notificationMessages.test.ts`  
**Functions:** `GetNotificationMessage`, `getNotificationHeader`  
**Idea:** Discrete vs standard partitions; `Math.random` stubbed for deterministic bodies. Pairs with **E6** notification affordances.

### U22 — `ingestionGuidance.test.ts` — method guidance (EP)

**File:** `__tests__/unit/ingestionGuidance.test.ts`  
**Function:** `getIngestionGuidance`  
**Idea:** Every `IngestionMethod` returns non-empty `headline` and `steps`; oral path mentions water.

### U23 — `scheduleTime.test.ts` — 24h ↔ 12h (BVA / EP)

**File:** `__tests__/unit/scheduleTime.test.ts`  
**Functions:** `parse24h`, `roundToStep`, `to24h` (exported from `components/doses/dateSelector.tsx`)  
**Idea:** Pairs with **E18–E19** (`TimeSelector`): invalid input defaults to 9:00 AM; `15:30` ↔ 3:30 PM; five-minute snapping.

### U24 — `registrationTypes.test.ts` — wizard defaults (EP)

**File:** `__tests__/unit/registrationTypes.test.ts`  
**Constants:** `PIN_LENGTH`, `DEFAULT_REGISTRATION_FORM_DATA`, preference defaults  
**Idea:** Pairs with **E22–E23**: six-digit PIN, empty wizard, conservative safe/secure defaults.

### Supplementary — `prescriptionLabelParser.test.ts`

**File:** `__tests__/unit/prescriptionLabelParser.test.ts`  
**Idea:** OCR label parsing regressions (not assigned a U-id in the plan; runs with the unit suite).

### Supplementary — `secureStorage.test.ts` (AsyncStorage backend)

**File:** `__tests__/unit/secureStorage.test.ts`  
**Idea:** While `FORCE_ASYNC_STORAGE_BACKEND` is enabled (`git-issue.md`), asserts writes/reads use AsyncStorage, SecureStore→Async migration on read, and removal. Pairs with the Pixel 7a persistence workaround in `lib/secureStorage.ts`.

---

## End-to-end / integration tests (`__tests__/e2e/`)

These run in Jest with mocked native modules. They exercise **user-visible flows** across components and screens rather than isolated pure functions.

### E1 — `getStarted.test.tsx` — onboarding visible (ST)

Renders `GetStarted` and asserts welcome copy and **Dive in** are on screen (initial onboarding state).

### E2 — `getStarted.test.tsx` — register navigation (ST)

Presses **Dive in** and expects `mockExpoRouter.push("/register")` (transition to registration flow).

### E3 — `findPharmaciesButton.test.tsx` — compact map CTA (ST)

Compact variant: accessibility label includes medication name; press builds `/find-pharmacies?...` query string with URL-encoded IDs.

### E4 — `findPharmaciesButton.test.tsx` — supply-out banner (ST)

Full banner: “Supply out for {name}” and 2 km helper text when supply is depleted in the doses UI.

### E5 — `welcome.test.tsx` — home summary (integration)

Renders `Welcome` with a fixture user containing one future untaken dose and one past taken dose → **50% adherence**, next dose **Estradiol**, morning greeting (hour stubbed to 10).

### E6 — `loginScreen.test.tsx` — PIN unlock UI (ST)

Renders `Login` with database, biometrics, and store mocks. After async bootstrap, expects **Welcome back**, PIN hint, hidden `6-digit PIN` input, and **Log in** button—without calling real `login()` or secure storage.

### E7 — `supportUsAdButton.test.tsx` — rewarded ad ready (ST)

**File:** `__tests__/e2e/supportUsAdButton.test.tsx`  
Mocks `useRewardedAd` with `loaded: true` → **Support us by viewing an ad** label is visible on supported platforms.

### E8 — `supportUsAdButton.test.tsx` — show / loading guard (ST)

Press on ready button calls `show`; press while `loading: true` does not call `show`. Unsupported platform hides the button.

### E9 — `supportUsAdButton.test.tsx` — About screen (integration)

Renders `AboutScreen` with ad ready → **About** copy and support button together.

### E10 — `registrationSteps.test.tsx` — UsernameStep (BVA / ST)

**File:** `__tests__/e2e/registrationSteps.test.tsx`  
Renders `UsernameStep` with an error prop; asserts label, input, error text, and `onChange` on edit.

### E11 — `registrationSteps.test.tsx` — PronounsStep (ST)

Opens pronoun modal via **Select pronouns**, toggles **they/them**, closes with **Done**, trigger shows selected value.

### E12 — `registrationSteps.test.tsx` — PinStep (BVA / ST)

Enters six digits through hidden `6-digit PIN` input; `onChange` receives sanitized numeric string.

### E13 — `titleBar.test.tsx` — TitleBar (ST / EP)

**File:** `__tests__/e2e/titleBar.test.tsx`  
Title override (`HAJ | Registration`) and pathname-derived title (`HAJ | About`) via `setMockRoute`.

### E14 — `calendar.test.tsx` — seven-day row (ST)

**File:** `__tests__/e2e/calendar.test.tsx`  
`Calendar` shows **Next 7 days** and **Today** chip for fixture user.

### E15 — `calendar.test.tsx` — day modal (ST)

Press **Today** → modal title **Doses for Today** and medication rows (e.g. Estradiol).

### E16 — `notepadNav.test.tsx` — empty state (EP)

**File:** `__tests__/e2e/notepadNav.test.tsx`  
User with no notes → **No notes yet.**

### E17 — `notepadNav.test.tsx` — notes navigation (ST)

Six notes → card press `/(tabs)/notes/{id}`; **View more** → `/(tabs)/notes`.

### E18 — `timeSelector.test.tsx` — modal visible (ST)

**File:** `__tests__/e2e/timeSelector.test.tsx`  
`TimeSelector` with `visible` shows **Schedule time** and **Cancel**.

### E19 — `timeSelector.test.tsx` — commit time (ST)

Select hour **3**, minute **30**, **PM**, **Done** → `onSelect("15:30")` and `onClose`.

### E20 — `recoveryPhraseStep.test.tsx` — recovery phrase (ST)

**File:** `__tests__/e2e/recoveryPhraseStep.test.tsx`  
Fixed test mnemonic renders numbered words; **Copy phrase** calls `expo-clipboard`; acknowledgment checkbox toggles `checked` state.

### E21 — `preferencesStep.test.tsx` — preferences (DTT / ST)

**File:** `__tests__/e2e/preferencesStep.test.tsx`  
Theme preset **Dark**, **Discrete mode** switch, and **Doses to create per new dosage** input invoke `onSafeChange` / `onSecureChange`.

### E22 — `registrationForm.test.tsx` — username validation (BVA / ST)

**File:** `__tests__/e2e/registrationForm.test.tsx`  
`RegistrationForm` step 1: empty username + **Next** → **Username is required**.

### E23 — `registrationForm.test.tsx` — full wizard (ST)

Mocks database, mnemonic, biometrics, and preference stores. Flow: username → pronouns → preferences (dark theme) → recovery acknowledge → PIN **123456** → mocked save → **Welcome Sam** → **Sign in** navigates to `/login`.

### E24 — `quickExitListener.test.tsx` — gyroscope hook (integration)

**File:** `__tests__/e2e/quickExitListener.test.tsx`  
`QuickExitGyroscopeListener` renders `null` and calls mocked `useQuickExitGyroscope`.

---

## Maintenance notes

- Add new unit tests beside the module they cover in `__tests__/unit/`.
- Add screen or component flows in `__tests__/e2e/` and extend mocks in `jest.setup.ts` or per-file `jest.mock` as needed.
- Use `setMockRoute(pathname, segments)` when testing `TitleBar` route titles or tab-only logo behaviour.
- For `RegistrationForm` saves, mock `@/database/database`, `@/service/mnemonicCrypto`, and `@/stores/safePreferencesStore.getSafePreferences` so recovery-step styling does not hit real storage.
- If you adopt `styled-components`, `jest-styled-components` is already imported in setup for snapshot style diffs.
- For true on-device E2E later, consider [Maestro](https://maestro.mobile.dev/) or [Detox](https://wix.github.io/Detox/); keep this Jest suite as fast regression coverage.
