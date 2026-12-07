# EstateAura deployment guide

This guide prepares the existing React/Vite frontend, Flask API, and MySQL-compatible database for deployment. It keeps the current pages, API, and database models. **Do not run migrations or the sample seed script against the database you are moving.**

## Deployment configuration already in the project

- Frontend: select `frontend` as the Vercel Root Directory. Its build is `npm run build`, and Vite outputs `dist`. `frontend/vercel.json` sends direct page visits and refreshes to the React app.
- Backend: select `backend` as the Render Root Directory. `wsgi.py` exposes the Flask app as `app`; the production command is `gunicorn wsgi:app --bind 0.0.0.0:$PORT`.
- Render setup: the repository-root `render.yaml` describes a **Free** web service, Python version, health check and required variables. It does not create a database or Cloudinary account. Variables marked for manual entry must be supplied in Render before the service can start.
- Python version: `backend/.python-version` pins the Render runtime to Python 3.14.10.
- Database: the app supports TiDB using the existing PyMySQL driver. When `MYSQL_SSL=true`, it verifies the TLS certificate and host name. The TiDB Starter connection requires TLS and port 4000.
- Images: new uploads use Cloudinary when `STORAGE_BACKEND=cloudinary`. The backend validates/re-encodes images and stores Cloudinary URLs and IDs in the existing `property_images` records. The browser receives only image URLs; the Cloudinary API secret stays on the backend.
- Existing images: the prior project audit found that current image records refer to six project-tracked files under `backend/uploads/properties`. The database export does not contain these files, but they are present in the backend project. The frontend points local `/uploads/...` paths to `VITE_BACKEND_URL`, so these files can continue to load from Render. New uploads should use Cloudinary because Render Free disk is temporary.
- Health check: `GET /api/health` confirms that Flask is responding. It does not query MySQL; use the database verification steps below as well.

## Free plan notes

Provider limits can change. Check the linked official pages again when you create accounts.

