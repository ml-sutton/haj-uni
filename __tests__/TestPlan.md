# HAJ Test Plan

This plan defines **48 tests** for the HAJ (Hormone Administration Journey) Expo app: **24 unit tests** and **24 end-to-end (integration) tests**. Unit tests focus on pure `utils/` and `const/` logic; e2e tests exercise components and screens in Jest. Techniques used include **Boundary Value Analysis (BVA)**, **Equivalence Partitioning (EP)**, **Decision Table Testing (DTT)**, and **State Transition (ST)** testing.

| ID | Type | Feature / module | Technique | Objective |
|----|------|------------------|-----------|-----------|
| **U1** | Unit | `utils/geo` — `distanceMeters` | BVA | Verify distance is **0 m** when origin and destination are identical (lower boundary of “same point”). |
| **U2** | Unit | `utils/geo` — `formatDistance` | BVA | At the **999 m / 1000 m** boundary, output switches from metres to kilometres with one decimal place. |
| **U3** | Unit | `utils/geo` — `formatDuration` | EP | **Short walk** partition (&lt; 60 min) vs **long walk** partition (≥ 60 min, with/without remainder minutes). |
| **U4** | Unit | `utils/geo` — `findClosestPharmacy` | ST | From “user at origin” with multiple pharmacies, transition to “nearest selected” with correct `distanceMeters`. |
| **U5** | Unit | `utils/medicationSupply` — `isMedicationSupplyDepleted` | BVA | **Quantity 0** and **negative** (depleted) vs **quantity 1** (in stock). |
| **U6** | Unit | `utils/medicationSupply` — `medicationsAfterDoseTaken` | DTT / ST | When dose is taken: quantity decrements, `takenTime` set; other medications unchanged. |
| **U7** | Unit | `utils/batteryPolicy` — `formatBatteryPercent` | EP | Representative fractions: empty, below threshold display, full charge. |
| **U8** | Unit | `utils/batteryPolicy` — `isBatteryTooLowForLocation` | DTT | Rows: below 30%, at 30%, above 30%, unknown level (−1), API unavailable. |
| **U9** | Unit | `const/greetings` — `getGreeting` | DTT / EP | Hour partitions: morning [0–11], afternoon [12–16], evening [17–20], late night [21–23]. |
| **U10** | Unit | `service/rewardedAdService` — `getRewardedAdUnitId` | EP | Returns `EXPO_PUBLIC_ADMOB_REWARDED_AD_UNIT_ID` from env; empty when unset. |
| **U11** | Unit | `service/rewardedAdService` — `isRewardedAdSupported` | EP | **Native** partition (iOS, Android) vs **unsupported** partition (web). |
| **U12** | Unit | `utils/doseQueries` — `getDoseActiveWindow` | BVA | Active window starts **5 min** before and ends **10 min** after `scheduledTime`. |
| **U13** | Unit | `utils/doseQueries` — `isUntakenDoseInActiveWindow` | DTT | Taken doses excluded; untaken only **inside** window. |
| **U14** | Unit | `utils/doseQueries` — `findActiveUntakenDose` | ST | Among active untaken doses, returns **earliest** `scheduledTime`. |
| **U15** | Unit | `utils/doseQueries` — `findDoseById` | EP | Known `doseId` found; unknown id returns `null`. |
| **U16** | Unit | `utils/doseQueries` — `flattenDosagesFromMedications` | EP | Flattens all dosages preserving medication order. |
| **U17** | Unit | `utils/medicationSupply` — `getDepletedMedications` | EP | Filters to `quantity <= 0` only (pairs with **E3–E4**). |
| **U18** | Unit | `utils/medicationSupply` — `medicationsAfterDoseUntaken` | ST | Undo: `takenTime` cleared, quantity **+1** (pairs with supply UI). |
| **U19** | Unit | `utils/id` — `generateId` | EP | Id format `timestamp-random`; successive calls differ. |
| **U20** | Unit | `utils/openMapsDirections` | ST | Native maps URL when `canOpenURL`; web fallback otherwise (pairs with **E3**). |
| **U21** | Unit | `const/notificationMessages` | DTT / EP | Discrete vs standard header/body partitions (pairs with **E6**). |
| **U22** | Unit | `const/ingestionGuidance` — `getIngestionGuidance` | EP | Each {@link IngestionMethod} returns headline + steps; oral mentions water. |
| **U23** | Unit | `dateSelector` — `parse24h` / `to24h` / `roundToStep` | BVA / EP | 24h ↔ 12h conversion and 5-minute snapping (pairs with **E18–E19**). |
| **U24** | Unit | `registrationTypes` defaults | EP | `PIN_LENGTH`, empty form, safe/secure preference defaults (pairs with **E22–E23**). |
| **E1** | E2E | `app/getStarted` | ST | Initial onboarding screen shows title, subtitle, and **Dive in** CTA. |
| **E2** | E2E | `app/getStarted` → register | ST / flow | Pressing **Dive in** triggers navigation to `/register`. |
| **E3** | E2E | `FindPharmaciesButton` (compact) | ST | Compact CTA visible; press navigates to pharmacy map with encoded medication params. |
| **E4** | E2E | `FindPharmaciesButton` (banner) | ST | Depleted-supply banner shows medication name and 2 km copy. |
| **E5** | E2E | `Welcome` home card | Integration / ST | Authenticated home summary shows greeting, username, next dose name, adherence %. |
| **E6** | E2E | `app/login` | ST | Login bootstrap completes; PIN field, hints, and **Log in** affordance are shown. |
| **E7** | E2E | `SupportUsAdButton` | ST | On supported platforms, button shows **Support us by viewing an ad** when a rewarded ad is loaded; hidden on web. |
| **E8** | E2E | `SupportUsAdButton` → show ad | ST | Pressing the ready button calls `show`; while loading, press is disabled and `show` is not invoked. |
| **E9** | E2E | `app/(tabs)/settings/about` | Integration / ST | About screen renders app copy and the rewarded-ad support button. |
| **E10** | E2E | `UsernameStep` | BVA / ST | Username field, placeholder, and validation error when `error` is set. |
| **E11** | E2E | `PronounsStep` | ST | Empty placeholder; modal opens; toggling `they/them` updates display text. |
| **E12** | E2E | `PinStep` | BVA / ST | Label, hint, and masked dots fill as digits are entered (up to 6). |
| **E13** | E2E | `TitleBar` | ST / EP | Title override renders; pathname-derived title for settings route. |
| **E14** | E2E | `Calendar` | ST | Seven-day row shows **Today** chip and **Next 7 days** heading. |
| **E15** | E2E | `Calendar` modal | ST | Pressing **Today** opens modal with scheduled dose or empty copy. |
| **E16** | E2E | `NotepadNav` empty | EP | No notes shows **No notes yet.** |
| **E17** | E2E | `NotepadNav` notes | ST | Recent note cards navigate to detail; **View more** when &gt;5 notes. |
| **E18** | E2E | `TimeSelector` | ST | Modal shows **Schedule time** when `visible` is true. |
| **E19** | E2E | `TimeSelector` commit | ST | Selecting hour/minute/PM and **Done** calls `onSelect` with 24h time. |
| **E20** | E2E | `RecoveryPhraseStep` | ST | Phrase words render; copy sets clipboard; acknowledgment checkbox toggles. |
| **E21** | E2E | `PreferencesStep` | DTT / ST | Appearance presets and privacy toggles update preference callbacks. |
| **E22** | E2E | `RegistrationForm` | BVA / ST | Empty username blocks **Next** with required error. |
| **E23** | E2E | `RegistrationForm` flow | ST | Username → pronouns → preferences → recovery → PIN → welcome (mocked save). |
| **E24** | E2E | `QuickExitGyroscopeListener` | Integration | Mounts without UI; wires gyroscope hook (mocked). |

