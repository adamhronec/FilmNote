# FilmNote – Implementation Design Document

## 1. Purpose

This document is the implementation blueprint for the **FilmNote** iOS application.

It is intended to be passed directly to an LLM or developer who will implement the MVP. The implementation should follow this document closely and avoid adding functionality that is not explicitly required.

FilmNote is an offline iOS application for analog photographers. It allows a photographer to create a film roll and record each analog shot together with:

- a reference image captured with the iPhone camera,
- aperture,
- shutter speed,
- an optional note,
- an automatically assigned frame number.

The main purpose is to let the photographer review the camera settings used for a specific analog photograph after the film has been developed.

---

# 2. MVP Success Criteria

The MVP is complete only when the user can:

1. create a film roll,
2. define its ISO and number of exposures,
3. open the film roll,
4. create a new shot,
5. capture a reference image,
6. save aperture and shutter speed,
7. optionally save a note,
8. automatically assign a frame number,
9. view previously recorded shots,
10. close and reopen the application without losing stored data.

Every implementation decision should prioritize these ten requirements. Section 30 contains the detailed acceptance criteria from the project specification (AT-01 through AT-21); the same IDs are used in the step completion conditions in Section 29.

---

# 3. Scope

## 3.1 Included in MVP

The MVP must include:

- film roll creation,
- film roll list,
- film roll detail,
- local persistence,
- automatic frame counting,
- shot creation,
- reference image capture using the device camera,
- aperture selection,
- shutter speed selection,
- optional note,
- shot detail,
- previously recorded shot list,
- basic input validation,
- camera permission handling,
- prevention of additional shots when a film is full.

## 3.2 Explicitly Out of Scope

Do **not** implement the following as part of the MVP:

- light meter,
- GPS or location storage,
- cloud synchronization,
- user accounts,
- authentication,
- backend API,
- social features,
- likes or comments,
- photo sharing,
- negative scanning,
- photo editing or filters,
- film development calculations,
- statistics or analytics,
- direct connection to an analog camera,
- automatic recognition of camera settings,
- multiple-device synchronization,
- custom film stock database,
- advanced search or filtering,
- editing or deleting existing film rolls or shots.

The architecture should not be over-engineered for these future features.

The light meter may be added later as a separate extension after the MVP is complete.

---

# 4. Technical Stack

Use the following technologies:

- TypeScript
- React Native
- Expo
- Expo Router
- expo-sqlite
- expo-camera
- expo-file-system
- Node.js / npm
- Git / GitHub

## Development Environment

Primary development environment:

- Windows
- VS Code
- Node.js LTS
- Expo CLI

The application should be runnable during development using:

- Android Emulator on Windows,
- physical Android device,
- Expo web where the feature supports it,
- physical iPhone through an Expo-compatible development workflow.

A local iOS Simulator is not required because development is performed on Windows. The target platform is iOS, and a physical iPhone is required for final device acceptance. Android and web may assist development but are not independent MVP delivery targets; web compatibility is not required for native camera or SQLite functionality. Use an independently launchable iOS build for the offline acceptance test.

## External Dependencies

Prefer Expo SDK packages and avoid unnecessary third-party dependencies. Install the Expo Router and other required peer dependencies using the SDK-compatible Expo installation workflow (including expo-constants and expo-linking where required). Verify dependency compatibility with the chosen Expo SDK.

---

# 5. High-Level Architecture

Use a simple React Native architecture.

React Native Screens
        |
        v
React Hooks / Component State
        |
        v
Data Access Layer
        |
        v
SQLite Database

Camera flow:

Add Shot Screen
        |
        v
Expo Camera
        |
        v
Temporary image URI
        |
        v
Expo FileSystem
        |
        v
Permanent local image
        |
        v
Image URI stored in SQLite

---

# 6. Recommended Project Structure

Use a structure similar to:

```text
FilmNote/
│
├── src/
│   ├── app/
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   │
│   │   ├── film/
│   │   │   ├── new.tsx
│   │   │   └── [id]/
│   │   │       ├── index.tsx
│   │   │       └── shot/
│   │   │           └── new.tsx
│   │   │
│   │   └── shot/
│   │       └── [id].tsx
│   │
│   ├── components/
│   │   ├── FilmRollRow.tsx
│   │   ├── ShotRow.tsx
│   │   └── SettingPicker.tsx
│   │
│   ├── database/
│   │   ├── database.ts
│   │   └── migrations.ts
│   │
│   ├── services/
│   │   ├── camera.ts
│   │   └── imageStorage.ts
│   │
│   ├── constants/
│   │   └── cameraSettings.ts
│   │
│   └── types/
│       ├── FilmRoll.ts
│       └── Shot.ts
│
├── app.json
├── package.json
├── tsconfig.json
├── project.md
├── SPEC.md
├── design.md
└── README.md
```

Do not create additional layers unless the implementation genuinely requires them.

---

# 7. Data Model

The application has two persistent entities:

1. `FilmRoll`
2. `Shot`

The relationship is:

```text
FilmRoll 1 ---- * Shot
```

One film roll contains many shots.

Each shot belongs to one film roll. The film ISO is read through this relationship; it is not separately entered or duplicated in each shot. Used and remaining frame counts are derived from persisted shots, not stored as independent counters. Enable SQLite foreign-key enforcement on every connection used for writes.

---

# 8. FilmRoll Model

```
CREATE TABLE film_rolls (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    iso INTEGER NOT NULL,
    total_frames INTEGER NOT NULL,
    created_at TEXT NOT NULL
);
```

