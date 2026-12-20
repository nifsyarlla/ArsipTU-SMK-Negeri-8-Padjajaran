# Security Specification — ArsipTU Cloud Firestore

## 1. Data Invariants
1. **Verified Identity Gate**: Every read and write operation requires `request.auth != null && request.auth.token.email_verified == true`.
2. **Allowlisted & Active Membership**: Non-admin users can only access archive data if `users/{uid}` exists and `active == true`, and each module action checks the corresponding boolean flag inside `permissions`.
3. **No Self-Assigned Roles**: A user creating their own `users/{uid}` profile must either be the bootstrapped primary admin (`nurnifsya@gmail.com`) or match a valid `access_invites/{inviteId}` document whose `email`, `role`, `active`, and `permissions` match the incoming payload verbatim.
4. **PII Isolation**: `users`, `access_invites`, and `access_requests` contain emails and are never readable via blanket `isSignedIn()` rules. `list` on `users` and `access_logs` is strictly `isAdmin()`; `list` on `access_invites` enforces `resource.data.email == request.auth.token.email` for non-admins.
5. **Temporal & Structural Integrity**: All `createdAt`, `updatedAt`, and `timestamp` fields are enforced equal to `request.time`. All string lengths, array sizes, and document IDs match `firebase-blueprint.json` bounds.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated archive read**: `get(/archives/doc-2026-001)` with `auth == null`.
2. **Unverified email write**: `create(/archives/doc-1)` with `auth.token.email_verified == false`.
3. **Self-assigned admin escalation**: Non-admin user creating `users/{myUid}` with `role: 'admin'` without a matching admin invite.
4. **Shadow field injection on archive**: `create(/archives/doc-2)` including ghost key `isApprovedBySystem: true`.
5. **Privilege escalation on user update**: Non-admin operator updating `users/{myUid}` to set `permissions.canDeleteArchives: true`.
6. **Spoofed creator UID**: User creating `archives/doc-3` with `createdByUid: 'someone-else-uid'`.
7. **PII scraping on users collection**: Non-admin running `list(/users)` to enumerate all staff emails.
8. **Deactivated user mutation**: User with `users/{uid}.active == false` attempting to update `archives/doc-1`.
9. **Viewer editing archive**: User with `role: 'viewer'` and `canCreateEditArchives: false` attempting `update(/archives/doc-1)`.
10. **Path / ID poisoning**: Creating `/archives/bad.id/with/slashes` or a 300-char document ID.
11. **Backdated timestamp spoofing**: Creating `/access_logs/log-1` with a client-supplied past timestamp instead of `request.time`.
12. **Oversized payload / attachment exhaustion**: Creating `/attachments/att-1` with `dataUrl` exceeding 980,000 characters or `summary` > 2,000 characters.
