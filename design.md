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

Every implementation decision should prioritize these ten requirements.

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
- advanced search or filtering.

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

A local iOS Simulator is not required because development is performed on Windows.

## External Dependencies

Prefer Expo SDK packages and avoid unnecessary third-party dependencies.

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

Each shot belongs to one film roll.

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

# 10. Reference Image Storage

Reference images must be stored as files in the application's persistent document directory.

After taking a photo with `expo-camera`:

1. receive the temporary image URI from `takePictureAsync`,
2. create a unique filename for the shot,
3. copy or move the image from the temporary cache location to the
   application document directory using `expo-file-system`,
4. store the permanent file URI in `shots.reference_image_uri`,
5. use this URI to display the image later.

Do not store full image data directly in SQLite.

The image must remain available after the application is terminated and reopened.

---

# 11. Static Camera Setting Values

Use predefined values instead of free-text input.

## ISO Values

Recommended:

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

Recommended:

```
export const APERTURE_VALUES = [
  "f/1.4", "f/2", "f/2.8", "f/4", "f/5.6",
  "f/8", "f/11", "f/16", "f/22"
];
```

## Shutter Speed Values

Recommended:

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

which displays the Film Roll List.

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

Sort film rolls by creation date, newest first.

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

ISO and exposure count always have valid predefined selections.

## Save Behavior

On save:

1. trim film name,
2. create the `FilmRoll` record,
3. insert it into SQLite through the data access layer,
4. return to the Film Roll List.

The newly created roll should then appear in the Film Roll List.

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
- remaining frames if useful.

Example:

```text
Kodak Gold 200
ISO 200

12 / 36 frames used
24 frames remaining
```

## Shot List

Display shots ordered by frame number.

Preferred order:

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

Do not allow the user to create frame `totalFrames + 1`.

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

The frame number is calculated automatically from the film roll.

The user cannot manually edit it.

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

Use a picker, menu, horizontal selector, or wheel picker using `apertureValues`.

The selected value must be obvious.

## Shutter Speed

Required.

