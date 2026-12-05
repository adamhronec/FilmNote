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

- **Swift** – application language.
- **SwiftUI** – user interface.
- **SwiftData** – local persistence.
- **UIKit bridge where necessary** – camera capture may be wrapped for use in SwiftUI.
- **Xcode** – development environment.
- **Git / GitHub** – version control only.

## Deployment Target

Use:

```text
iOS 17.0+
```

Reason: SwiftData is available starting with iOS 17 and keeps persistence simple for this project.

## External Dependencies

Do not use third-party packages for the MVP.

No CocoaPods or Swift Package Manager dependencies should be necessary.

---

# 5. High-Level Architecture

Use a simple feature-based SwiftUI architecture.

The application does not need a networking layer, backend, repository pattern, coordinator framework, dependency injection framework, or external state-management library.

High-level flow:

```text
SwiftUI Views
     |
     v
Local View State / SwiftData Query
     |
     v
SwiftData Models
     |
     v
Persistent Local Storage
```

Camera flow:

```text
AddShotView
     |
     v
CameraPicker / Camera View
     |
     v
Captured UIImage
     |
     v
JPEG Data
     |
     v
Shot.referenceImageData
```

---

# 6. Recommended Project Structure

Use a structure similar to:

```text
FilmNote/
|
├── FilmNoteApp.swift
|
├── Models/
│   ├── FilmRoll.swift
│   └── Shot.swift
|
├── Views/
│   ├── FilmRollListView.swift
│   ├── AddFilmView.swift
│   ├── FilmRollDetailView.swift
│   ├── AddShotView.swift
│   ├── ShotDetailView.swift
│   └── CameraPicker.swift
|
├── Components/
│   ├── FilmRollRow.swift
│   ├── ShotRow.swift
│   └── SettingPicker.swift
|
├── Constants/
│   └── CameraSettings.swift
|
└── Assets.xcassets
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

Use a SwiftData `@Model`.

Recommended implementation shape:

```swift
@Model
final class FilmRoll {
    var id: UUID
    var name: String
    var iso: Int
    var totalFrames: Int
    var createdAt: Date

    @Relationship(deleteRule: .cascade, inverse: \Shot.filmRoll)
    var shots: [Shot]

    init(
        id: UUID = UUID(),
        name: String,
        iso: Int,
        totalFrames: Int,
        createdAt: Date = Date(),
        shots: [Shot] = []
    ) {
        self.id = id
        self.name = name
        self.iso = iso
        self.totalFrames = totalFrames
        self.createdAt = createdAt
        self.shots = shots
    }
}
```

## Derived Properties

Do not persist values that can be derived from existing data.

Useful computed values:

```swift
var usedFrames: Int {
    shots.count
}

var remainingFrames: Int {
    max(totalFrames - shots.count, 0)
}

var isFull: Bool {
    shots.count >= totalFrames
}

var nextFrameNumber: Int {
    shots.count + 1
}
```

If shots may later be deleted, `nextFrameNumber` should instead be based on the maximum existing frame number:

```swift
(shots.map(\.frameNumber).max() ?? 0) + 1
```

For the MVP, deletion is not required, but using the maximum frame number is safer.

---

# 9. Shot Model

Use a SwiftData `@Model`.

Recommended implementation shape:

```swift
@Model
final class Shot {
    var id: UUID
    var frameNumber: Int
    var aperture: String
    var shutterSpeed: String
    var note: String?
    var createdAt: Date
    var referenceImageData: Data

    var filmRoll: FilmRoll?