---

# 9. Shot Model

```
CREATE TABLE shots (
    id TEXT PRIMARY KEY NOT NULL,
    film_roll_id TEXT NOT NULL,
    frame_number INTEGER NOT NULL,
    aperture TEXT NOT NULL,
    shutter_speed TEXT NOT NULL,
    note TEXT,
    created_at TEXT NOT NULL,
    reference_image_uri TEXT NOT NULL,

    FOREIGN KEY (film_roll_id)
        REFERENCES film_rolls(id)
        ON DELETE CASCADE,

    UNIQUE (film_roll_id, frame_number)
);
```

Generate the next frame number as one plus the highest saved frame number for that film (or 1 when no shots exist) and insert the shot within one atomic, serialized database operation. Check that the film exists, that the next number is within its exposure capacity, and that required fields and predefined settings are valid. The unique constraint is a final safeguard, not a substitute for the capacity check. Concurrent attempts must never create duplicate frame numbers or exceed capacity. Use parameterized queries. Foreign-key cascade is a database integrity safeguard; no film or shot deletion UI is required in the MVP.

---

# 10. Reference Image Storage

Reference images must be stored as files in the application's persistent document directory.

After taking a photo with `expo-camera`:

1. receive the temporary image URI from `takePictureAsync` and display a preview,
2. keep the current image as draft form state until Save Shot (retaking replaces the draft only after successful capture),
3. on Save Shot, create a unique filename and copy the chosen image into the application document directory using `expo-file-system`, unless it was already safely staged there,
4. verify that the permanent file exists and is readable before committing a shot record,
5. store the permanent, resolvable file URI in `shots.reference_image_uri` within the shot insert,
6. use this URI to display thumbnails and the full reference photo later.

The form and preview are not a saved shot. Retain the valid draft while a save can still be retried. Clean up app-owned draft or failed-save files where safe; never delete a file referenced by an already committed shot. On a database failure before commit, do not leave a partial shot or consume a frame; remove any newly created unreferenced permanent copy where possible. If navigation fails after commit, preserve the saved row and image. If the stored file is unexpectedly missing on read, show a placeholder and retain the metadata.

Do not store full image data directly in SQLite.

The image must remain available after the application is terminated and reopened.

---

# 11. Static Camera Setting Values

Use predefined values instead of free-text input.

## ISO Values

Required predefined choices:

```
export const ISO_VALUES = [50, 100, 200, 400, 800, 1600, 3200];
```

## Film Exposure Counts

For the MVP:

```
export const EXPOSURE_COUNTS = [24, 36];
```

Optionally include `12` if desired, but it is not required.

## Aperture Values

Required predefined choices:

```
export const APERTURE_VALUES = [
  "f/1.4", "f/2", "f/2.8", "f/4", "f/5.6",
  "f/8", "f/11", "f/16", "f/22"
];
```

## Shutter Speed Values

Required predefined choices:

```
export const SHUTTER_SPEED_VALUES = [
  "1s", "1/2", "1/4", "1/8", "1/15",
  "1/30", "1/60", "1/125", "1/250",
  "1/500", "1/1000"
];
```

These values may live in:

```text
src/constants/cameraSettings.ts
```

---

# 12. App Entry Point

Expo Router will use `src/app/_layout.tsx` as the root application layout.

The root layout is responsible for:

- initializing the SQLite database,
- running database migrations,
- configuring the navigation stack.

The initial route is:

`src/app/index.tsx`

which displays the Film Roll List. While initialization is pending, show a loading state; if it fails, show an understandable error and a way to retry or recover rather than leaving a blank screen. Run migrations idempotently and preserve existing data.

---

# 13. Screen 1 – Film Roll List

File:

```text
src/app/index.tsx
```

## Purpose

Display all previously created film rolls and allow the user to create a new one.

## Data

Load film rolls from SQLite through the data access layer.

Sort film rolls by creation date, newest first. Refresh data when the list regains focus after film creation or shot changes, so displayed frame counts do not remain stale.

## UI

Navigation title:

```text
FilmNote
```

Main content:

- list of film rolls,
- each row shows:
  - film name,
  - ISO,
  - used / total frames,
- add button in toolbar.

Example:

```text
FilmNote

Kodak Gold 200
ISO 200
12 / 36 frames

Ilford HP5 Plus
ISO 400
5 / 36 frames
```

## Empty State

If there are no film rolls:

```text
No film rolls yet

Create your first film roll to start recording shots.

[ Add Film ]
```

## Interactions

Tap film roll:

```text
navigate to /film/[id]
```

Tap `+`:

```text
navigate to /film/new
```

---

# 14. Screen 2 – Add Film

File:

```text
src/app/film/new.tsx
```

## Purpose

Create a new `FilmRoll`.

## Fields

### Film Name

Required.

Use:

```text
TextInput
```

Example:

```text
Kodak Gold 200
```

### ISO

Required.

Use a picker based on predefined ISO values.

Default may be:

```text
200
```

### Number of Exposures

Required.

Use:

```text
24
36
```

Default may be:

```text
36
```

## Actions

Toolbar:

```text
Cancel
Save
```

or a visible primary button:

```text
Create Film
```

## Validation

`Save` must be disabled when the trimmed film name is empty.

ISO and exposure count must be valid predefined selections before saving. Defaults are allowed, but explicit selections must be saved as selected. Validate the same values at the data access boundary. Prevent repeated submissions while a save is in progress.

## Save Behavior

On save:

1. trim film name,
2. create the `FilmRoll` record with a unique ID, the selected ISO and exposure count and an automatic creation date,
3. insert it into SQLite through the data access layer,
4. return to the Film Roll List.

The newly created roll must immediately appear in the Film Roll List with zero used frames. Wait for the database insert to complete before navigating; do not navigate twice. If the write fails, display an error and allow the user to retry or cancel without inserting a duplicate roll. Cancel before saving creates no data.

---

# 15. Screen 3 – Film Roll Detail

File:

```text
src/app/film/[id]/index.tsx
```

## Purpose

Display one film roll and all shots belonging to it.

## Header

Display:

- film name,
- ISO,
- used frames,
- total frames,
- remaining frames (derived from total minus used).

Example:

```text
Kodak Gold 200
ISO 200

12 / 36 frames used
24 frames remaining
```

## Shot List

Display shots ordered by frame number.

Required order:

```text
highest frame number first
```

because the newest shot is most relevant while actively photographing.

Each row displays:

- reference image thumbnail,
- `Frame X`,
- aperture,
- shutter speed.

Example:

```text
[thumbnail]  Frame 12
             f/5.6 · 1/250
```

Tap a row to navigate to `/shot/[id]`.

## Add Shot Button

Display a clearly visible action:

```text
Add Shot
```

It may be:

- toolbar button,
- bottom button,
- floating-style button.

Keep it obvious.

## Film Full Behavior

If the derived film state indicates that all frames have been used, disable the Add Shot action.

Display:

```text
Film completed – all frames have been used.
```

Do not allow the user to create frame `totalFrames + 1`. Refresh the roll and shots on focus, especially after returning from Add Shot. If the film does not exist, show a recoverable not-found state rather than a form or unrelated record.

---

# 16. Screen 4 – Add Shot

File:

```text
src/app/film/[id]/shot/new.tsx
```

## Purpose

Capture the minimum information needed for one analog exposure.

This is the most important workflow in the application.

The screen must minimize typing and interactions.

## Displayed Frame Number

At the top show:

```text
Frame 13
```

The frame number is calculated automatically from the film roll's saved shots. The initial display is provisional; the data access layer assigns the authoritative number atomically during insertion. The user cannot manually edit it. If the roll is full or missing, do not display a next frame number or offer capture/save controls; show an explanation and a return action.

## Reference Image

A reference image is required for the MVP.

Before capture:

```text
[ Take Reference Photo ]
```

After capture:

- show image preview,
- show option to retake the image.

Example:

```text
[ image preview ]

[ Retake Photo ]
```

## Aperture

Required.

Use a picker, menu, horizontal selector, or wheel picker using `APERTURE_VALUES`.

The selected value must be obvious.

## Shutter Speed

Required.

Use a picker, menu, horizontal selector, or wheel picker using `SHUTTER_SPEED_VALUES`.

## Note

Optional.

Use a React Native `TextInput`.

A multiline `TextInput` may be used if a larger note field is preferred.

Placeholder:

```text
Optional note
```

Do not require note content.

## Save Button

The Save Shot button is enabled only if:

```text
valid captured reference image exists
AND aperture is a supported value
AND shutter speed is a supported value
AND an existing film has available capacity
AND no save or capture operation is in progress
```

## Save Logic

On save:

1. accept only one in-flight submission; revalidate the existing film, required settings and reference image,
2. persist the final reference image and verify its permanent URI (Section 10),
3. trim the note and convert an empty note to `null`,
4. create the shot with an automatic timestamp and associate it with the current film using `film_roll_id`,
5. within one atomic database operation, recheck film capacity, assign the authoritative next frame number and insert the shot,
6. wait for the successful commit and return to the correct Film Roll Detail exactly once,
7. refresh the film detail, its shot list and frame counts.

Prevent duplicate taps and competing back/navigation actions while a save is in progress. Do not block the intentional navigation after a successful save. If writing fails before commit, show feedback and allow retry or cancellation without consuming a frame. If navigation fails after commit, retain the successful save and offer a way to return to the detail without resubmitting. Canceling an unsaved form creates no shot. The Film Roll Detail screen must immediately show the new shot.

---

# 17. Camera Capture


Use `expo-camera`.

The Add Shot screen opens a camera view using `CameraView`.

Camera permission must be requested using Expo Camera permission APIs.

After capture:

1. receive the temporary URI and show the preview on Add Shot,
2. allow canceling or retaking without creating a database record,
3. replace an existing preview only after a successful new capture; preserve it on cancel or failure,
4. persist the chosen reference image and database record only during Save Shot, as described in Sections 10 and 16.

The application must handle denied permission, unavailable camera and capture failures without crashing. Request camera access only for the active capture workflow, with a clear explanation and retry/settings guidance when applicable. Do not request microphone or location access.

Before and after asynchronous permission/capacity checks, ensure the Add Shot screen is still active and its film exists and is not full. Do not request permission or open the camera after leaving Add Shot. Refresh film state on return from permission/capture, even when denied or canceled; if the film became full, show the full-film state.

---

# 18. Screen 5 – Shot Detail

File:

```text
src/app/shot/[id].tsx
```

## Purpose

Allow the photographer to review the data previously recorded for a frame.

## Display

Show:

- large reference image,
- frame number,
- film name,
- film ISO,
- aperture,
- shutter speed,
- note if present,
- date/time.

Example:

```text
Frame 12

[ reference image ]

Kodak Gold 200
ISO 200

Aperture
f/5.6

Shutter Speed
1/250

Note
Subject in shade

13 Nov 2026, 14:32
```