## Technique reference

| Abbreviation | Name | How it is applied here |
|--------------|------|-------------------------|
| **BVA** | Boundary Value Analysis | Values at edges of valid ranges (0 m distance, 999/1000 m, quantity 0/1, battery 30% threshold, empty vs set AdMob unit id). |
| **EP** | Equivalence Partitioning | Groups of inputs expected to behave alike (short vs long duration, greeting time bands, native vs web ad support, dev vs prod ad unit id). |
| **DTT** | Decision Table Testing | Combinations of conditions → outcomes (battery level vs “too low”; hour → greeting). |
| **ST** | State Transition | UI or data moves from one state to another (onboarding → register; dose untaken → taken; map navigation; ad loading → ready → show). |

## Test environment

- **Runner:** Jest 29 with `jest-expo` preset (Expo SDK 54).
- **Component tests:** `@testing-library/react-native`.
- **Styled output:** `jest-styled-components` is configured for future styled-component snapshots (app UI currently uses `StyleSheet`).
- **AdMob:** `react-native-google-mobile-ads` is mocked globally in `jest.setup.ts`; component tests stub `useRewardedAd` for deterministic ad states.
- **Command:** `npm test`

## Out of scope (this plan)

- Live Firebase / Firestore calls.
- Real device GPS, OSRM, or Google Directions APIs.
- Live AdMob network requests or real rewarded-ad playback (requires dev client / release build).
- Detox / Maestro device farm runs (integration tests simulate user flows in Jest).
