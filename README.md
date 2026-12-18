# CourseMate Nursing

A mobile-first study companion for BS Nursing students in the Philippines. This repository contains the complete static website and a separate Supabase membership service. No build step, paid API or third-party scripts are required.

## Start here

Visit the site, explore the heart, lungs or brain, then try the sample quiz. **Get started** opens the study space without an account. Use the profile icon for preferences, installation, backups or sign-in.

The four-year library includes 284 lessons across 28 subjects, 1,305 lesson questions, 55 fictional cases with 179 additional decisions and 13 rehearsal checklists. The app includes timed practice, spaced recall, missed-question review, an interactive torso, a microscope simulation, dosage math drills, exam planning, classroom quiz authoring and a notebook with care plan and SBAR templates.

## Deploy with Cloudflare Pages

1. Open [Workers & Pages](https://dash.cloudflare.com/). Choose Create application, then the link to Pages. Select Import an existing Git repository.
2. Choose GitHub and grant Cloudflare access to this repository. Select **SekuDev/coursemate** and **main**.
3. Choose **None** for the framework. Leave the build command and root directory blank. Set the output directory to **dist**. No environment variables are needed for the configured project.
4. Choose **Save and Deploy**. Open the assigned HTTPS address and test the landing page, sample quiz and study home. Use the actual assigned address for authentication below.
5. Open **Supabase → coursemate → Authentication → URL Configuration**. Set Site URL to the production origin. Add the exact trusted site address with a trailing slash to the redirect allowlist. Remove old local addresses unless needed for development. Save. Keep email confirmations on.
6. In CourseMate choose **Sign in → Create an account** with the reserved owner address. Open your confirmation email and return to sign in. Go to **Profile → Account → Owner control center**. Confirm that the receiving instructions are correct before enabling payments.

The default Supabase email sender is restricted to authorized project team addresses. Configure a supported transactional mail service under Authentication → SMTP before inviting outside users to create accounts. Check the sender’s terms and free allowance first. Guest study works independently. Never disable email confirmation to work around delivery issues.

See [Cloudflare static deployment](https://developers.cloudflare.com/pages/framework-guides/deploy-anything/), [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls) and [Supabase mail delivery](https://supabase.com/docs/guides/auth/auth-smtp).

## Membership and payment controls

All local learning features are free. Signed-in students get three cloud snapshots. Plus offers 30 snapshots for ₱100 per 30 days. A renewal extends paid time. A gift can add 7, 30, 90 or 365 days. Revoking a gift preserves paid access. Expiry returns the backup allowance to three without erasing existing archives.

The payment channel is disabled by default. Configure the receiving method and instructions in the control center. A student submits a transaction reference after an external transfer. The owner checks settled funds and the matching reference in the actual receiving account, then types VERIFIED to approve or REJECT to decline. The app neither initiates transfers nor runs recurring charges. The history is a review log, not a bank statement. Review appropriate payment terms, privacy requirements and student support before charging.

The server checks confirmed email, active session, role, ownership, reference uniqueness, a single pending request, submission limits, and configuration revision. Requests are locked during review. The directory can filter repeat rejections for manual investigation. Administrative changes are recorded. Study notes and backup passphrases do not appear in the owner controls.

## Project boundaries

- The CourseMate Supabase project is separate from Pitaka and Nainom. It is already initialized. **Do not rerun setup on it.** A one-use private reservation binds the owner role to a verified user ID. Local storage cannot grant membership.
- For a fresh project only, run [setup.sql](supabase/setup.sql) in the SQL Editor. Change the project URL and browser publishable key in [config.js](dist/config.js), replace the exact Supabase host in [the response headers](dist/_headers) and advance the cache version in [the service worker](dist/sw.js). Never put a secret or service-role key in this repository. Reserve one address privately in the SQL Editor before signup using the example below. Do not commit the real address.
- The private tables have RLS and no permissive policies or direct browser grants. Supabase may report informational “RLS enabled no policy” notices. The authenticated public invoker delegates to an access-checked private function. Leave cm_private outside the exposed schemas.
- User data stays in this browser unless a backup is requested. Local JSON files contain cleartext. Cloud snapshots use AES-GCM with a random IV and a passphrase-derived key. Lost passphrases cannot be recovered. Sign-out clears account credentials but leaves local study notes on this device. Avoid shared devices.
- Backups are for the new nursing edition. Old licenses, encrypted packs, payment records and prior browser data are not automatically transferred. The original ZIP stays untouched.

```sql
insert into cm_private.owner_invite(email_digest)
values (sha256(convert_to(lower(btrim('replace-with-your-own-address@example.invalid')), 'UTF8')));
```

## Local checks

Use Node.js 22 or later from the repository root.

```sh
node tests/check.cjs
node tests/offline.cjs
```

The [database checks](tests/membership.sql) use a rolled-back transaction and are intended for a fresh test database with no users. They refuse populated environments. To view locally, serve **dist** through any static HTTP server on localhost. A new release needs a unique cache name. Close previous browser windows after updating.

## Clinical scope and rights

Independent study aid. The question bank includes inherited CourseMate material and selected updates. The nursing curriculum and PNLE practice sets are study groupings, not an official program or a certification. Clinical, medication and legal content needs nursing educator review before general release. Do not use the drills for patient care or enter real patient identifiers. The anatomy and microscope views are illustrations.

See [the review notes](REVIEW.md) for scope and topic sources. Original CourseMate material © 2026 M.S.C. All rights reserved. Font and icon licenses are in the fonts and media folders.