If note is `null`, omit the Note section. If the reference image is unavailable, display a placeholder or explanation while preserving all other metadata. If the shot ID is invalid or missing, show an understandable error and a return action.

## Editing

Editing an existing shot is outside the MVP.

## Deleting

Deleting an existing shot is outside the MVP.

---

# 19. Navigation

/                         Film Roll List
/film/new                 Add Film
/film/[id]                Film Roll Detail
/film/[id]/shot/new       Add Shot
/shot/[id]                Shot Detail

After successful Add Film, return to Film Roll List. After successful Add Shot, return to the corresponding Film Roll Detail. Use normal back navigation for canceling forms and reviewing details. Resolve route parameters against persisted data before displaying record-specific actions. Prevent duplicate or competing navigation during asynchronous writes.

---

# 20. State Management

Use standard React state and hooks.

Use:

- `useState` for temporary form state,
- `useEffect` where lifecycle synchronization is required,
- route parameters from Expo Router,
- SQLite queries for persistent application data.

Do not introduce Redux, Zustand or another global state library unless a
clear requirement appears later.

Persistent film and shot data must never exist only in component state. Keep transient capture/form state separate from persisted records. Reload relevant data when a screen regains focus; ignore stale asynchronous results after unmount or loss of focus.

---

# 21. Persistence Behavior

All film rolls and shots must remain available after:

- closing a screen,
- closing the application,
- terminating and reopening the application.

FilmRoll metadata
        ↓
     SQLite

Shot metadata
        ↓
     SQLite

Reference photo
        ↓
Expo FileSystem
        ↓
permanent URI
        ↓
stored in shots.reference_image_uri

## Persistence Test

A required manual test:

1. create film roll,
2. add shot,
3. verify it appears,
4. fully terminate FilmNote,
5. reopen FilmNote,
6. verify film roll still exists,
7. open it,
8. verify shot and image still exist.

Passing this test on a physical iPhone is required for MVP completion. Extend it to verify the exact saved values, notes, counts, thumbnails and the next frame number after relaunch (AT-11). Do not clear app data or reinstall during this test. Test the same core flow without internet in an independently launchable iOS build (AT-19); a development server connection is not part of the product requirement.

---

# 22. Validation Rules

## Film Roll

Film name:

```text
required
```

ISO:

```text
required and selected from predefined values
```

Exposure count:

```text
required and selected from predefined values
```

## Shot

Reference image:

```text
required
```

Aperture:

```text
required
```

Shutter speed:

```text
required
```

Note:

```text
optional
```

Frame number:

```text
automatic
```

ISO:

```text
inherited from FilmRoll
```

Validate trimmed non-empty names, supported ISO/exposure counts and supported aperture/shutter values at both the UI and data access boundary. The shot must reference a valid existing film and a readable persistent image at commit; capacity and uniqueness must be enforced atomically in the database operation. Run these checks regardless of the screen state or route used.

---

# 23. Error Handling

The MVP must handle common errors gracefully.

## Camera Permission Denied

Show an understandable message explaining why permission is needed:

```text
Camera access is required to capture a reference image.
```

Provide a retry action when permission can be requested again, or an option to open device settings when applicable:

```text
Open Settings
```

## Camera Unavailable

Show:

```text
Camera is not available on this device.
```

Do not crash.

## Full Film

Show:

```text
Film completed – all frames have been used.
```

Disable Add Shot.

## Invalid Film Name

Disable Save until a non-empty name is entered.

## Missing Shot Fields

Disable Save Shot until all required fields are present and valid.

## Invalid or Stale Route

Show a not-found or full-film state as appropriate and provide a safe return action. Do not open the camera or save for an invalid or full roll.

## Missing Reference Image

Show a placeholder in film and shot detail when a previously saved file is missing or unreadable. Preserve the shot metadata.

## Storage, Initialization or Capture Failure

Show an understandable error and a way to retry or leave. Do not create incomplete records, consume unused frames or delete committed shot images. If a valid preview exists, keep it when a retake fails or is canceled.

## In-Flight Operations

Disable repeat submissions while saving and prevent competing navigation. Ignore stale asynchronous results when the initiating screen is no longer active. Revalidate capacity after permission/capture results and before insertion.

---

# 24. Empty States

## No Film Rolls

Show:

```text
No film rolls yet

Create your first film roll to start recording shots.

[ Add Film ]
```

## Film With No Shots

Show:

```text
No shots recorded yet.

[ Add Shot ]
```

The user should always know what action to take next.

---

# 25. Visual Design

The MVP should use simple, platform-appropriate React Native styling.

Priorities:

1. usability,
2. speed,
3. readability,
4. consistency.

Use:

- system fonts,
- standard navigation headers,
- simple forms and lists,
- standard buttons and touchable controls,
- platform-compatible icons where useful.

Do not spend implementation time on a custom design system before MVP functionality works. Respect iOS safe-area insets and navigation header layout; titles must not overlap forms. Ensure Add Film and Add Shot scroll as necessary and stay usable with the keyboard open. Primary actions must remain reachable, including on smaller screens. Verify these behaviors on the iPhone rather than only in a web preview.

## Suggested Icons

Possible icon concepts:

```text
film
camera
plus
image
aperture
clock
note
```

Use them only where they improve clarity.

---

# 26. Accessibility

Use standard React Native accessibility properties and platform-native behavior.

Ensure:

- buttons have text labels or accessibility labels,
- reference images have reasonable accessibility descriptions,
- text scaling is supported where practical,
- controls are not identified only by color,
- touch targets use appropriate mobile sizing.