| Service | Current free allowance and behavior | Card / student-project notes |
| --- | --- | --- |
| Vercel Hobby | 100 GB Fast Data Transfer/month, 6,000 build minutes, and 100 deployments/day in the current published limits. No sleep for static files. Free features can pause after limits are reached. | Free for personal projects; the Hobby terms restrict commercial use. The official signup flow supports email or Git login; adding a card is associated with upgrading, not the free signup. [Hobby plan](https://vercel.com/docs/plans/hobby), [limits](https://vercel.com/docs/limits), [signup](https://vercel.com/docs/accounts). |
| Render Free Web Service | 750 shared instance-hours per workspace/month. Sleeps after 15 minutes without incoming traffic; waking can take about one minute. Its filesystem is temporary, services can restart, and free services cannot attach persistent disks. Free bandwidth and build-pipeline amounts are shown in the account usage page; exceeding limits can suspend services/builds if no payment method is present. | Render’s free deployment walkthrough says no payment is required. It is suitable for a student demo, not dependable always-on production. [Free services](https://render.com/docs/free), [first deploy](https://render.com/docs/your-first-deploy). |
| TiDB Cloud Starter (MySQL-compatible) | For each of the first five eligible instances in an organization: 5 GiB row storage, 5 GiB columnar storage, and 50 million Request Units/month. It does not have Render-style 15-minute sleeping; public connections may close after network idle timeouts. When free quotas are reached, new connections may be denied and existing operations throttled until reset. | No card is required when staying within the free allowance and setting spending limit to zero. MySQL-compatible, but still test this project’s schema and query behavior before switching. [Starter plan/quota](https://docs.pingcap.com/tidbcloud/select-cluster-tier/?plan=starter), [connection limits](https://docs.pingcap.com/tidbcloud/serverless-limitations/). |
| Cloudinary Free | 25 monthly credits shared across storage, image delivery bandwidth, and transformations. One credit represents 1 GB stored, or 1 GB image delivery bandwidth, or 1,000 transformations; these are alternatives within one shared pool, not separate allowances. Usage for bandwidth and transformations uses a rolling 30-day window. | Free plan says no card required. The app’s **10 MB per-image limit is an EstateAura setting**, not Cloudinary’s published maximum: Cloudinary’s signed upload API supports up to 100 MB subject to account limits. [Pricing](https://cloudinary.com/pricing), [usage rules](https://cloudinary.com/documentation/billing_and_plans), [upload limits](https://cloudinary.com/documentation/upload_images). |

This combination is low-cost for a student demonstration, but it is not a reliable always-on production setup: Render sleeps, and TiDB/Cloudinary quotas can limit service. Keep a separate backup. Do not enable spending limits or paid plans unless you choose to do so.

### Other hosting choices checked

| Provider | Current option | How it compares for EstateAura |
| --- | --- | --- |
| Railway | Free includes $1/month of usage, up to 0.5 GB RAM and a 0.5 GB persistent volume per project; MySQL can run as a single-node service. Services sleep after roughly 5–10 minutes without outbound activity and wake on request. The service stops when its $1 credit is used. No card is required for Free. | Technically a compact Flask + MySQL deployment is possible, but database, backend, storage, and egress all consume the same small credit. It is less predictable than TiDB's separate database quota and Render's free web-service allocation. [Railway Free plan](https://docs.railway.com/pricing/free-plan). |
| Aiven | Its current MySQL page says new free MySQL services are no longer available. The lowest listed managed MySQL plan is Developer at $5/month, with 8 GB storage, 1 CPU and 1 GB RAM; it is always on. | A straightforward low-cost option if a native MySQL service and persisted database are more important than staying at $0. Confirm regional availability and final price before creating it. [Aiven MySQL plans](https://aiven.io/pricing/mysql), [free MySQL retirement notice](https://aiven.io/free-mysql-database-retired). |
| PlanetScale | No free database plan is currently offered; new databases require a paid plan. | Not a free choice for this project. [PlanetScale free-plan status](https://support.planetscale.com/hc/en-us/articles/32303734121239-Does-PlanetScale-offer-any-free-plans). |

**Recommendation:** for a student project or non-commercial public demo, keep the existing Vercel frontend, use Render Free for Flask, TiDB Cloud Starter for the MySQL-compatible database, and Cloudinary Free for new images. This can be accessed publicly, but it is a demo architecture with cold starts and quotas. For a real estate business or dependable public production service, budget for always-on backend/database hosting and verify the Vercel plan permits the site's use. Vercel's Hobby terms limit use to personal/non-commercial projects; its Pro plan is currently $20/month. Render's paid web service starts at $7/month and Aiven MySQL Developer is listed at $5/month, so a low-cost always-on backend plus native MySQL starts around $12/month before tax/usage, with Vercel Pro adding $20/month if required. Prices and terms can change; confirm them before enabling paid services. [Vercel plans](https://vercel.com/docs/plans/hobby), [Render pricing](https://render.com/pricing), [Aiven pricing](https://aiven.io/pricing/mysql).

## 1. Prepare the code and GitHub repository

From PowerShell, the current Windows project can be checked with:

```powershell
cd C:\Users\User\Desktop\EstateAura\backend
venv\Scripts\python.exe -m pytest -v
cd ..\frontend
npm.cmd install
npm.cmd run build
npm.cmd test
```

For a new Windows computer, install Python 3.14 and Node.js, then create the backend environment:

```powershell
cd C:\Users\User\Desktop\EstateAura\backend
py -3.14 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
cd ..\frontend
npm.cmd install
```

The Git ignore rules exclude `.env`, frontend build output, virtual environments and user uploads. Keep any SQL backup outside the repository (for example, in Documents). Before committing, inspect the staged file list and make sure it contains no `.env`, SQL backup, credential file, or private upload.

```powershell
cd C:\Users\User\Desktop\EstateAura
git status --short
git add .
git status --short
git diff --cached --name-only
git commit -m "Prepare EstateAura deployment"
git push
```

Only stage and push after checking the file list. `.env.example` contains placeholders; it is safe to commit. Never copy real values from `.env` into GitHub or Vercel.

## 2. Create and prepare the hosted TiDB database

1. Create a TiDB Cloud **MySQL-compatible Starter** instance. Choose a region close to the Render region if possible. Leave the monthly spending limit at zero to remain on the free quota.
2. In TiDB’s Connect panel, note the host, database name, username (including the TiDB-generated prefix), password, and port. Starter uses port `4000` and TLS. Do not send those values in chat or commit them.
3. Keep the existing local database unchanged. Export it to a new backup file. The easiest method is MySQL Workbench: choose **Server → Data Export**, select `estateaura_db`, export its tables and data to a self-contained file, and save it outside the project folder. Do not choose options that drop or alter the local schema.

   Optional Windows command-line export (adjust the MySQL installation folder and local username):

   ```powershell
   $mysqlBin = "C:\Program Files\MySQL\MySQL Server 8.0\bin"
   & "$mysqlBin\mysqldump.exe" --user=YOUR_LOCAL_MYSQL_USER --password --single-transaction --set-gtid-purged=OFF --column-statistics=0 --databases estateaura_db --result-file="$env:USERPROFILE\Documents\estateaura_db_backup.sql"
   ```

   `mysqldump` asks for the local password. This writes a separate backup and does not delete or change the local database. Keep the backup private.

4. Before importing, verify that Workbench is connected to the **hosted TiDB endpoint**, not your local MySQL. Create the destination database there if it does not exist:

   ```sql
   CREATE DATABASE estateaura_db;
   ```

   This is for the new hosted instance only. Do not run it on your local database.

5. In Workbench, create a connection with TiDB’s host, port `4000`, prefixed username and password. Configure SSL as **Require** or **Verify Identity** and use the system/ISRG root CA when Workbench asks for a CA file. TiDB requires TLS for Starter public connections. Its `mysql+pymysql` example uses certificate and host-name verification. [TiDB TLS instructions](https://docs.pingcap.com/tidbcloud/secure-connections-to-serverless-clusters/), [PyMySQL connection example](https://docs.pingcap.com/developer/dev-guide-sample-application-python-pymysql/).
6. In Workbench, choose **Server → Data Import**, select the self-contained backup, choose the hosted `estateaura_db` destination, then start the import. Do not select any drop/recreate action against the local server. This import copies records; it does not delete the source database.
7. Verify the hosted copy before configuring Render. In Workbench, run read-only checks on both the local database and TiDB and compare the counts:

   ```sql
   SHOW TABLES;
   SELECT COUNT(*) FROM users;
   SELECT COUNT(*) FROM properties;
   SELECT COUNT(*) FROM property_images;
   SELECT COUNT(*) FROM favourites;
   SELECT COUNT(*) FROM enquiries;
   SELECT COUNT(*) FROM contact_messages;
   SELECT COUNT(*) FROM amenities;
   SELECT COUNT(*) FROM property_amenities;
   SELECT 1;
   ```

   Check that all eight tables exist, the row counts match the source, and the import log has no errors. Do not run `database/schema.sql`, `flask db upgrade`, migrations, or `seed.py` on the imported copy. TiDB supports MySQL protocol and common MySQL 5.7/8 syntax, but it has differences; this import and a later application smoke test are required before switching. [TiDB MySQL compatibility](https://docs.pingcap.com/tidbcloud/mysql-compatibility/?compatibility=mysql&plan=starter).

8. For database firewall rules, allow the Render service’s outbound CIDR ranges from its **Connect → Outbound** panel. Render uses shared ranges by region, so the database rule can be broader than one IP. Avoid leaving TiDB’s default allow-all rule in place if you can use the Render ranges. TiDB Starter does not provide private VPC peering with Render Free. [Render outbound IPs](https://render.com/docs/outbound-ip-addresses), [TiDB Starter firewall](https://docs.pingcap.com/tidbcloud/configure-serverless-firewall-rules-for-public-endpoints/).

## 3. Set up Cloudinary for future property uploads

1. Create a Cloudinary account and remain on the Free plan if its 25-credit pool is enough for your expected storage and traffic.
2. From Cloudinary’s dashboard, copy the cloud name, API key and API secret into a secure place temporarily. Do not put the API secret in React, Vercel, GitHub, or `.env.example`.
3. The Render backend will receive `STORAGE_BACKEND=cloudinary` and the three `CLOUDINARY_*` values. The existing Flask upload route validates an image, makes a signed server-to-server upload, and saves the returned HTTPS URL and public ID with the property. Image deletion uses the stored image provider, so existing local images remain deletable after Cloudinary is enabled.
4. The browser already handles both absolute Cloudinary HTTPS URLs and local `/uploads/...` paths. Existing project-tracked showcase images can continue to load from the Render backend. Cloudinary will be used for **new** uploads after the setting is enabled; this does not automatically copy old images into Cloudinary.

No Cloudinary account or upload was created or tested during this preparation.

## 4. Create the Flask service on Render

1. Import the GitHub repository into Render and choose **Web Service**. You can use the repository’s `render.yaml` Blueprint or enter the same settings manually.
2. Confirm the service is **Free**, the Root Directory is `backend`, the Build Command is `pip install -r requirements.txt`, and the Start Command is `gunicorn wsgi:app --bind 0.0.0.0:$PORT`. The health check is `/api/health`. Do not add a migration or seed command.
3. Add the database and Cloudinary variables from the next section. Keep both secret keys different and at least 32 characters. The Blueprint can generate random secret values; do not replace them with any value from your local `.env`.
4. Use the TiDB values from its Connect panel, including the prefixed username and database name. Set `MYSQL_SSL=true`; on Render’s Linux runtime, the configured CA path is `/etc/ssl/certs/ca-certificates.crt`.
5. Set `CORS_ORIGINS` to the exact Vercel production origin, with `https://` and no trailing slash. Do not use `*`. If you use a Vercel preview later, add its exact HTTPS origin only if it must call this backend.
6. Deploy the service from Render. The process starts through Gunicorn and serves the Flask `wsgi:app`. Visit `https://YOUR-RENDER-SERVICE.onrender.com/api/health`; expect a small JSON response with `status: ok`. This is an application health check, not a database check.

Render’s official Flask instructions use Gunicorn. [Render Flask deployment](https://render.com/docs/deploy-flask), [Blueprint settings](https://render.com/docs/blueprint-spec), [health checks](https://render.com/docs/health-checks).

## 5. Deploy React on Vercel

1. Import the same GitHub repository into Vercel.
2. Set **Root Directory** to `frontend`, framework preset to Vite, Install Command to `npm install`, Build Command to `npm run build`, and Output Directory to `dist`.
3. Set these Production variables. They are public URLs, not secrets:

   | Variable | Example shape |
   | --- | --- |
   | `VITE_API_BASE_URL` | `https://YOUR-RENDER-SERVICE.onrender.com/api` |
   | `VITE_BACKEND_URL` | `https://YOUR-RENDER-SERVICE.onrender.com` |

4. Deploy and note the Vercel production domain, such as `https://your-project.vercel.app`. In Render, set `CORS_ORIGINS` to that exact origin and redeploy/restart the backend if you changed it. If you then change either Vite URL, redeploy the frontend so Vite rebuilds with the new values.
5. Visit a page directly and refresh it, including an admin dashboard URL. The existing Vercel rewrite sends client-side routes to `index.html`. [Vercel Vite build settings](https://vercel.com/docs/frameworks), [Vercel rewrite settings](https://vercel.com/docs/project-configuration/vercel-json).

Never add `MYSQL_PASSWORD`, `DATABASE_URL`, `SECRET_KEY`, `JWT_SECRET_KEY`, or `CLOUDINARY_API_SECRET` to Vercel. Vite variables are bundled into frontend JavaScript and are visible to visitors.

## 6. Environment variables

Set backend variables in **Render → EstateAura service → Environment**. The root `.env.example` is for local reference only. Do not upload your real `.env` file.

| Backend variable | Required value |
| --- | --- |
| `APP_ENV` | `production` |
| `FLASK_DEBUG` | `0` |
| `SECRET_KEY` | Random private value, 32+ characters |
| `JWT_SECRET_KEY` | A different random private value, 32+ characters |
| `JWT_ACCESS_TOKEN_EXPIRES_MINUTES` | Optional; default `60` |
| `JWT_REFRESH_TOKEN_EXPIRES_DAYS` | Optional; default `7` |
| `MYSQL_HOST` | TiDB host name from its Connect panel |
| `MYSQL_PORT` | `4000` for TiDB Starter |
| `MYSQL_USER` | TiDB username including its generated prefix |
| `MYSQL_PASSWORD` | TiDB password |
| `MYSQL_DATABASE` | `estateaura_db` (or the exact hosted database name) |
| `MYSQL_SSL` | `true` |
| `MYSQL_SSL_CA` | `/etc/ssl/certs/ca-certificates.crt` on Render Linux |
| `CORS_ORIGINS` | Exact Vercel origin, e.g. `https://your-project.vercel.app` |
| `STORAGE_BACKEND` | `cloudinary` |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `MAX_CONTENT_LENGTH_MB` | Optional; default `16` for the whole request |
| `MAX_IMAGE_SIZE_MB` | Optional; default `10` per image (EstateAura cap) |
| `UPLOAD_FOLDER` | Optional; default `uploads`; tracked existing images are under this folder |

`DATABASE_URL` is an alternative to the five `MYSQL_*` connection values. For this project, use a SQLAlchemy URL beginning `mysql+pymysql://` and percent-encode special characters in the username/password. Keep `MYSQL_SSL=true` even when using `DATABASE_URL`; the app applies the TLS options from that variable. Prefer the separate Render fields so the password is stored as a secret rather than embedded in a URL.

Render provides `PORT`; the Blueprint’s Gunicorn command binds to it. `PYTHON_VERSION=3.14.10` is set by `backend/.python-version` and the Blueprint. Frontend variables belong in **Vercel → Project → Settings → Environment Variables**, not in Render.

## 7. Verify the live website

Use your own existing accounts and test records. Do not use sample seed credentials.

1. Open the Render `/api/health` URL. Allow about a minute for the first request if the free service was asleep.
2. Open the Vercel homepage and refresh direct routes. Check the browser Console and Network tabs for CORS, 404, or failed API requests.
3. Load public property listings and open a property detail page. Confirm local showcase images and any Cloudinary HTTPS images display.
4. Register a test user, sign in, sign out, and sign in again. A JWT signing key change invalidates previously issued tokens, so set the final keys before user testing.
5. Create a test property with a small valid JPG/PNG/WebP, edit it, and confirm it remains visible. Check the Cloudinary dashboard for the new asset. Delete only the test listing after verifying the end-to-end behavior.
6. Test favourites, property enquiries, and contact submissions. Sign in with an existing admin account and confirm the admin enquiry status, contact messages, moderation and dashboard features load. Verify a non-admin cannot access admin endpoints.
7. Wait for the Render service to sleep, then revisit the site. Expect the first API request to be slower. Confirm the test upload still displays after a Render restart; that demonstrates the new upload is in Cloudinary, not temporary disk.
8. Keep the original local database and the export backup until you have compared records and used the hosted application successfully. Do not point a second live deployment at the same database while testing destructive actions.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| Render says the app failed to start | Confirm Root Directory `backend`, Python `3.14.10`, `pip install -r requirements.txt`, and `gunicorn wsgi:app --bind 0.0.0.0:$PORT`. Inspect Render logs; do not add a migration command. |
| Backend fails during production checks | Ensure `APP_ENV=production`, both secret keys exist and are 32+ characters, `CORS_ORIGINS` contains HTTPS only, and TiDB/Cloudinary variables are set. |
| Database connection refused or times out | Verify TiDB is MySQL-compatible Starter, host/username prefix/password/database are exact, port is `4000`, TLS is `true`, and TiDB firewall permits the Render outbound ranges. |
| TLS certificate verification fails | Check `MYSQL_SSL=true` and `MYSQL_SSL_CA=/etc/ssl/certs/ca-certificates.crt`. Confirm the Render OS has the CA bundle and compare with TiDB’s TLS instructions. Do not turn off certificate verification to bypass the error. |
| TiDB import fails | Review the import log and unsupported MySQL features. Check that the destination is a fresh hosted database and compare `SHOW CREATE TABLE` results. Do not run the project schema or migrations as a shortcut. TiDB Starter does not support stored procedures, triggers, or events. |
| A Vercel page refresh returns 404 | Confirm Vercel Root Directory is `frontend` and `frontend/vercel.json` was committed with the SPA rewrite. |
| Frontend reports CORS | `CORS_ORIGINS` must exactly match the browser’s Vercel origin including scheme and hostname, with no path or trailing slash. Restart/redeploy Render after changing it. |
| Frontend API requests use the wrong address | Set `VITE_API_BASE_URL` with `/api` at the end and `VITE_BACKEND_URL` without `/api`; redeploy Vercel after changing either. |
| New property image upload fails | Keep one image at or below 10 MB and the whole multipart request at or below 16 MB. Check Render logs for Cloudinary configuration or quota errors. The API secret must be in Render only. |
| Existing image does not load | Confirm the local file exists in the deployed `backend/uploads/properties` folder and `VITE_BACKEND_URL` points to the Render service. Database records store local paths; importing MySQL alone does not move files. |
| Login works but a previously signed-in user is logged out | JWT secrets differ between deployments or were changed. Use the final Render keys and sign in again. |
| First request after quiet time is slow | Render Free sleeps after 15 idle minutes and can take about one minute to wake. This is expected on the free plan. |
| Database rejects new connections after some usage | Check TiDB quota and firewall usage. Free Starter restricts new connections or throttles work at quota; do not add spending without deciding on a paid limit. |

## Final deployment checklist

- [ ] GitHub contains the project code but no `.env`, SQL backup, password, API key, or private upload.
- [ ] Hosted TiDB is the MySQL-compatible Starter type, uses TLS, and passes row-count checks against local MySQL.
- [ ] Existing local MySQL remains intact and the backup is kept outside the repository.
- [ ] TiDB firewall permits the Render egress range without an unnecessary allow-all rule.
- [ ] Cloudinary environment is configured privately on Render; no upload secret is in Vercel.
- [ ] Render is Free, runs Gunicorn, reports a healthy `/api/health`, and has no migration or seed startup step.
- [ ] Vercel root/build/output settings are `frontend` / `npm run build` / `dist`.
- [ ] Vercel URL, Render API URL and exact CORS origin match.
- [ ] Login, registration, properties, image upload, favourites, enquiries, contact and admin permissions are verified live.
- [ ] Free-plan quotas, Render sleep, and temporary Render disk are acceptable for this demo.

Preparation does not create accounts or deploy. Actual provider setup and live verification should happen only after your approval.

## Password reset email configuration

The Flask backend sends password reset links through the official Mailjet Send API v3.1 over HTTPS. SMTP is not used. Add these values to the **Render backend's private environment settings only**; never add Mailjet credentials to Vercel or frontend files:

| Variable | Purpose |
| --- | --- |
| `MAILJET_API_KEY` | Mailjet API Key (Basic Auth username). |
| `MAILJET_SECRET_KEY` | Mailjet Secret Key (Basic Auth password). |
| `EMAIL_FROM` | Sender email address that Mailjet has validated and activated. |
| `EMAIL_FROM_NAME` | Sender display name, normally `EstateAura`. |
| `EMAIL_API_TIMEOUT_SECONDS` | HTTPS connection/read timeout; defaults to 8 seconds and accepts 1–30 seconds. |
| `FRONTEND_URL` | Public EstateAura Vercel site origin. Production must use HTTPS. |
| `PASSWORD_RESET_TOKEN_TTL_MINUTES` | Reset link lifetime; defaults to 30 minutes (maximum 120). |

The adapter posts to `https://api.mailjet.com/v3.1/send` with HTTP Basic Auth and the Send API v3.1 `Messages` payload. It sends both plain-text and HTML versions. It requires a 2xx HTTP response, `Messages[0].Status` equal to `success`, and a matching recipient entry before considering the submission accepted. Redirects are rejected, TLS certificate verification is enabled, and provider response bodies and credentials are not logged. See [Mailjet Send API v3.1](https://dev.mailjet.com/email/guides/send-api-v31/) and [Mailjet's endpoint reference](https://dev.mailjet.com/email/reference/send-emails/).

Mailjet requires the `From.Email` sender to be validated and active. A custom domain is not assumed by this project, but Mailjet's sender-verification requirements still need to be completed for the chosen sender address. No real API credentials have been used and real delivery has not been tested. If configuration is missing, the API returns the existing generic temporary-unavailability response. Unknown addresses, accepted submissions, and Mailjet failures receive the same generic `202` response; failed submissions are logged without provider details and the unusable reset token is cleared.

Delivery is synchronous, so the API request waits for Mailjet (up to the configured timeout). Unknown-account requests use the same minimum response window to reduce timing-based account discovery. This avoids a process-local queue losing messages during Render restarts, but makes this endpoint wait at least the configured timeout (8 seconds by default). The endpoint applies in-process limits of 20 requests per IP and 5 per normalized submitted email per hour. The counters are HMAC-keyed and keep no raw email values, but they reset when Render restarts and are not shared across multiple server workers; this is basic abuse protection, not a durable distributed limiter. For a larger public service, use a shared rate-limit store and a durable delivery queue.

### Additive password-reset database migration

The migration adds two nullable columns to `users` and one unique index on the token-hash column. It does not change existing account data. Before applying it to a hosted database, make a backup and confirm the columns and index are not already present. First test against a separate restored copy. Then, from the `backend` folder with the intended hosted database configured privately, run:

```powershell
flask --app run db upgrade
```

Do not run this command against local MySQL unless you intentionally choose that database. A fresh database created from the updated `database/schema.sql` already includes the fields, so do not apply this migration to that fresh schema. Never add the database URL, Mailjet API Key or Mailjet Secret Key to GitHub or frontend variables.