    init(
        id: UUID = UUID(),
        frameNumber: Int,
        aperture: String,
        shutterSpeed: String,
        note: String? = nil,
        createdAt: Date = Date(),
        referenceImageData: Data,
        filmRoll: FilmRoll? = nil
    ) {
        self.id = id
        self.frameNumber = frameNumber
        self.aperture = aperture
        self.shutterSpeed = shutterSpeed
        self.note = note
        self.createdAt = createdAt
        self.referenceImageData = referenceImageData
        self.filmRoll = filmRoll
    }
}
```

## Why ISO Is Not Stored on Shot

ISO belongs to the film roll.

A shot should display:

```swift
shot.filmRoll?.iso
```

Do not duplicate ISO inside every shot unless a later requirement explicitly allows per-frame ISO overrides.

---

# 10. Reference Image Storage

For the MVP, store the captured reference image as compressed JPEG `Data` directly on `Shot`.

This is acceptable because:

- the project is small,
- each film has a limited number of frames,
- implementation stays simple,
- persistence is handled by SwiftData.

Before saving:

1. receive `UIImage`,
2. resize it to a reasonable maximum dimension if necessary,
3. compress to JPEG,
4. save the resulting `Data`.

Recommended JPEG compression quality:

```swift
0.7
```

The reference image is for identification, not archival quality.

Do not save full-resolution multi-megabyte images unless necessary.

A helper may convert:

```swift
UIImage -> JPEG Data
```

and when displaying:

```swift
Data -> UIImage -> SwiftUI Image
```

---

# 11. Static Camera Setting Values

Use predefined values instead of free-text input.

## ISO Values

Recommended:

```swift
let isoValues = [
    50,
    100,
    200,
    400,
    800,
    1600,
    3200
]
```

## Film Exposure Counts

For the MVP:

```swift
let exposureCounts = [
    24,
    36
]
```

Optionally include `12` if desired, but it is not required.

## Aperture Values

Recommended:

```swift
let apertureValues = [
    "f/1.4",
    "f/2",
    "f/2.8",
    "f/4",
    "f/5.6",
    "f/8",
    "f/11",
    "f/16",
    "f/22"
]
```

## Shutter Speed Values

Recommended:

```swift
let shutterSpeedValues = [
    "1s",
    "1/2",
    "1/4",
    "1/8",
    "1/15",
    "1/30",
    "1/60",
    "1/125",
    "1/250",
    "1/500",
    "1/1000"
]
```

These values may live in:

```text
Constants/CameraSettings.swift
```

---

# 12. App Entry Point

`FilmNoteApp.swift` must configure a SwiftData model container containing both models.

Conceptually:

```swift
@main
struct FilmNoteApp: App {
    var body: some Scene {
        WindowGroup {
            FilmRollListView()
        }
        .modelContainer(for: [
            FilmRoll.self,
            Shot.self
        ])
    }
}
```

The first screen must be `FilmRollListView`.

No onboarding screen is required.

---

# 13. Screen 1 – Film Roll List

File:

```text
FilmRollListView.swift
```

## Purpose

Display all previously created film rolls and allow the user to create a new one.

## Data

Use SwiftData:

```swift
@Query
```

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
FilmRollListView -> FilmRollDetailView
```

Tap `+`:

```text
present AddFilmView as sheet
```

---

# 14. Screen 2 – Add Film

File:

```text
AddFilmView.swift
```

## Purpose

Create a new `FilmRoll`.

## Fields

### Film Name

Required.

Use:

```swift
TextField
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
2. create `FilmRoll`,
3. insert into `modelContext`,
4. save if needed,
5. dismiss AddFilmView.

The newly created roll should then appear in the Film Roll List.

---

# 15. Screen 3 – Film Roll Detail

File:

```text
FilmRollDetailView.swift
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

Tap a row to open `ShotDetailView`.

## Add Shot Button

Display a clearly visible action:

```text
Add Shot
```

It may be:

- toolbar button,
- bottom button,
- floating-style SwiftUI button.

Keep it obvious.

## Film Full Behavior

If:

```swift
filmRoll.isFull == true
```

disable the Add Shot action.

Display:

```text
Film completed – all frames have been used.
```

Do not allow the user to create frame `totalFrames + 1`.

---

# 16. Screen 4 – Add Shot

File:

```text
AddShotView.swift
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

Use:

```swift
TextField
```

or:

```swift
TextEditor
```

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
2. convert reference image to compressed JPEG Data,
3. trim note,
4. convert empty note to `nil`,
5. create `Shot`,
6. associate it with the current `FilmRoll`,
7. insert it into SwiftData / append to relationship,
8. persist changes,
9. dismiss AddShotView.

The Film Roll Detail screen must immediately show the new shot.

---

# 17. Camera Capture

File:

```text
CameraPicker.swift
```

## MVP Requirement

The user must capture a new reference image using the device camera.

Selecting an existing image from the photo library is not required.

## Recommended Simple Implementation

Use a SwiftUI wrapper around the system camera interface.

A simple implementation may use:

```swift
UIImagePickerController
```

with:

```swift
sourceType = .camera
```

wrapped using:

```swift
UIViewControllerRepresentable
```

This is appropriate for the MVP because the application only needs still image capture.

A fully custom AVFoundation camera UI is not required for the MVP.

AVFoundation can be introduced later for the light meter extension.

## Camera Availability

Before opening the camera, check:

```swift
UIImagePickerController.isSourceTypeAvailable(.camera)
```

If camera is unavailable, show an error message.

This is important for the iOS Simulator, where a physical camera may not be available.

## Permission

Add the required key to `Info.plist`:

```text
Privacy - Camera Usage Description
```

Value:

```text
FilmNote uses the camera to capture a reference image for your analog photograph.
```

If camera permission is denied:

- do not crash,
- show an explanatory alert,
- offer an `Open Settings` action if practical.

---

# 18. Screen 5 – Shot Detail

File:

```text
ShotDetailView.swift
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

If note is `nil`, omit the Note section.

## Editing

Editing an existing shot is not required for MVP.

## Deleting

Deleting an existing shot is not required for MVP.

---

# 19. Navigation

Use:

```swift
NavigationStack
```

Recommended flow:

```text
FilmRollListView
    |
    +-- AddFilmView (sheet)
    |
    +-- FilmRollDetailView
            |
            +-- AddShotView (sheet)
            |       |
            |       +-- CameraPicker (sheet/fullScreenCover)
            |
            +-- ShotDetailView
```

Do not add a tab bar for the MVP.

There is only one primary feature hierarchy, so tab navigation would add unnecessary complexity.

---

# 20. State Management

Prefer native SwiftUI state tools.

Use:

- `@State` for temporary form values,
- `@Binding` for child view bindings where needed,
- `@Environment(\.modelContext)` for persistence,
- `@Query` for SwiftData queries,
- model objects passed through navigation.

Do not use:

- Redux,
- TCA,
- Combine-based custom architecture,
- external dependency injection frameworks,
- global singleton application state.

The project is too small to justify them.

---

# 21. Persistence Behavior

All film rolls and shots must remain available after:

- closing a screen,
- closing the application,
- terminating and reopening the application.

This must be achieved using SwiftData persistence.

Do not keep core application data only in:

```swift
@State
```

or in-memory arrays.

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

The MVP should use standard native iOS styling.

Priorities:

1. usability,
2. speed,
3. readability,
4. consistency.

Use:

- system fonts,
- standard navigation bars,
- standard forms and lists,
- standard buttons,
- SF Symbols where useful.

Do not spend implementation time on a custom design system before MVP functionality works.

## Suggested Symbols

Possible SF Symbols:

```text
film
camera
plus
photo
camera.aperture
clock
note.text
```

Use them only where they improve clarity.

---

# 26. Accessibility

Use native SwiftUI controls whenever possible.

Ensure:

- buttons have text labels or accessibility labels,
- reference images have reasonable accessibility descriptions,
- text is compatible with Dynamic Type where practical,
- controls are not identified only by color,
- touch targets use normal iOS sizing.

Accessibility improvements must not block MVP completion but basic native behavior should be preserved.

---

# 27. Performance Constraints

This is a small local application.

No advanced optimization is required.

However:

- resize/compress reference images before persistence,
- do not store unnecessary duplicate image versions,
- do not run expensive camera processing in the background,
- avoid loading full-resolution images when only thumbnails are needed if performance becomes an issue.

For the expected number of film rolls and shots, SwiftData is sufficient.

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

- create SwiftUI iOS application,
- set deployment target to iOS 17+,
- configure SwiftData,
- create folder structure.

## Step 2 – Data Models

Implement:

```text
FilmRoll
Shot
```

Configure relationship and cascade deletion.

Verify the project builds.

## Step 3 – Film Roll List

Implement:

- FilmRollListView,
- SwiftData query,
- empty state,
- navigation.

## Step 4 – Add Film

Implement:

- name input,
- ISO selection,
- exposure count selection,
- validation,
- persistence.

At this point the user must be able to create and reopen persistent film rolls.

## Step 5 – Film Roll Detail

Implement:

- film information,
- frame count,
- empty shot state,
- shot list placeholder,
- Add Shot action.

## Step 6 – Add Shot Without Camera

Implement:

- automatic frame number,
- aperture picker,
- shutter speed picker,
- optional note,
- shot persistence.

Use temporary image placeholder only during development if needed.

## Step 7 – Camera

Implement:

- camera permission,
- camera picker,
- captured image preview,
- image compression,
- persistence with Shot.

Remove any temporary image workaround.

## Step 8 – Shot List and Detail

Implement:

- ShotRow,
- thumbnails,
- shot navigation,
- ShotDetailView.

## Step 9 – Validation and Edge Cases

Implement:

- prevent overfilling film,
- missing-field handling,
- camera errors,
- empty states.

## Step 10 – Persistence Verification

Perform the full persistence test.

## Step 11 – UI Cleanup

Only after MVP functionality works:

- spacing,
- labels,
- SF Symbols,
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
- the main flows work on a physical iPhone,
- no backend or internet connection is required,
- the user cannot create more shots than the film exposure count,
- a saved shot always has a reference image, aperture, shutter speed and frame number.

---

# 32. Instructions for an Implementing LLM

When using this document as input to an LLM, the LLM should:

1. implement the MVP before any optional features,
2. use SwiftUI and SwiftData,
3. target iOS 17+,
4. avoid third-party dependencies,
5. keep the architecture simple,
6. create compilable code rather than pseudocode,
7. implement one coherent feature at a time,
8. preserve the `FilmRoll -> Shot` relationship,
9. use predefined aperture, shutter speed and ISO values,
10. persist the reference image with each shot,
11. test persistence explicitly,
12. not implement the light meter unless separately requested,
13. not add authentication, networking, cloud storage, GPS or social features,
14. not redesign the product scope without explicit instruction.

If an implementation detail is ambiguous, prefer the simplest native iOS solution that satisfies the acceptance tests.

---

# 33. Future Extension – Light Meter

This section is informational only and must not block MVP implementation.

After the MVP is complete, a simple light meter may be added using AVFoundation.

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