Basic accessibility behavior above is required for MVP acceptance (AT-20); advanced accessibility customization is not required.

---

# 27. Performance Constraints

This is a small local application.

No advanced optimization is required.

However:

- use reasonable camera capture quality or resize/compress reference images before persistence where necessary,
- do not store unnecessary duplicate image versions,
- do not run expensive camera processing in the background,
- avoid loading full-resolution images when only thumbnails are needed if performance becomes an issue.

For the expected number of film rolls and shots, expo-sqlite and local file storage are sufficient.

---

# 28. Privacy

The MVP stores all information locally.

No user data is uploaded to a server.

The app does not require:

- account registration,
- internet access,
- analytics SDK,
- advertising SDK.

Camera access is used only to create reference images. The MVP must not request microphone or location permission. All mandatory user flows must operate without a network connection in an independently launchable device build.

This should remain true for the MVP.

---

# 29. Implementation Order

The LLM/developer should implement the application in this order. Each step has its own measurable Definition of Done. A step is done only when its listed deliverables and checks pass. Intermediate checks cover only the functionality available at that step; later steps must complete the remaining acceptance criteria. These are completion conditions, not claims that the steps have already been completed. Steps may be grouped into a coherent implementation task without changing the order or dropping individual completion conditions.

## Step 1 – Project Setup

- create Expo React Native project with TypeScript,
- configure Expo Router,
- install expo-sqlite,
- install expo-camera,
- install expo-file-system and the SDK-compatible required peer dependencies,
- create the required project structure,
- verify the project starts successfully on Windows.

**Done when:**

- Dependencies install cleanly from the project package manifest and lockfile, required Expo peer dependencies are present, and the project has the required structure and navigation entry point.
- TypeScript checking passes and Metro starts without a fatal error; a development device or emulator can open the initial screen in the Windows development workflow.
- Record the actual Windows/device check separately if implementation is performed in Linux. A Linux export or Metro startup alone does not satisfy the Windows check.

## Step 2 – Database and Data Models

- initialize SQLite,
- enable foreign keys,
- create database migrations,
- create `film_rolls` table,
- create `shots` table,
- define TypeScript interfaces,
- implement basic database access functions.

**Done when:**

- Database initialization and repeated migrations succeed without deleting existing data; foreign keys are enabled.
- Both tables and TypeScript interfaces match Sections 7–9, and basic create/read queries work using parameterized SQL with a test SQLite database.
- An empty roll has zero used frames; shots are linked to the intended roll, and invalid foreign keys or duplicate (film, frame) pairs are rejected. The complete atomic capacity behavior is verified in Step 9 (AT-08, AT-10).

## Step 3 – Film Roll List

- implement `src/app/index.tsx`,
- load film rolls from SQLite,
- implement empty state,
- implement navigation.

**Done when:**

- The root route reads persisted rolls rather than mock records, shows the empty state, and renders name, ISO and used/total count, newest first (AT-13).
- The Add Film action and tapping a film navigate to the correct routes. Temporary destination screens are allowed at this stage only; Step 4 and Step 5 implement their final behavior.
- Loading and database errors do not leave a blank screen; list data refreshes on focus.

## Step 4 – Add Film

- film name input,
- ISO selection,
- exposure count selection,
- validation,
- SQLite persistence.

**Done when:**

- A valid name, ISO and exposure count create one real SQLite roll and return to the refreshed list (AT-01).
- Blank/whitespace names and unsupported settings cannot be saved, selected values are persisted, and cancel creates no roll (AT-14).
- Rapid taps do not duplicate a roll; failed writes are reported, with retry or cancellation available (film-creation portion of AT-16).

## Step 5 – Film Roll Detail

- load selected film,
- display film information,
- calculate used and remaining frames,
- load shots,
- Add Shot action.

**Done when:**

- Selecting an existing roll displays its correct name, ISO, total, used and remaining frames and only its own shot records (AT-02).
- A roll with no shots has an empty state and accessible Add Shot action; a full roll shows its full state and cannot open Add Shot through the normal action (UI portion of AT-10).
- Detail reloads when focused, and a missing/invalid film ID has a safe error state (film-detail portion of AT-17). Full shot-row rendering and shot detail are verified in Step 8.

## Step 6 – Add Shot Without Camera

- automatic frame number,
- aperture selection,
- shutter speed selection,
- optional note,
- temporary development image only for controlled development/testing if necessary.

**Done when:**

- Add Shot for an existing non-full roll displays a read-only next frame number, predefined exposure choices and an optional note (AT-03; settings portion of AT-05).
- Canceling an unsaved form creates no record and consumes no frame. A missing or full film cannot proceed.
- If a development image is used for testing, it is explicitly test-only. No production save can succeed with a placeholder or missing image. Full save and actual camera acceptance remain pending until Step 7.

## Step 7 – Camera and Image Storage

- camera permission,
- CameraView,
- image capture,
- image preview,
- copy image to persistent document storage,
- complete shot persistence and save the permanent image URI with Shot.

**Done when:**

- On a physical iPhone, the camera opens after permission, captures a real image, previews it and supports retaking/canceling without creating a shot (AT-04, AT-12, AT-15).
- Saving valid settings and a reference photo stores a readable permanent image and one associated SQLite shot, including its timestamp and optional note, then returns to the refreshed film detail (AT-05, AT-06, AT-07).
- A denied/unavailable camera or image write failure produces feedback; a temporary URI, placeholder or missing image is never committed. If device access is unavailable, mark these device checks pending, not passed.

