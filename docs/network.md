# CAIO Network operations

## Review without a database

Open [the site](../public/index.html) and follow the [local walkthrough](../README.md#review-locally). The test queue is scoped to the current browser tab. Open the organizer queue from the preview notice or from **Organizer review** at the bottom of Network. The preview has no access to production requests.

Run `node --test tests/network.test.js` with Node 22 or newer to exercise the function against simulated database responses. This covers the production configuration gate, public submissions, approval permissions, protected fields, duplicate submissions, lookup codes, decision conflicts, and database errors.

## Connect real requests after review

1. Choose a Supabase project for the network and enable its Data API for the public schema. Run [network.sql](network.sql) once in the SQL editor. The script creates `caio_requests`, enables row-level security, revokes browser roles, and grants the server role the operations it uses. See [Supabase Data API access controls](https://supabase.com/docs/guides/api/securing-your-api).
2. In the Vercel project's **Settings → Environment Variables**, add the three server values below for Production. Keep them out of source control, browser code, and preview environments. Supabase describes its server-only keys in [API keys](https://supabase.com/docs/guides/api/api-keys).
3. Configure request limits for POST traffic to `/api/network`, agree on a retention period for applicant data, and choose who handles access and deletion requests. Review the consent text and contact instructions for your deployment. The app does not verify work email ownership. Confirm applicants independently before sharing private meeting links.
4. After approval, deploy the reviewed revision. The function uses the [Vercel Node.js runtime](https://vercel.com/docs/functions/runtimes/node-js) with no runtime dependencies. Its GET response at `/api/network` reports `live` when settings are present, `preview` on Vercel Preview, or `closed` if configuration is missing. Test the database connection by opening the organizer queue and submitting a controlled test request before inviting applicants.

| Variable | Value |
| --- | --- |
| `SUPABASE_URL` | Project URL in the form `https://PROJECT-REF.supabase.co` |
| `SUPABASE_SECRET_KEY` | Supabase server secret beginning with `sb_secret_` |
| `CAIO_REVIEW_KEY` | Separate randomly generated organizer secret of at least 32 characters, kept in a password manager |

## Run the network

- **Membership** at `/#network/apply` asks for name, work email, role, organization, preferred group, and a decision the person is facing.
- **Roundtables** at `/#network/roundtables` accept seat requests. In [network-data.js](../public/network-data.js), replace each `startsAt: null` with a quoted ISO timestamp including a time zone when confirmed. Local times appear automatically. Registration closes when the session starts. Give each new session a new ID. Retain previous entries so past requests retain their titles.
- **Organizer review** at `/#network/review` requires the organizer key. Filter by request type and decision. Approve or decline a pending request, or reopen a previous decision. The organizer handles group introductions, capacity, scheduling, and meeting links. **Draft email** opens the organizer's email client with the recipient and subject. Review and send manually. Use **Lock queue** when done.
- **My requests** at `/#network/status` shows the request type, submission date, and decision to anyone holding the corresponding private code. A code is returned once at submission and saved locally. Forgetting a code removes the browser copy. To delete the underlying record, an authorized operator must remove it in Supabase. The form accepts one request per email per session or membership. A duplicate submission reports that a request exists.
- **CAIO Spotlight** at `/#network/spotlight` links to published interviews. Update the profiles and featured story together in [network.js](../public/network.js).
- **Maturity assessment** at `/#resource/maturity` runs entirely in the browser. Its recommendations use the three lowest-scoring areas. The scoring rubric and guidance live in [maturity.js](../public/maturity.js).
