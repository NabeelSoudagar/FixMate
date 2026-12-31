# FixMate

## Upgrade your current project

1. In the Supabase project used by .env, run the complete fixmate-marketplace.sql in SQL Editor. It requires the existing public.profiles table and the original signup trigger. It creates private tables and the authenticated public.fixmate_market function. It can be rerun. Do not rerun fixmate-login.sql on your existing database.
2. Keep your existing .env. On a fresh checkout, copy .env.example to .env, enter the project URL and publishable key and run npm ci. A brand new database needs fixmate-login.sql before the marketplace migration.
3. Run npx expo start --go --clear. Press w for web or scan the new QR code with Expo Go for SDK 58. For a static web build run npm run build and serve dist at the domain root. The older offline APK cannot connect to Supabase. Use the native Expo project for mobile. An online Android preview build requires EAS credentials and the public environment variables.
4. Existing technicians sign in, select a service, enter a neighbourhood and visit fee and tap Publish listing. New technician signups supply those details up front. Confirm the email if required. The Account screen lets technicians edit or pause a listing. Only administrators can mark accounts verified. Unverified technicians can take bookings after email confirmation. Suspension hides the listing.
5. Use a separate browser profile or private window for a customer. Select All areas, search by name or service, choose Book visit, pick a time in IST and enter a test address. The technician can accept or decline from Your assignments. Both sides can use Refresh or wait ten seconds. A declined or cancelled booking frees the slot.

## Data and limitations

The public profile table remains private to its owner through existing RLS. The marketplace function checks the authenticated user on every action. Signed-in users can see active technician names, services, areas, rates and aggregate ratings. Booking participants and admins can read booking records, including photos and chat. Never enter a home address as your public service area. The app does not migrate old local demo data. Service areas use typed names rather than GPS. Payments and subscription toggles are demonstrations. Each technician has one primary specialty. Photos are small inline images. For production add private object storage, pagination, rate limits and monitoring.

## Local database tests

Install @electric-sql/pglite in a disposable test workspace with the SQL files and marketplace.test.mjs, then run node marketplace.test.mjs. The script creates a fresh in-memory database and simulated Supabase users, with no remote writes.


## Premium interface

Start with npx expo start --go --clear after switching versions. No new database migration is needed for this visual update. The generated service photos illustrate categories and do not identify the registered professionals. Saved hearts are scoped to the signed-in user in local device storage. On supported phones, selecting a tab, date, time or rating gives a light haptic tick. Reduced motion is respected for decorative effects.

To test booking, select a time and enter an address. Hold the button for 900 milliseconds to send a booking, or use the review option and tap Confirm booking. Releasing early cancels the hold. Both routes send a real booking request to the configured Supabase project.
