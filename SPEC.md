# FilmNote – Project Specification

## 1. Project Overview

FilmNote is an iOS application designed for analog photographers who want to keep track of the camera settings used for individual shots on film.

Unlike digital photography, analog cameras do not automatically store metadata such as aperture, shutter speed, or shooting conditions. After a film is developed, the photographer may therefore not remember which settings were used for a specific photograph.

FilmNote solves this problem by allowing the photographer to create a digital record for each analog shot. The record contains a reference photo of the scene together with the camera settings used for the actual analog photograph.

The application is primarily designed for personal use but can also be used by other analog photography enthusiasts.

---

## 2. Problem

Analog photographers often forget which camera settings they used for a specific shot. Analog cameras do not automatically store photographic metadata.

---

## 3. Project Goal

The goal of FilmNote is to provide a quick and simple way to record analog photography settings while shooting and allow the photographer to review them later after the film has been developed.

The application should make recording a shot fast enough that it does not significantly interrupt the photography process.

---

## 4. Target Users

### Primary User

The primary user is an analog photographer who manually controls camera settings such as aperture and shutter speed.

The application is primarily designed around my own use of an analog camera.

### Secondary Users

Other film photography enthusiasts who want to:

- keep track of exposure settings,
- organize photographs by film roll,
- learn which settings produced good or bad results,
- compare developed photographs with the conditions in which they were taken.

The application is intended mainly for hobby photographers rather than professional studio workflows.

---

## 5. Main Use Case

A photographer loads a new film into an analog camera and creates a corresponding film roll in FilmNote.

While taking photographs, the photographer creates a new shot record in the application.

For each shot, the photographer:

1. takes a reference photo of the scene using the iPhone,
2. enters the aperture used on the analog camera,
3. enters the shutter speed,
4. optionally enters a note,
5. saves the shot.

The application automatically associates the shot with the currently selected film roll and assigns it a frame number.

After the analog film is developed, the photographer can open the film roll in FilmNote and compare the developed photographs with the saved settings and reference images.

---

## 6. Functional Requirements

### 6.1 Film Roll Management

The user must be able to create a new film roll.

Each film roll should contain:

- film name,
- ISO value,
- number of available exposures,
- creation date,
- list of recorded shots.

Example:

```text
Kodak Gold 200
ISO 200
36 exposures
12 / 36 used
```

The user should be able to view all created film rolls.

Each film roll should display basic information that allows the user to quickly identify it.

The user should be able to open a film roll and see all shots associated with it.

The application must automatically track used and remaining frames from saved shots. The number of recorded shots must not exceed the film's selected exposure capacity. Film rolls are displayed newest first; recorded shots are displayed with the highest frame number first.

### 6.2 Shot Logging

The user must be able to create a shot inside a selected film roll.

Each shot should contain:

- frame number,
- reference photo,
- aperture,
- shutter speed,
- ISO inherited from the film roll,
- optional note,
- date and time of creation.

Example:

```text
Frame 12

Reference photo

Aperture: f/5.6
Shutter speed: 1/250
ISO: 200

Note:
Sunny afternoon, subject in shade
```

The shot should automatically receive the next available frame number.

The user should not need to manually enter the film ISO for every shot because it is already defined by the selected film roll.

### 6.3 Reference Photo

The user must capture a reference photograph using the iPhone camera for each saved shot. The user can preview and retake the photo before saving.

Only a shot with a valid reference photo and both required exposure settings can be saved. The photo must be stored as a persistent local file linked to the saved shot.

### 6.4 Camera Settings

The user should be able to select commonly used aperture values.

Examples:

```text
f/2.8
f/4
f/5.6
f/8
f/11
f/16
```

The user should also be able to select commonly used shutter speeds.

Examples:

```text
1/30
1/60
1/125
1/250
1/500
1/1000
```

Use predefined values instead of free text to make recording a shot faster and reduce input errors. The required ISO choices are 50, 100, 200, 400, 800, 1600 and 3200. The required film exposure counts are 24 and 36; 12 may be included optionally. Supported aperture values range from f/1.4 to f/22 and shutter speeds from 1 second to 1/1000 second, using the predefined lists in the design document.

### 6.5 Notes

The user should be able to add an optional text note to each shot.

The note can contain additional information that is not represented by the camera settings.

Notes are optional and should not be required before saving a shot.

---

## 7. Light Meter Extension

A simple light meter is planned as a future extension after the MVP.

The implementation will depend on the exposure information available through the selected React Native camera solution. If the required low-level camera data is not available through Expo Camera, an alternative native camera integration may be evaluated.

The light meter must not affect the implementation or usability of the core MVP.

The application can then suggest a suitable combination of:

- aperture,
- shutter speed.

Example:

```text
ISO 200

Recommended exposure:

f/4    1/500
f/5.6  1/250
f/8    1/125
```

If the light meter cannot be completed within the available development time, the main shot logging functionality must remain fully usable.

---

## 8. Basic User Flow

The main application flow should be:

```text
Launch App
    ↓
Film Roll List
    ↓
Select Film
    ↓
Film Detail
    ↓
Add Shot
    ↓
Take Reference Photo
    ↓
Select Aperture
    ↓
Select Shutter Speed
    ↓
Add Optional Note
    ↓
Save Shot
    ↓
Film Detail (updated shot list)
```

