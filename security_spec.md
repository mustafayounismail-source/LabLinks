# DentBridge Security Specification (Payload-First TDD)

## 1. Data Invariants
1. **Verified Identity Gate**: Every read and write operation requires `request.auth != null && request.auth.token.email_verified == true`.
2. **Role Escalation Prevention**: Non-admin users may only register `/users/{uid}` with `role` in `['clinic', 'lab']` and cannot alter `role`, `isActive`, `email`, or `uid` after creation.
3. **Admin Verification**: `isAdmin()` verifies `email_verified == true` before evaluating the bootstrapped admin email (`mustafayounismail@gmail.com`) or checking `/admins/{request.auth.uid}`.
4. **PII Isolation**: `/users/{uid}` and `/clinics/{clinicId}` are strictly readable only by their owner or an admin. `/labs/{labId}` excludes personal email/phone fields so regional discovery exposes only business metadata.
5. **Relational Order Integrity**: An order cannot be created unless `/labs/{labId}` exists and `labOwnerUid` matches the lab document's `ownerUid`. Order `status` on create must be `'submitted'`.
6. **Terminal State Locking**: Orders in `'delivered'` or `'cancelled'` cannot be modified by non-admin users.
7. **Master Gate Subcollections**: `/orders/{orderId}/events/{eventId}` and `/conversations/{conversationId}/messages/{messageId}` fetch the parent document to validate participant membership.
8. **Strict Query Scoping**: Every `allow list` rule enforces ownership or visibility on `resource.data` (no blanket `isSignedIn()` list rules).

## 2. The "Dirty Dozen" Malicious Payloads (All Must Fail with PERMISSION_DENIED)
1. **Self-Admin Escalation**: `POST /users/attacker` with `{ "role": "admin" }`.
2. **Shadow Field Injection on Profile**: `POST /users/attacker` with `{ "role": "clinic", "isVerified": true }`.
3. **Email Spoof Without Verification**: Auth token has admin email but `email_verified: false` reading `/users/other`.
4. **Cross-User PII Read**: Clinic A executes `GET /users/clinicB`.
5. **ID Poisoning**: `POST /labs/<1500-char-id>` with valid body.
6. **Lab Self-Verification**: Lab owner executes `PATCH /labs/lab1` with `{ "isVerified": true }`.
7. **Orphan Order Creation**: Clinic creates `/orders/ord1` referencing non-existent `labId: "fake_lab"`.
8. **Spoofed Lab Owner on Order**: Clinic creates `/orders/ord1` referencing real `labId` but `labOwnerUid: "attacker"`.
9. **Terminal State Bypass**: Lab updates `/orders/ordDelivered` from `delivered` to `in_fabrication`.
10. **Value Poisoning on Status**: Lab updates `/orders/ord1` with `{ "status": 12345 }`.
11. **Unscoped Order List Scrape**: Clinic C executes `LIST /orders` without matching `clinicUid` or `labOwnerUid`.
12. **Client Timestamp Forgery**: User creates `/orders/ord1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
