# Security Specification — TiyaSo Advisory Consultation Firestore Rules

## 1. Core Data Invariants
1. **Default-Deny Baseline**: Any unmatched Firestore path is denied for both read and write.
2. **Verified Admin Gate**: Administrative mutations and PII reads strictly require `request.auth != null && request.auth.token.email_verified == true` AND membership in `/admins/{uid}` or the bootstrapped super-admin email (`nts2tech@gmail.com`).
3. **PII Isolation**: `appointments`, `inquiries`, `subscribers`, `teamMembers`, `activityLogs`, `emailNotifications`, and `cloudBackups` are never readable or listable by unauthenticated visitors or non-admin users.
4. **Public Intake Validation**: Public booking (`appointments`), enquiry (`inquiries`), and newsletter (`subscribers`) creation strictly validates keys (`hasAll` + `hasOnly`), string length bounds, enum allowlists, and `status == 'pending'` / `'new'` initial states so callers cannot inject arbitrary fields or pre-confirm bookings.
5. **Immutable Audit Trail**: `activityLogs` documents cannot be updated or deleted once written.
6. **Terminal State Protection**: Completed or cancelled appointments cannot be mutated except by a verified admin override.
7. **Path ID Hardening**: All single-document operations validate document IDs against `^[a-zA-Z0-9_\-]+$` with max length 128.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated PII Read**: `GET /appointments/apt-1` without auth -> DENIED.
2. **Email Spoofing (Unverified)**: `GET /appointments/apt-1` with `email: nts2tech@gmail.com`, `email_verified: false` -> DENIED.
3. **Shadow Field Injection on Booking**: `CREATE /appointments/apt-2` with extra key `isAdminApproved: true` -> DENIED (`hasOnly` check).
4. **Status Shortcutting on Booking**: `CREATE /appointments/apt-3` with `status: 'confirmed'` -> DENIED (must be `'pending'`).
5. **Resource Exhaustion / 1MB ID Poisoning**: `CREATE /appointments/<200-char-id>` -> DENIED (`isValidId`).
6. **Oversized Message String**: `CREATE /inquiries/inq-1` with 5000-char `message` -> DENIED (`size() <= 2500`).
7. **Unauthorized Service Tampering**: `CREATE /services/svc-1` as non-admin user -> DENIED.
8. **Draft Blog Exposure**: `GET /blogPosts/draft-1` where `published == false` as unauthenticated user -> DENIED.
9. **Audit Log Erasure**: `DELETE /activityLogs/log-1` even by authenticated user -> DENIED.
10. **Self-Assigned Admin Role**: `CREATE /teamMembers/user-1` with `role: 'super_admin'` as non-admin -> DENIED.
11. **Site Config Defacement**: `UPDATE /siteConfig/main` as unauthenticated or non-admin user -> DENIED.
12. **Type Poisoning on Appointment Update**: `UPDATE /appointments/apt-1` setting `status: 12345` -> DENIED (`isValidAppointment`).