## Step 8 – Shot List and Detail

- ShotRow,
- image thumbnails,
- shot navigation,
- shot detail screen.

**Done when:**

- Film detail shows its own saved shots in descending frame order, with thumbnails, frame number, aperture and shutter speed.
- Tapping a shot opens its detail with all required saved values; a blank note is omitted, and normal back navigation returns to the film (AT-09, AT-07).
- Missing shot IDs and missing saved images display safe error/placeholder states without losing metadata (shot-detail portion of AT-17, AT-18).

## Step 9 – Validation and Edge Cases

- prevent film overflow,
- required-field validation,
- camera permission errors,
- missing image handling,
- empty states,
- stale routes and asynchronous operations,
- duplicate saves and storage failures.

**Done when:**

- All required-field and route checks are applied consistently at UI and data access boundaries (AT-05, AT-14, AT-17).
- Tests demonstrate consecutive, unique frames per roll; the last available frame saves, and direct/stale navigation, rapid taps or concurrent writes cannot exceed capacity (AT-08, AT-10, AT-16).
- Camera denial, cancellation, retake, unavailable images, write failures and competing navigation are handled without data loss or duplicate writes (AT-12, AT-15, AT-16, AT-18, AT-21).
- No unresolved defect remains in the covered edge cases; use controlled simulations for races/failures and perform device-dependent checks on the iPhone.

## Step 10 – Persistence Verification

Perform the complete persistence and offline tests on the target device.

**Done when:**

- On a physical iPhone, save multiple shots with real images, fully terminate and relaunch without reinstalling, and verify persisted film/shot values, notes, counts and both thumbnails and full images. Save the next frame after restart (AT-11).
- In an independently launchable device build, the complete create/capture/save/review/restart flow succeeds without internet or account access; data stays local (AT-19).
- Record the device, build and actual test results. Export success or a simulated SQLite restart is supporting evidence only; mark unavailable device tests as pending.

## Step 11 – UI Cleanup

Only after the MVP works:

- spacing,
- labels,
- icons,
- minor visual polish.

**Done when:**

- All five screens and the camera flow have been visually checked on a physical iPhone. The navigation headers, safe areas, text fields, keyboard and primary controls do not overlap; forms scroll when needed and controls remain reachable (AT-20).
- In particular, entering a valid Add Film form enables a visible Create Film/Save action and its title does not cover the first field.
- Labels, accessibility descriptions, selections and disabled states are clear; no unnecessary design system or out-of-scope feature was introduced.
- Repeat the core acceptance flow after UI changes. TypeScript, dependency checks and native export/build checks pass; any missing final-device or iOS build evidence is explicitly recorded. The overall MVP is done only when Section 31 is satisfied.

---

# 30. Acceptance Tests

The following acceptance criteria define the mandatory MVP behavior. Each criterion has a stable test ID shared with the design document. A criterion passes only when all its expected results are met. The values used below are examples; the application must work for all supported values.

### AT-01 – Create Film Roll

- **Given:** The Film Roll List is open.
- **When:** The user opens Add Film, enters `Kodak Gold 200`, selects ISO 200 and 36 exposures, and saves.
- **Then:** Exactly one film roll is saved with the selected values and an automatically assigned creation date. The user returns to the Film Roll List, which immediately shows the new roll with `0 / 36` frames used.
- Repeat with a different name, ISO and 24 exposures to verify that the selections are actually saved, not replaced by defaults.

### AT-02 – Open Film Roll

- **Given:** At least two different film rolls exist.
- **When:** The user taps one of them.
- **Then:** Film Roll Detail displays the selected film's name, ISO, total frames and used frames. The remaining count equals total frames minus used frames. Only shots belonging to this film appear.
- A newly created roll displays zero used frames and a clear empty state with an Add Shot action.

### AT-03 – Start a New Shot

- **Given:** The selected film has unused frames.
- **When:** The user taps Add Shot.
- **Then:** The Add Shot screen opens for that film, displays its next frame number (Frame 1 for an empty roll), and offers reference photo capture, aperture and shutter speed selections, an optional note and a Save Shot action.
- The frame number is read-only. Canceling or leaving an unsaved form does not create a shot or consume a frame.

### AT-04 – Capture a Reference Image

- **Given:** Add Shot is open on an iPhone with camera permission granted.
- **When:** The user opens the camera and captures a reference image.
- **Then:** The device captures a real photo and returns to the form with a visible preview and a Retake Photo action. No shot has been saved yet.
- The preview corresponds to the captured photo, not to a placeholder or unrelated image.

### AT-05 – Validate Required Shot Fields

- **Given:** The Add Shot form is open for a film with available frames.
- **When:** The reference image, aperture or shutter speed is missing or invalid.
- **Then:** The user cannot save a shot. The Save Shot action becomes available when a valid photo and both valid exposure settings are present.
- Aperture and shutter speed are chosen from the supported predefined values; unsupported values must not be persisted. ISO is inherited from the film roll and is not entered again for each shot.

### AT-06 – Save a Shot

- **Given:** A film has space for another frame and the user has captured an image and selected valid exposure settings.
- **When:** The user taps Save Shot.
- **Then:** Exactly one shot is persisted in SQLite with its film association, frame number, selected settings, automatic creation date/time, optional note and a reference to a file in persistent application storage.
- The user returns to the correct Film Roll Detail after the save completes. The new shot is immediately visible, and the used/remaining frame counts reflect the saved shot without requiring the user to reopen the screen.
- The persisted image is readable and corresponds to the final photo preview.