Use a picker, menu, horizontal selector, or wheel picker using `shutterSpeedValues`.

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
reference image exists
AND aperture selected
AND shutter speed selected
AND film is not full
```

## Save Logic

On save:

1. calculate `frameNumber`,
2. verify that a permanent reference image URI exists,
3. trim note,
4. convert an empty note to `null`,
5. create the `Shot` record,
6. associate it with the current `FilmRoll` using `film_roll_id`,
7. insert the shot into SQLite through the data access layer,
8. return to the Film Roll Detail screen.

The Film Roll Detail screen must immediately show the new shot.

---

# 17. Camera Capture


Use `expo-camera`.

The Add Shot screen opens a camera view using `CameraView`.

Camera permission must be requested using Expo Camera permission APIs.

After capture:

1. receive the temporary image URI,
2. copy the image to permanent application storage,
3. save the permanent URI in the Shot database record,
4. show the image preview before saving.

The application must handle denied camera permission without crashing.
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

If note is `null`, omit the Note section.

## Editing

Editing an existing shot is not required for MVP.

## Deleting

Deleting an existing shot is not required for MVP.

---

# 19. Navigation

/                         Film Roll List
/film/new                 Add Film
/film/[id]                Film Roll Detail
/film/[id]/shot/new       Add Shot
/shot/[id]                Shot Detail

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

Persistent film and shot data must never exist only in component state.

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

Passing this test is required for MVP completion.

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

---

# 23. Error Handling

The MVP must handle common errors gracefully.

## Camera Permission Denied

Show an alert:

```text
Camera access is required to capture a reference image.
```

If possible include:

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

Disable Save Shot until all required fields are present.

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

Do not spend implementation time on a custom design system before MVP functionality works.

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

Accessibility improvements must not block MVP completion but basic platform accessibility behavior should be preserved.

---

# 27. Performance Constraints

This is a small local application.

No advanced optimization is required.

However:

- resize/compress reference images before persistence,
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

Camera access is used only to create reference images.

This should remain true for the MVP.

---

# 29. Implementation Order

The LLM/developer should implement the application in this order.

## Step 1 – Project Setup

- create Expo React Native project with TypeScript,
- configure Expo Router,
- install expo-sqlite,
- install expo-camera,
- install expo-file-system,
- create the required project structure,
- verify the project starts successfully on Windows.

## Step 2 – Database and Data Models

- initialize SQLite,
- enable foreign keys,
- create database migrations,
- create `film_rolls` table,
- create `shots` table,
- define TypeScript interfaces,
- implement basic database access functions.

## Step 3 – Film Roll List

- implement `src/app/index.tsx`,
- load film rolls from SQLite,
- implement empty state,
- implement navigation.

## Step 4 – Add Film

- film name input,
- ISO selection,
- exposure count selection,
- validation,
- SQLite persistence.

## Step 5 – Film Roll Detail

- load selected film,
- display film information,
- calculate used and remaining frames,
- load shots,
- Add Shot action.

## Step 6 – Add Shot Without Camera

- automatic frame number,
- aperture selection,
- shutter speed selection,
- optional note,
- temporary development image if necessary.

## Step 7 – Camera and Image Storage

- camera permission,
- CameraView,
- image capture,
- image preview,
- copy image to persistent document storage,
- save permanent image URI with Shot.

## Step 8 – Shot List and Detail

- ShotRow,
- image thumbnails,
- shot navigation,
- shot detail screen.

## Step 9 – Validation and Edge Cases

- prevent film overflow,
- required-field validation,
- camera permission errors,
- missing image handling,
- empty states.

## Step 10 – Persistence Verification

Perform the complete persistence test.

## Step 11 – UI Cleanup

Only after the MVP works:

- spacing,
- labels,
- icons,
- minor visual polish.

---

# 30. Acceptance Tests

The implementation should pass all of the following.

## AT-01 Create Film Roll

Given the user is on the Film Roll List,
when they select Add Film,
enter:

```text
Name: Kodak Gold 200
ISO: 200
Frames: 36
```

and save,
then a new film roll appears in the list.

## AT-02 Open Film Roll

Given a film roll exists,
when the user taps it,
then Film Roll Detail opens and displays:

```text
film name
ISO
used frames
total frames
```

## AT-03 Create Shot

Given the user opened a film roll with available frames,
when they tap Add Shot,
then the Add Shot screen opens and shows the automatically determined next frame number.

## AT-04 Capture Reference Image

Given the Add Shot screen is open,
when the user taps Take Reference Photo,
captures a photo and confirms it,
then the captured image appears as a preview.

## AT-05 Required Exposure Settings

Given a reference image exists,
when aperture or shutter speed is missing,
then Save Shot remains disabled.

## AT-06 Save Shot

Given:

```text
reference image exists
aperture is selected
shutter speed is selected
```

when the user taps Save Shot,
then the shot is persisted and appears in the film's shot list.

## AT-07 Optional Note

Given the user leaves Note empty,
when the shot is otherwise valid,
then the shot can still be saved successfully.

## AT-08 Automatic Frame Number

Given a film contains frames 1, 2 and 3,
when the user creates another shot,
then the new shot receives frame number 4 automatically.

The frame number must not require user input.

## AT-09 View Recorded Shot

Given a saved shot exists,
when the user taps the shot,
then Shot Detail displays:

```text
reference image
frame number
film ISO
aperture
shutter speed
date
note if available
```

## AT-10 Prevent Film Overflow

Given a 36-exposure film already contains 36 shots,
then Add Shot is disabled and no 37th shot can be created.

## AT-11 Persistence

Given a film roll and shot have been saved,
when the application is fully closed and reopened,
then both the film roll and shot remain available.

The reference image must also still display.

## AT-12 Camera Denied

Given camera permission is denied,
when the user attempts to capture a reference photo,
then the app shows an error message and does not crash.

---

# 31. Definition of Done

The MVP is done when:

- all ten MVP success criteria are implemented,
- all acceptance tests pass,
- data survives an application restart,
- the project builds without errors,
- the main flows work in the Windows development environment using Android Emulator or a physical development device,
- the final iOS application can be built through the Expo/EAS workflow,
- camera functionality is verified on a physical mobile device.
- no backend or internet connection is required,
- the user cannot create more shots than the film exposure count,
- a saved shot always has a reference image, aperture, shutter speed and frame number.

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
16. not redesign the product scope without explicit instruction.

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

If this complete flow works and persists after application restart, the FilmNote MVP satisfies the project requirements.
