# The Nervous System Hike — companion app

Live at https://thenervoussystemhike.com

The companion app to *The Nervous System Hike* by Mike on a Hike: the H.I.K.E. Method (Hike, Ice, Kindle, Exhale) plus macros, exercise, fasting, meditation, sound and sleep.

Single-file web app (`index.html`). Everything a reader enters saves in their own browser first (localStorage, mirrored to IndexedDB).

## Accounts and sync
Optional free accounts (email + password) copy each reader's data to Google Firebase so it follows them to any device. It stays switched off until `FB_KEY` and `FB_DB` are filled in near the top of the "accounts + cloud sync" section of `index.html`.

- Auth: Firebase Authentication (Email/Password), called over REST. Password resets are emailed by Firebase.
- Data: Firebase Realtime Database at `/users/<uid>`, readable and writable only by that user (`database.rules.json`).
- Deleting an account from the Me page removes the data and the login.