### AT-07 – Optional Notes

- **Given:** All required shot fields are valid.
- **When:** The user saves one shot with an empty or whitespace-only note and another with a non-empty note.
- **Then:** Both saves succeed. Empty notes are stored as absent and do not produce an empty Note section in Shot Detail. The non-empty note is displayed correctly when its shot is opened.

### AT-08 – Automatic Frame Numbering

- **Given:** A film contains frames 1, 2 and 3.
- **When:** The user successfully saves a new shot.
- **Then:** It is assigned frame 4 without manual input.
- Frames are consecutive and unique within each film roll, starting at 1. A separate film begins at frame 1. Canceling a form, retaking a photo or failing to save must not consume a frame.

### AT-09 – View Previously Recorded Shots

- **Given:** A film has several saved shots.
- **When:** The user opens its detail and selects a shot.
- **Then:** The shot list is ordered by descending frame number and each row shows the thumbnail, frame number, aperture and shutter speed. Shot Detail shows the reference image, frame number, film name, inherited ISO, aperture, shutter speed, creation date/time and note when present.
- Displayed values match the saved record. Back navigation returns to the appropriate film detail during normal navigation.

### AT-10 – Enforce Film Capacity

- **Given:** A 36-exposure film has 35 recorded shots.
- **When:** The user adds and saves the next valid shot.
- **Then:** Frame 36 is stored, the film shows `36 / 36`, a full-film message is displayed and Add Shot is unavailable.
- Opening Add Shot through a stale/direct route for a full film must not show Frame 37 or offer capture/save. The user receives a full-film explanation and can return to the film detail.
- The data access layer must also reject over-capacity and duplicate-frame writes, including concurrent save attempts. The same behavior applies to 24 exposures and any other supported capacity.

### AT-11 – Persist Data and Images Across Restarts

- **Given:** At least one roll with saved shots and real reference images exists.
- **When:** The user fully terminates FilmNote on the iPhone and relaunches it without reinstalling or clearing app data.
- **Then:** The same rolls, shot records, frame counts, settings, notes and dates remain available. Thumbnails and full reference images still display correctly.
- A new shot can be saved with the next correct frame number after restart.

### AT-12 – Handle Camera Permission Denial

- **Given:** Camera permission has not yet been granted or was denied.
- **When:** The user attempts to capture a reference image and denies access.
- **Then:** FilmNote explains why camera access is required, does not crash or save an incomplete shot, and allows the user to return to the form or film. An option to retry or open device settings is provided as applicable to the permission state.
- After granting permission, the user can resume the normal capture workflow. Existing records remain viewable without camera access.

### AT-13 – Film Roll List and Empty States

- **Given:** The app starts with no stored rolls.
- **When:** The Film Roll List loads.
- **Then:** It shows a clear empty state and an accessible Add Film action, not an unexplained blank screen.
- After multiple rolls are created, the list displays all rolls, newest first, with their name, ISO and used/total frame counts. Counts update when returning from a successful shot save.

### AT-14 – Validate and Cancel Film Creation

- **Given:** The Add Film form is open.
- **When:** The name is empty or contains only whitespace, or required selections are invalid.
- **Then:** Save/Create Film cannot create a record.
- A valid non-empty name and supported ISO/exposure selections allow saving; leading and trailing whitespace is removed from the name.
- At minimum, the predefined ISO choices are 50, 100, 200, 400, 800, 1600 and 3200, and the exposure choices are 24 and 36 (12 is optional).
- Canceling without saving returns to the previous screen without inserting a film roll.

### AT-15 – Cancel or Retake a Photo and Handle Camera Failure

- **Given:** Add Shot is open.
- **When:** The user cancels the camera, retakes a photo, or encounters an unavailable camera/capture error.
- **Then:** Canceling returns to the form without saving a shot. A successful retake replaces the preview with the new photo; canceling or failing a retake preserves the previous valid preview, if one exists.
- Camera unavailability or capture failure produces understandable feedback and a safe way to retry or leave the form. No broken or unintended shot is created.

### AT-16 – Prevent Duplicate Saves and Handle Storage Failures

- **Given:** A valid Add Film or Add Shot form is open.
- **When:** The user rapidly taps Save more than once, attempts to leave during a save, or the database/file write fails.
- **Then:** Only one save operation is accepted per submission. While saving, repeated submissions and competing navigation actions must not create duplicates or leave the user on the wrong screen.
- On successful save, the intended destination is shown once with the updated data. On failure before commit, the user receives feedback and can retry or cancel; no partial record or consumed frame remains. A shot is not committed if its reference image cannot be stored.
- A committed record and its reference image must not be removed or duplicated because of a later navigation failure.

### AT-17 – Handle Invalid or Stale Record Links

- **Given:** A film detail, Add Shot or Shot Detail route references a record that does not exist.
- **When:** The route is opened.
- **Then:** The app displays an understandable not-found or error state with a valid way back to the list or relevant film detail. It must not crash, display another record, open the camera for an invalid film or perform a write.

### AT-18 – Handle Missing Saved Reference Images

- **Given:** A previously saved shot's reference file is unexpectedly unavailable.
- **When:** The user opens its film or shot detail.
- **Then:** A clear placeholder or message replaces the missing thumbnail/image. The remaining shot metadata is still readable and no unrelated records are modified or deleted.
- A missing image is a recoverable error condition, not permission to save new shots without valid reference images.

### AT-19 – Offline Operation and Privacy

