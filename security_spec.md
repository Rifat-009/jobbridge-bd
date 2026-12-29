# JobBridge BD Security Specification (Phase 0)

## 1. Data Invariants
1. A `UserProfile` belongs strictly to `request.auth.uid`; users may never assign themselves the `admin` role or modify `role`, `uid`, or `createdAt` after creation.
2. A `Company` document contains PII (`businessEmail`, `contactPhone`) and is readable/writable strictly by its `ownerId` or an admin.
3. A `JobListing` created by a non-admin MUST start with `status: "pending"` and `verificationStatus: "unverified"`. Public callers can only `get` or `list` listings with `status == "approved"`.
4. Only administrators (verified email `arafatullahrifat09@gmail.com` or UID present in `/admins/{uid}`) may transition a job to `approved`, `rejected`, or `expired`, or set verification states.
5. `SavedJob`, `JobApplication`, `ResumeRecord`, and `LearningProgress` documents are strictly owner-scoped on `get`, `list`, `create`, `update`, and `delete`.
6. `ListingReport` documents are created by verified users with `status: "open"`, readable only by the reporter or admin, and mutable only by admins.
7. `ModerationLog` documents are append-only by admins (`allow update, delete: if false`).
8. `JobSource` and `JobCategory` registries are publicly readable and writable only by admins.
9. Every string and list field is size-bounded and validated by standalone `isValid*` helper functions called on both `create` and `update`.
10. Every `update` action explicitly allowlists modified fields using `incoming().diff(existing()).affectedKeys().hasOnly(...)` and enforces `updatedAt == request.time`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Self-assigned Admin Role**: `{ uid: "u1", email: "a@b.com", fullName: "Bob", role: "admin", preferredLanguage: "en" }` -> DENIED on `/users/u1` create.
2. **Role Escalation Update**: `{ role: "admin", updatedAt: serverTimestamp }` -> DENIED on `/users/u1` update.
3. **Spoofed Job Owner**: `{ ownerId: "other_uid", ... }` -> DENIED on `/jobs/j1` create.
4. **Auto-Publish Job Bypass**: `{ ownerId: "u1", status: "approved", verificationStatus: "source-confirmed", ... }` -> DENIED on `/jobs/j1` create.
5. **Shadow Ghost Field**: `{ ownerId: "u1", isFeatured: true, ... }` -> DENIED on `/jobs/j1` create (`hasOnly`).
6. **Unverified Email Admin Spoof**: Admin email token with `email_verified: false` -> DENIED by `isAdmin()`.
7. **PII Cross-User Read**: Candidate `u2` attempting `get /users/u1` or `get /companies/c1` -> DENIED.
8. **Pending Job Scrape**: Anonymous caller listing `/jobs` without `where('status', '==', 'approved')` -> DENIED.
9. **ID Poisoning**: Creating `/jobs/${'a'.repeat(500)}` -> DENIED by `isValidId()`.
10. **Moderation Log Tamper**: Admin attempting `update` or `delete` on `/moderation_logs/l1` -> DENIED.
11. **Report Pre-Resolved**: User creating `/reports/r1` with `status: "resolved"` -> DENIED.
12. **Oversized Array / String**: Creating `/jobs/j2` with `description` of 100KB or `skills` array of 200 items -> DENIED.
