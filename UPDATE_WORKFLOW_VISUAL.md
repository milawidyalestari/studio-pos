# Update Installer Workflow - Visual Guide

## 🔄 Update Release Workflow

```
┌─────────────────────────────────────────────────────────────────┐
│                     DEVELOPMENT PHASE                            │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌──────────────────┐
                    │  Develop Feature │
                    │   Fix Bugs       │
                    │   Test Changes   │
                    └──────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      BUILD PHASE                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                    ┌─────────┴─────────┐
                    │                   │
                    ▼                   ▼
          ┌──────────────────┐  ┌──────────────────┐
          │  Manual Version  │  │  Auto-Increment  │
          │                  │  │                  │
          │ Edit package.json│  │ npm run build:   │
          │ version: "1.0.1" │  │ update:quick     │
          │                  │  │                  │
          │ npm run build:   │  │ (Auto version    │
          │ update           │  │  increment)      │
          └──────────────────┘  └──────────────────┘
                    │                   │
                    └─────────┬─────────┘
                              │
                              ▼
                    ┌──────────────────┐
                    │  Build Process   │
                    │  ✓ Build React   │
                    │  ✓ Build Electron│
                    │  ✓ Create NSIS   │
                    │  ✓ Generate Hash │
                    └──────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      OUTPUT                                      │
└─────────────────────────────────────────────────────────────────┘
                              │
                    ┌─────────┴─────────┐
                    │                   │
                    ▼                   ▼
          ┌──────────────────┐  ┌──────────────────┐
          │   Installer.exe  │  │  Metadata Files  │
          │                  │  │                  │
          │ Studio POS-      │  │ latest.yml       │
          │ Update-1.0.1-    │  │ update-info.json │
          │ x64.exe          │  │                  │
          └──────────────────┘  └──────────────────┘
                    │                   │
                    └─────────┬─────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                   DISTRIBUTION PHASE                             │
└─────────────────────────────────────────────────────────────────┘
                              │
                    ┌─────────┴─────────┐
                    │                   │
                    ▼                   ▼
          ┌──────────────────┐  ┌──────────────────┐
          │ Manual Distro    │  │  Auto-Update     │
          │                  │  │                  │
          │ Send .exe to     │  │ Upload to Server │
          │ users via:       │  │                  │
          │ • Email          │  │ https://server/  │
          │ • Drive          │  │ updates/         │
          │ • USB            │  │                  │
          └──────────────────┘  └──────────────────┘
                    │                   │
                    └─────────┬─────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    USER INSTALLATION                             │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌──────────────────┐
                    │ User Receives    │
                    │ Update           │
                    └──────────────────┘
                              │
                    ┌─────────┴─────────┐
                    │                   │
                    ▼                   ▼
          ┌──────────────────┐  ┌──────────────────┐
          │ Manual Install   │  │  Auto-Update     │
          │                  │  │                  │
          │ 1. Double-click  │  │ 1. Notification  │
          │    .exe          │  │    appears       │
          │ 2. Follow wizard │  │ 2. Click Download│
          │ 3. Done!         │  │ 3. Auto-install  │
          └──────────────────┘  └──────────────────┘
                    │                   │
                    └─────────┬─────────┘
                              │
                              ▼
                    ┌──────────────────┐
                    │ Update Installed │
                    │ ✓ App Updated    │
                    │ ✓ Data Safe      │
                    │ ✓ Backup Created │
                    └──────────────────┘
```

---

## 🔍 Update Installer Process Detail

```
┌─────────────────────────────────────────────────────────────────┐
│              UPDATE INSTALLER EXECUTION FLOW                     │
└─────────────────────────────────────────────────────────────────┘

User Double-clicks Installer
          │
          ▼
┌──────────────────────┐
│ 1. Detect Existing   │
│    Installation      │
│                      │
│ Check Registry:      │
│ HKCU\Software\...\   │
│ Studio POS           │
└──────────────────────┘
          │
          ├─── Not Found ──→ ❌ Error: "Please install full version first"
          │
          └─── Found ──────→ Continue
                             │
                             ▼
                   ┌──────────────────────┐
                   │ 2. Check if App      │
                   │    is Running        │
                   │                      │
                   │ tasklist | findstr   │
                   │ "Studio POS.exe"     │
                   └──────────────────────┘
                             │
                             ├─── Running ──→ Show Dialog
                             │                "Close app to continue?"
                             │                     │
                             │                     ├─── OK ──→ Close App
                             │                     │
                             │                     └─── Cancel ──→ Exit
                             │
                             └─── Not Running ──→ Continue
                                                   │
                                                   ▼
                                         ┌──────────────────────┐
                                         │ 3. Backup Data       │
                                         │                      │
                                         │ Create:              │
                                         │ backup_YYYY-MM-DD/   │
                                         │ └── database/        │
                                         └──────────────────────┘
                                                   │
                                                   ▼
                                         ┌──────────────────────┐
                                         │ 4. Install Update    │
                                         │                      │
                                         │ Copy new files to:   │
                                         │ $INSTDIR/            │
                                         │                      │
                                         │ Preserve:            │
                                         │ • Database           │
                                         │ • User settings      │
                                         │ • Config files       │
                                         └──────────────────────┘
                                                   │
                                                   ▼
                                         ┌──────────────────────┐
                                         │ 5. Finish            │
                                         │                      │
                                         │ ✓ Update Complete    │
                                         │ ✓ Data Safe          │
                                         │ ✓ Ready to Use       │
                                         │                      │
                                         │ Launch App? [Yes/No] │
                                         └──────────────────────┘
```

