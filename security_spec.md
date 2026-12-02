# Security Specification & RBAC Threat Model — MediCare Premium Clinic

## 1. Role-Based Access Control (RBAC) Hierarchy
- **SUPER_ADMIN**: Bootstrapped developer/owner emails (`iconicdigitalservics@gmail.com` and `hossinmdarafat693@gmail.com`, verified email required) plus explicitly assigned `SUPER_ADMIN` records in `/user_roles/{uid}`. Full access to all website settings, SEO, branding, navigation, doctors, services, appointments, inquiries, testimonials, media, activity logs, and exclusive authority to create, modify, or revoke administrator accounts and roles.
- **CLINIC_ADMIN**: Operational staff role in `/user_roles/{uid}` (`role == 'CLINIC_ADMIN' && active == true`). Can manage appointments, contact inquiries, doctors, services, testimonials, and media. Cannot alter `/user_roles`, `/role_invites`, or developer Super Admin ownership.
- **EDITOR**: Content role in `/user_roles/{uid}` (`role == 'EDITOR' && active == true`). Can update website content, services, testimonials, and media assets. Strictly blocked from reading/modifying `/appointments`, `/contact_messages`, `/user_roles`, `/role_invites`, or `/activity_logs` deletion.

## 2. Core Data Invariants
1. **Default-Deny Catch-All**: All unspecified paths are denied (`allow read, write: if false`).
2. **Email Verification Mandatory for Privilege**: Every RBAC check requires `request.auth.token.email_verified == true`.
3. **Anti-Self-Escalation**: Users cannot write to `/user_roles/{uid}` to promote themselves unless an existing Super Admin has created a matching `/role_invites/{safeEmailKey}` record with that exact role, or the mutation is performed directly by a Super Admin.
4. **Immutable Audit Logs**: `/activity_logs` are append-only (`allow update, delete: if false`) and `actorUid` must match `request.auth.uid`.
5. **PII Isolation**: `/appointments`, `/contact_messages`, `/profiles`, `/user_roles`, `/role_invites` are never publicly readable.
6. **Zero `get()`/`exists()` in `allow list`**: Every `allow list` rule evaluates `request.auth.token` and `resource.data` directly.

## 3. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Self-Assigned Super Admin**: Authenticated user writes `{ role: "SUPER_ADMIN", active: true }` to `/user_roles/{theirUid}` without a Super Admin invite -> Blocked.
2. **Clinic Admin Privilege Escalation**: `CLINIC_ADMIN` tries to delete or modify `/user_roles/{superAdminUid}` -> Blocked by `isSuperAdmin()`.
3. **Editor Accessing Patient PII**: `EDITOR` calls `getDoc(doc(db, 'appointments', 'appt_1'))` -> Blocked because `isClinicAdmin()` excludes `EDITOR`.
4. **Editor Modifying Appointments**: `EDITOR` attempts `updateDoc` on `/appointments/appt_1` -> Blocked.
5. **Audit Log Tampering**: Even a `SUPER_ADMIN` attempts `deleteDoc` or `updateDoc` on `/activity_logs/log_1` -> Blocked (`allow update, delete: if false`).
6. **Actor Spoofing in Activity Logs**: Signed-in user logs an entry with `actorUid: "another_uid"` -> Blocked by `incoming().actorUid == request.auth.uid`.
7. **Unverified Super Admin Email**: Token with `email == 'iconicdigitalservics@gmail.com'` and `email_verified == false` -> Blocked by `isVerifiedUser()`.
8. **Shadow Field Injection on Website Settings**: Writing `{ ..., overrideSuperAdmin: true }` to `/website_settings/main` -> Blocked by `keys().hasOnly(...)`.
9. **Pre-Accepted Appointment Spoof**: Guest creates `/appointments/a1` with `status: "accepted"` -> Blocked by `incoming().status == 'pending'`.
10. **ID Poisoning**: Document ID > 128 chars or containing invalid symbols -> Blocked by `isValidId()`.
11. **Oversized Payload Attack**: Writing > 500KB image string or > 2000 char message -> Blocked by `.size()` bounds.
12. **Profile Hijack**: User A updates `/profiles/{userB_uid}` -> Blocked by `request.auth.uid == uid || isSuperAdmin()`.
