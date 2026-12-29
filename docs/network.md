# Set up the CAIO Network

Use a test address you control for the first end-to-end run. The static review is separate from the connected server. A GitHub push is unnecessary for either.

| Where to review | What it does |
| --- | --- |
| [File preview](../public/index.html) or the [sample dashboard](http://127.0.0.1:4185/#network/review) while running | Uses this tab only. Choose **Load examples** to see fictitious requests, **Preview emails** to read the messages, and **Sign out** to simulate Microsoft or Google sign-in. |
| [Connected dashboard](http://localhost:4191/#network/review) | Uses the local server and project settings below. Once configured, forms write real records and send real messages. |
| Vercel Preview | Always uses sample data. Production keys are unnecessary here. |

## 1. Create the Supabase project

1. Sign in at [Supabase](https://supabase.com/dashboard/new). Select your organization, choose a plan, and create a project named **caiohub** in an appropriate region. Store the database password in a password manager. The website does not use that password.
2. Open **Connect** and copy the project URL. In **Settings → API Keys**, copy the publishable key and a server secret key. Create a dedicated secret if needed. Use the new keys described in [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys).
3. In the repository root, open the ignored file `.env.local`. If starting a fresh checkout, copy [network.env.example](network.env.example) there first. Fill in the first three values. Never commit this file, paste keys into chat, or put secrets in `public`.
4. In the project’s Data API settings, ensure the Data API is enabled and the public schema is exposed. The table will be restricted to the server role. See [Supabase Data API permissions](https://supabase.com/docs/guides/api/securing-your-api).

## 2. Create the table and dashboard

1. Open **SQL Editor → New query** in that project.
2. Paste the entire [network.sql](network.sql) file by itself into the empty editor. Click **Run**. Successful setup returns no rows. The single `DO` block also upgrades the earlier review schema in place.
3. Open a **second new query**. Run only [network-check.sql](network-check.sql) or type `select public.caio_dashboard() as stats;`. Expect one row with counts, all zero for a new database. Keep this check separate from the setup block so each run uses one prepared statement.
4. Open **Table Editor → public → caio_requests**. Confirm the table exists and row-level security is enabled. Leave browser roles without table policies. The server alone calls the Data API for these records.
5. In the repository root run `node scripts/check-network.js`. This read-only diagnostic prints no credentials, names, or application details. Look for the database and dashboard success lines. Pending provider or mail checks are expected until later steps. If the table or function is missing, check you used the same project, ran the full SQL file, and enabled the public schema in Data API settings.

## 3. Configure verification codes

1. In **Authentication → Sign In / Providers**, enable email sign-in, signups, and **Confirm email**.
2. In **Authentication → Email → Templates**, edit both **Confirm sign up** and **Magic link or OTP**. Keep the token expression in double braces in both bodies. Save each template with the subject **Your CAIO Network verification code**.

```html
<h2>Confirm your email for CAIO Network</h2>
<p>Enter this one-time code in the tab where you started your request.</p>
<p><strong>{{ .Token }}</strong></p>
<p>If you didn’t request a code, ignore this message.</p>
```

Supabase chooses the template according to whether the address is new or already confirmed. See [passwordless email sign-in](https://supabase.com/docs/guides/auth/auth-email-passwordless). The app accepts numeric codes of 6–10 digits. A code request creates a Supabase Auth identity. The application is inserted only after verification succeeds. The separate private code in the confirmation email lets the applicant check a decision.

## 4. Configure organizer sign-in

Use either provider or both. Keep only configured names in `CAIO_AUTH_PROVIDERS`. The value for Microsoft is `azure`. The value for Google is `google`. For both, use `google,azure`.

### Supabase redirect settings

1. In **Authentication → URL Configuration**, set **Site URL** to the canonical public origin. Use `https://caiohub.vercel.app` if that is still the public address. If a custom domain is primary, use its exact origin instead.
2. Add `http://localhost:4191/api/auth` and the public origin followed by `/api/auth` to **Redirect URLs**. For example, add `https://caiohub.vercel.app/api/auth`. Save. See [Supabase redirects](https://supabase.com/docs/guides/auth/redirect-urls).
3. Open your chosen provider in **Authentication → Sign In / Providers**. Copy its Supabase callback URL, normally `https://PROJECT-REF.supabase.co/auth/v1/callback`. The external provider redirects to Supabase, then Supabase redirects to the CAIO Hub URL from step 2.

### Option A · Google

1. In [Google Auth Platform](https://console.cloud.google.com/auth/overview) choose a project. Configure branding, audience, and your test account if the app is in testing. Enable the basic OpenID, email, and profile scopes.
2. In **Clients** create an OAuth client of type **Web application**. Add the site origin and `http://localhost:4191` to authorized JavaScript origins. Add the exact Supabase callback URL to authorized redirect URIs.
3. Copy the Google client ID and secret into Supabase’s Google provider. Enable and save. See [Supabase’s Google setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

### Option B · Microsoft

1. In [Microsoft Entra](https://entra.microsoft.com/) go to **App registrations → New registration**. Choose the supported account types for your organizers. Add the Supabase callback URL as a **Web** redirect URI.
2. Copy the application client ID. In **Certificates & secrets**, create a client secret and save its **Value**. Track its expiration. Configure the optional `xms_edov` ID-token claim following [Supabase’s Azure configuration](https://supabase.com/docs/guides/auth/social-sign-in/auth-azure).
3. In Supabase’s Azure provider enter the client ID, client secret value, and the tenant URL matching your account choice. For a single organization, use `https://login.microsoftonline.com/YOUR-TENANT-ID`. Enable and save. The app requests the email scope.

### Give yourself organizer access

1. With a current Node.js 24 LTS release and dependencies installed, run `node scripts/local.js` in the repository root. For a new checkout run `pnpm install --frozen-lockfile` first. Stop and restart this server after editing `.env.local`. A server already running on port 4191 only needs restarting after settings change.
2. Open the [organizer sign-in](http://localhost:4191/#network/review) and sign in with the provider you enabled. On the first visit the **account does not have organizer access** message is expected. This creates your Supabase Auth identity while keeping the review queue private.
3. Open **Supabase → Authentication → Users**. Verify your own account and provider. Copy its **User UID** into `CAIO_ADMIN_IDS` in `.env.local`. Multiple trusted user IDs may be separated with commas. Use the Supabase UUID, not a Google or Microsoft app ID. Set `CAIO_ADMIN_EMAIL` to the single inbox that should receive new-request alerts.
4. Restart the server and sign in again. You can view the dashboard before setting up mail. Submissions and decisions remain disabled until all required settings are present. The sign-in session uses an HttpOnly cookie for at most one hour. OTP sign-in alone never grants organizer access.

## 5. Enable email delivery

The integration uses Resend for both verification mail through Supabase SMTP and application mail through the Resend API. The [built-in Supabase sender](https://supabase.com/docs/guides/auth/auth-smtp) restricts recipients and volume.

1. In [Resend Domains](https://resend.com/domains), add a sending subdomain you own, such as `updates.example.com`. Use your real domain. In the DNS provider add only the records and hostnames Resend shows for this sending subdomain. Leave the website and existing inbox records intact. Follow [Resend’s GoDaddy instructions](https://resend.com/docs/guides/dns/godaddy) if GoDaddy hosts DNS. Wait until the domain shows **Verified**.
2. Create a sending key restricted to your verified domain in [Resend API Keys](https://resend.com/api-keys). Put it in `RESEND_API_KEY`. Put the bare sender address in `CAIO_FROM_EMAIL`, such as `network@updates.example.com` with your actual verified domain.
3. In **Supabase → Authentication → Email → SMTP Settings**, enable custom SMTP. Use sender name **CAIO Hub**, the same sender address, host `smtp.resend.com`, port `465`, username `resend`, and a Resend API key as the password. Save. A separate scoped key for SMTP makes rotation easier. See [Resend SMTP for Supabase](https://resend.com/docs/send-with-supabase-smtp).
4. Review [Supabase Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits) and apply request limits to the public POST route `/api/network` before inviting applicants. Requesting or resending a code uses the project's Auth email allowance.

## 6. Check settings and test

| Variable | Local value | Vercel Production value |
| --- | --- | --- |
| `SUPABASE_URL` | Project URL, no paths | Same |
| `SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…` | Same |
| `SUPABASE_SECRET_KEY` | `sb_secret_…` | Same, sensitive |
| `CAIO_SITE_URL` | `http://localhost:4191` | Exact HTTPS origin, no path, trailing slash or hash |
| `CAIO_AUTH_PROVIDERS` | `google`, `azure` or `google,azure` | Same |
| `CAIO_ADMIN_IDS` | Approved Supabase user UUIDs | Same |
| `CAIO_ADMIN_EMAIL` | Organizer alert inbox | Same |
| `RESEND_API_KEY` | Resend sending key | Same, sensitive |
| `CAIO_FROM_EMAIL` | Verified sender address | Same |

1. Run `node scripts/check-network.js` and restart the server. Check [local mode](http://localhost:4191/api/network). `setup` means organizer sign-in can be configured. `live` means required settings are present. Delivery still needs testing.
2. Submit [an application](http://localhost:4191/#network/apply) using an inbox you control. Enter the emailed OTP. Check that the application appears once in the Supabase table, that you receive the confirmation with the private lookup code, and that the alert goes to the organizer inbox.
3. Open [Organizer review](http://localhost:4191/#network/review), approve the application, and check the welcome email and [My requests](http://localhost:4191/#network/status). Repeat for a [roundtable](http://localhost:4191/#network/roundtables) to check the separate seat approval message.
4. Check the totals. Filter the review queue and export CSV. Totals cover all requests. The file includes all matching pages and private contact details. It excludes lookup codes and authentication credentials. Store exports privately and remove test records in Supabase when done.
5. Use **Email activity** to identify unsent messages. **Retry email** attempts only the missing sends. Provider acceptance is recorded separately from inbox delivery. Use [Resend Logs](https://resend.com/logs) to investigate bounces and delivery. The app uses [idempotency keys](https://resend.com/docs/dashboard/emails/idempotency-keys) for retries. Reopening a request and then approving again sends a new approval. Declines and reopenings update My requests without sending mail.

## 7. After website approval

In **Vercel → caiohub → Settings → Environment Variables**, add the nine production values above to **Production** only. Keep the repository root as the project root. Use the build and output settings in `vercel.json`. The build renders the public site into `dist` and the two server functions remain under `api`. Set the production origin to `https://www.caiohub.net` and allow `https://www.caiohub.net/api/auth` in Supabase. A [new deployment](https://vercel.com/docs/environment-variables/managing-environment-variables) picks up the variables. Review and approve the site before merging to the production branch.

Choose a contact for data access or deletion requests and a retention period before public launch. The Supabase Auth identity and the application record are separate. Forgetting a lookup code only removes the local copy. Email verification checks control of the inbox. The organizer still reviews identity, suitability, capacity, and event logistics.

## Maintenance

- Edit `public/network-data.js` to set roundtable dates using ISO timestamps with UTC offsets. Keep previous IDs stable. Each session allows one request per email. Registration closes at the start time.
- Edit `public/network.js` to update executive profiles. The assessment in `public/maturity.js` runs locally and never submits answers.
- Run `node --test tests/network.test.js` for automated tests with simulated HTTP responses. Use the connected walkthrough above to verify real services.