---

## 🤖 Auto-Update System Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                  AUTO-UPDATE SYSTEM FLOW                         │
└─────────────────────────────────────────────────────────────────┘

App Starts
    │
    ▼
┌────────────────┐
│ Wait 10 sec    │
└────────────────┘
    │
    ▼
┌────────────────────────────────────────┐
│ Check for Updates                      │
│                                        │
│ GET https://server/updates/latest.yml  │
└────────────────────────────────────────┘
    │
    ├─── No Update ──→ ✓ App up-to-date
    │                  │
    │                  └──→ Check again in 4 hours
    │
    └─── Update Available ──→ Continue
                              │
                              ▼
                    ┌──────────────────────┐
                    │ Show Notification    │
                    │                      │
                    │ "New version v1.0.1  │
                    │  available!"         │
                    │                      │
                    │ [Download] [Later]   │
                    └──────────────────────┘
                              │
                              ├─── Later ──→ Remind in 4 hours
                              │
                              └─── Download ──→ Continue
                                                │
                                                ▼
                                      ┌──────────────────────┐
                                      │ Download Update      │
                                      │                      │
                                      │ ▓▓▓▓▓▓▓░░░ 60%      │
                                      │                      │
                                      │ Progress shown to    │
                                      │ user                 │
                                      └──────────────────────┘
                                                │
                                                ▼
                                      ┌──────────────────────┐
                                      │ Verify Download      │
                                      │                      │
                                      │ Check SHA512 hash    │
                                      │ ✓ Verified           │
                                      └──────────────────────┘
                                                │
                                                ▼
                                      ┌──────────────────────┐
                                      │ Ready to Install     │
                                      │                      │
                                      │ "Update downloaded   │
                                      │  and ready!"         │
                                      │                      │
                                      │ [Install] [Later]    │
                                      └──────────────────────┘
                                                │
                                                ├─── Later ──→ Install on next restart
                                                │
                                                └─── Install ──→ Continue
                                                                 │
                                                                 ▼
                                                       ┌──────────────────────┐
                                                       │ Quit & Install       │
                                                       │                      │
                                                       │ 1. Save all data     │
                                                       │ 2. Close app         │
                                                       │ 3. Run installer     │
                                                       │ 4. Restart app       │
                                                       └──────────────────────┘
                                                                 │
                                                                 ▼
                                                       ┌──────────────────────┐
                                                       │ ✓ Update Complete    │
                                                       │                      │
                                                       │ App running with     │
                                                       │ new version          │
                                                       └──────────────────────┘
```

---

## 📊 File Structure

```
studio-pos/
│
├── electron-builder-update.json     ← Update builder config
├── package.json                     ← Updated with new scripts
│
├── electron/
│   ├── updater.js                   ← Auto-updater module
│   └── dev-app-update.yml           ← Dev config
│
├── scripts/
│   ├── build-update-installer.bat   ← Main build script
│   ├── quick-update-build.bat       ← Quick build
│   ├── create-update-info.js        ← Generate metadata
│   ├── test-update-server.bat       ← Test server
│   │
│   └── installer/
│       └── update-installer.nsh     ← NSIS script
│
├── build-output/
│   └── updates/                     ← Output directory
│       ├── Studio POS-Update-1.0.1-x64.exe
│       ├── latest.yml
│       └── update-info.json
│
└── docs/
    ├── UPDATE_INSTALLER_SUMMARY.md
    ├── UPDATE_INSTALLER_README.md
    ├── PANDUAN_UPDATE_INSTALLER.md
    ├── UPDATE_QUICK_START.md
    └── RELEASE_NOTES_TEMPLATE.md
```

---

## 🎯 Quick Commands Reference

```bash
# Build update installer (quick)
npm run build:update:quick

# Build update installer (manual version)
npm run build:update

# Test local update server
npm run test:update-server

# Build full installer (not update)
npm run build:installer
```

---

## ✅ Checklist Before Release

```
Pre-Build:
□ Code changes tested
□ Version number decided
□ Release notes prepared

Build:
□ npm run build:update:quick
□ Build completed successfully
□ Files generated in build-output/updates/

Testing:
□ Install versi lama di test machine
□ Run update installer
□ Verify update successful
□ Check data tetap aman
□ Test app functionality

Distribution:
□ Upload to server (if auto-update)
□ Send to users (if manual)
□ Prepare support documentation
□ Monitor for issues

Post-Release:
□ Collect user feedback
□ Monitor error logs
□ Prepare hotfix if needed
```

---

**Visual Guide Version**: 1.0  
**Last Updated**: 2026-02-14