Creating a new film follows:

```text
Film Roll List
    ↓
Add Film
    ↓
Enter Film Information
    ↓
Save
    ↓
Film Roll List (new film visible)
```

Optional light meter flow:

```text
Film Detail / Add Shot
    ↓
Light Meter
    ↓
Measure Scene
    ↓
Suggested Exposure
```

---

## 9. Data Model

The application requires two main data entities.

### FilmRoll

Possible properties:

```text
id
name
iso
totalFrames
creationDate
shots
```

Example:

```text
name: Kodak Gold 200
iso: 200
totalFrames: 36
creationDate: 21.10.2026
```

### Shot

Possible properties:

```text
id
frameNumber
aperture
shutterSpeed
referencePhoto
note
creationDate
filmRoll
```

Example:

```text
frameNumber: 12
aperture: f/5.6
shutterSpeed: 1/250
note: Subject in shade
filmRoll: Kodak Gold 200
```

The relationship is:

```text
FilmRoll
    1
    │
    │ contains
    ↓
    N
   Shot
```

One film roll can contain multiple shots.

Each shot belongs to one film roll.

---

## 10. Data Storage

Application data should be stored locally on the device.

SQLite will be used to persist structured data such as:

- film rolls,
- ISO values,
- frame numbers,
- aperture,
- shutter speed,
- notes,
- reference image paths.

Captured reference photographs will be stored as local files on the device.
The path to each image will be stored together with the corresponding shot
record in SQLite.

Internet access must not be required for the core functionality in an installed or otherwise independently launchable device build. No account, backend or cloud synchronization is required. Development tooling may need a connection to load the app; that is not part of the offline product requirement.

---

## 11. Device Features

### Camera

Required for taking reference photographs.

It may also be used by the optional light meter.

### Local Storage

Required for storing film rolls, shot settings and reference images.

### GPS

GPS is not part of the MVP.

It may later be added to automatically save the location where a photograph was taken.

---

## 12. Technologies

### TypeScript
Main programming language used for application development.

### React Native
Used to create the mobile application interface and application logic.

### Expo
React Native framework used to simplify development, testing and access
to native device functionality.

### Expo Router
Used for navigation between application screens.

### expo-sqlite
Used for local persistence of film rolls, shots and camera settings.

### expo-camera
Used to access the phone camera and capture reference photographs.

### expo-file-system
Used to store captured reference photographs permanently on the device.

### Node.js / Expo CLI
Used to run and manage the application during development.

### Git / GitHub
Used for version control and repository management.

---

## 13. Non-Goals

The first version of FilmNote will intentionally not include:

- photo editing or filters,
- social network functionality,
- public profiles,
- likes or comments,
- photo sharing platform functionality,
- cloud synchronization,
- automatic detection of camera settings from photographs,
- professional calibrated exposure measurement,
- advanced photography statistics,
- editing or deleting existing film rolls or shots.

The light meter and GPS are future extensions, not MVP requirements. Film and shot editing/deletion are excluded to keep the initial workflow and frame numbering simple.

These features are outside the main purpose of the application and would unnecessarily increase the complexity of the project.

---

## 14. Usability Requirements

Because FilmNote is intended to be used while actively taking photographs, the application should prioritize speed and simplicity.

The user should be able to record a shot using only a small number of interactions.

Frequently used settings should therefore use predefined selections rather than requiring manual text input.

The interface should:

- be simple and uncluttered,
- use clearly visible controls,
- minimize typing,
- show the current film and frame number clearly,
- allow fast selection of aperture and shutter speed,
- make the primary "Add Shot" action easy to access,
- keep headers and form controls within safe areas, without overlaps,
- allow scrolling and access to required controls when the keyboard is open,
- provide meaningful labels for fields and primary actions.

---

## 15. Permissions

The application will require camera permission.

The application should clearly explain why camera access is required:

> Camera access is used to capture a reference image for your analog photograph.

If GPS is added in the future, location permission will also be required.

The application must remain functional without GPS access and must not request GPS or microphone permission for the MVP. Previously saved records remain viewable even if camera permission is denied.

---

## 16. Error and Edge Cases

The application should prevent or appropriately handle situations such as:

- attempting to add a shot when all film frames have already been used,
- camera permission being denied,
- saving a shot without selecting required exposure settings,
- leaving the optional note empty,
- canceling or retaking a photo, or encountering a camera error,
- invalid or stale film/shot routes and missing saved reference files,
- simultaneous or repeated save attempts, navigation during saving, and failed database or file writes.

Editing/deleting existing film rolls or shots is outside the MVP. Failed or canceled operations must not consume frames, create incomplete records or delete previously saved data.

The application should avoid losing saved shot information when it is closed and reopened.

---

## 17. MVP Success Criteria

The MVP can be considered complete when the user can:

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

The light meter is considered an additional feature and is not required for the core application to be functional.

---

## 18. Detailed MVP Acceptance Criteria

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

### Acceptance and verification

All AT-01 through AT-21 are mandatory for MVP acceptance. Use automated checks for validation, persistence logic and concurrency where practical, and perform the camera, complete restart, offline and interface checks on a physical iPhone (using an independently launchable build for AT-19). Simulated tests and successful exports do not replace device evidence. A criterion that has not been tested or has an unresolved failure is not accepted. The light meter and other non-goals are not required for acceptance.
