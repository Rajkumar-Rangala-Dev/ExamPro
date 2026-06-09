# Firebase Security Specification

## Data Invariants
- Users can only read and write their own profile and stats.
- Only admins can read all users' profiles.
- Only admins can create or update topics.
- Topics are publicly readable.
- `role` field on User is immutable for non-admins.

## The "Dirty Dozen" Payloads
1. Create a user document with `role: "admin"` by a non-admin user.
2. Update a user's `role` to `admin` by the user themselves.
3. Deleting another user's profile.
4. Reading another user's stats.
5. Creating a topic document by a regular user.
6. Updating a topic document by a regular user.
7. Deleting a topic document by a regular user.
8. Writing to `/users/{userId}/stats/main` where `{userId}` is not the requester.
9. Modifying `createdAt` field on Topic.
10. Injecting a massive string into `Topic.title`.
11. Reading the entire `users` collection as a regular user.
12. Creating a user document without an email.

## Rule Enforcement Strategy
- Use `isValidUser` and `isValidTopic` helpers.
- Use `isAdmin()` check using `exists(/databases/$(database)/documents/users/$(request.auth.uid))` and checking data if needed, but the skill says: "Auth tokens NEVER contain custom claims... You MUST explicitly look up roles using get() or exists()".
- Actually, `isAdmin` helper: `function isAdmin() { return isSignedIn() && get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == "admin"; }`
