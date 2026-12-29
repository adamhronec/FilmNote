# FilmNote

FilmNote is an iOS application developed as a final project for the Mobile Application Development course. It allows analog photographers to organize film rolls and record reference photos, aperture, shutter speed and optional notes for each shot. The application is built with React Native and Expo, with data stored locally using SQLite.

## Project Structure

```text
FilmNote/
├── .agents/                       # AI-assisted development workflow
│   ├── agents/
│   │   ├── implementer.md          # Implementation agent instructions
│   │   └── verifier.md             # Verification agent instructions
│   └── skills/
│       └── implement/
│           └── SKILL.md            # Implementation workflow
├── assets/                        # Application icons and images
├── src/
│   ├── app/                       # Application screens and navigation
│   ├── components/                # Reserved for reusable UI components
│   ├── constants/                 # Reserved for shared constants
│   ├── database/                  # SQLite initialization and migrations
│   ├── services/                  # Reserved for application services
│   └── types/                     # TypeScript data models
├── project.md                     # Project overview and planning
├── SPEC.md                        # Requirements and acceptance criteria
├── design.md                      # Technical design and implementation plan
├── app.json                       # Expo configuration
├── package.json                   # Dependencies and scripts
├── package-lock.json              # Locked dependency versions
├── tsconfig.json                  # TypeScript configuration
├── .gitignore                     # Files excluded from version control
└── README.md                      # Project documentation
```