- **Given:** FilmNote is installed or loaded in a device build that can launch without contacting a development server, and an iPhone has no internet connection.
- **When:** The user opens the app, creates a film, captures and saves a shot, browses records and restarts the app.
- **Then:** The core workflow works offline without login, backend requests or cloud storage. Film and shot metadata and images remain local.
- The core app does not request GPS or microphone access and does not upload the reference images or shot data.

### AT-20 – Mobile Usability and Basic Accessibility

- **Given:** FilmNote is running on an iPhone.
- **When:** The user navigates all five main screens, opens the camera, enters text with the keyboard and changes available selections.
- **Then:** Navigation headers, status bar/safe areas, forms, keyboard and actions do not unintentionally overlap or hide required controls. Content can scroll when needed, including on smaller screens or when the keyboard is displayed.
- In particular, Add Film's title does not cover the name field, and a valid form has a visible, usable Create Film/Save action.
- Form fields have clear labels, selected values and disabled states are distinguishable, main actions have readable text or accessibility labels, and images and icon-only buttons have meaningful accessibility descriptions where appropriate.

### AT-21 – Revalidate Asynchronous Camera and Screen State

- **Given:** A film has available capacity when Add Shot opens.
- **When:** Its capacity or screen focus changes while an asynchronous capacity check, permission request or capture is pending.
- **Then:** The app rechecks the current film and whether Add Shot is still active before opening the camera or saving. Leaving the screen must not cause a delayed permission request or camera view to open over another screen.
- Returning from a permission request or capture refreshes the film state even if permission was denied or capture was canceled. A newly full film displays the full-film state, without offering another capture or save.
- No stale or concurrent operation may bypass the final database capacity check.

## Verification Guidance

Use automated tests or controlled simulations for database constraints, validation, concurrency and failure scenarios where practical. Run the end-to-end camera, restart, offline and visual usability tests on a physical iPhone. Test AT-19 in an independently launchable device build; a Metro-dependent session is not sufficient. Record each test ID, environment/device and result (PASS, FAIL or NOT TESTED), with evidence and any remaining issue. An unavailable test is not a PASS.

---

# 31. Definition of Done

The MVP is done when:

- all ten MVP success criteria are implemented,
- all 21 acceptance tests (AT-01 through AT-21) pass, with recorded evidence,
- all 11 implementation steps satisfy their individual completion conditions,
- TypeScript checking, dependency checks and the required native build checks complete without errors,
- the main flows work in the Windows development environment using an Android emulator or a compatible physical development device (including an iPhone),
- the final iOS application can be built through the Expo/EAS workflow,
- the physical iPhone verifies real camera capture, persistent metadata and reference images after a full restart, offline operation and the usability of the main screens,
- there are no unresolved defects that prevent any mandatory acceptance criterion from passing,
- no backend, account or internet connection is required for the core application; no future feature is required.

A cloud/Linux implementation pass, TypeScript result, successful native export, simulated database restart or Expo Go preview may provide partial evidence but does not replace the required Windows, final iOS build and physical iPhone checks. Record any unavailable verification as pending instead of declaring the MVP complete.

---

# 32. Instructions for an Implementing LLM

When using this document as input to an LLM, the LLM should:

1. implement the MVP before optional features,
2. use TypeScript and React Native,
3. use Expo and Expo Router,
4. use expo-sqlite for structured persistent data,
5. use expo-camera for reference image capture,
6. use expo-file-system for permanent image storage,
7. avoid unnecessary third-party dependencies,
8. keep the architecture simple,
9. implement one coherent feature at a time,
10. preserve the FilmRoll -> Shot relationship,
11. use predefined aperture, shutter speed and ISO values,
12. persist every saved reference image,
13. test persistence explicitly,
14. not implement the light meter unless separately requested,
15. not add authentication, networking, cloud storage, GPS or social features,
16. not redesign the product scope without explicit instruction,
17. use the step-specific completion conditions in Section 29 and shared acceptance tests in Section 30 to verify each implementation increment,
18. distinguish verified results from pending checks and never report a device/build test as passed without evidence.

If an implementation detail is ambiguous, prefer the simplest Expo-compatible
solution that satisfies the acceptance tests.

---

# 33. Future Extension – Light Meter

After the MVP is complete, a simple light meter may be investigated as a
separate extension.

Its implementation depends on whether the required low-level exposure data
is available through the selected React Native / Expo camera APIs. Native
platform integration may be required.

The light meter must not affect or block the MVP.

Possible future flow:

```text
Add Shot
   |
   v
Open Light Meter
   |
   v
Read iPhone camera exposure
   |
   v
Calculate exposure recommendation for FilmRoll ISO
   |
   v
Select recommended aperture / shutter combination
   |
   v
Return values to Add Shot
```

This feature must remain separated from the core shot logging functionality.

---

# 34. Final MVP Flow

The final required user journey is:

```text
Launch FilmNote
      |
      v
Film Roll List
      |
      +----> Add Film
      |        |
      |        v
      |     Save Film
      |        |
      +--------+
      |
      v
Open Film Roll
      |
      v
Film Roll Detail
      |
      v
Add Shot
      |
      v
Capture Reference Image
      |
      v
Select Aperture
      |
      v
Select Shutter Speed
      |
      v
Optional Note
      |
      v
Save Shot
      |
      v
View Shot in Film Roll
      |
      v
Open Shot Detail
```

This flow represents the primary user journey. The FilmNote MVP satisfies the project requirements only when all acceptance tests in Section 30 and the Definition of Done in Section 31 are met.
