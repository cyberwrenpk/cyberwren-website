# CyberWren Website — GitHub + Netlify + Certificate Verification

This package contains the complete CyberWren website with a **live certificate
verification backend** built for Netlify (Netlify does not run PHP/MySQL, so the
backend is Netlify Functions + PostgreSQL).

```
index.html                  website (all pages)
assets/style.css            website styles (separate file)
assets/script.js            website behaviour + verification form (separate file)
assets/*.jpg / *.png        images, logos, certificate-template.png
cyberwren-certificate-template.png   approved certificate design (print template)
database/
  cyberwren-certificate-database-postgres.sql   <- USE THIS on Netlify
  cyberwren-certificate-database.sql            original MySQL version (reference)
netlify/functions/
  verify-certificate.mjs    public: check certificate number or CNIC
  issue-certificate.mjs     admin only: add student + issue certificate
netlify/lib/shared.mjs      database connection, QR code, shared helpers
netlify.toml                Netlify build + functions + security redirects
package.json                backend dependencies (pg, qrcode)
```

## How verification works

1. A student/employer opens **Verify a Certificate**, enters the certificate
   number (e.g. `CW-2026-0001`) or the student's CNIC, and clicks **Verify**.
2. The page calls `/.netlify/functions/verify-certificate`, which looks the
   record up in PostgreSQL and returns only that one certificate.
3. If found, the page renders the certificate in the approved CyberWren design
   with the student's name, course, certificate number, date of issue,
   institute name, issuer (Founder & CEO) name, and a **QR code that encodes
   the verify URL** for that certificate number.
4. Scanning the QR code opens `https://www.cyberwren.com/#/verify?cert=CW-2026-0001`,
   which fills in the number and checks it automatically.
5. If the backend is not configured yet, the page honestly says
   "Verification service not connected yet" — it never fakes a result.

Every field printed on the certificate is stored in the database:
student name, course name, certificate number, date of issue, institute name,
issuer name/title, verify URL (the QR data), plus the student's CNIC for
lookup (the CNIC is never shown on the website or returned by the API).

---

## Step 1 — Put the code on GitHub

1. Create a free account at https://github.com if you don't have one.
2. Click **New repository**, name it `cyberwren-website`, keep it **Private**
   (recommended), and create it. Do not add a README/.gitignore there.
3. Upload **all files from this ZIP keeping the folder structure exactly**
   (`index.html` at the top, `assets/`, `database/`, `netlify/`, `netlify.toml`,
   `package.json`, `README.md`). In the GitHub web UI: **Add file → Upload files**,
   drag everything in, then **Commit changes**.
   (Or with Git installed: `git init`, `git add .`, `git commit -m "CyberWren website"`,
   `git remote add origin <your repo URL>`, `git push -u origin main`.)
4. **Never upload secrets** (database password, ADMIN_KEY) to GitHub. They go
   only into Netlify environment variables in Step 3.

## Step 2 — Create the PostgreSQL database

Use **Netlify Database** (built into Netlify) or any free PostgreSQL
(Neon, Supabase). Netlify Database:

1. In Netlify, open your site (create it in Step 4 first if needed, then come back).
2. Go to **Extensions / Database** (or **Site configuration → Database**) and
   create a database. Note: Netlify Database needs a **credit-based plan**;
   the free credit-based plan includes databases within its monthly credits.
   Switching an old legacy plan to credit-based is **irreversible** — check
   your plan type first, and only switch if you decide to.
3. Copy the database **connection string** (it looks like
   `postgresql://user:password@host/dbname?sslmode=require`). This is your
   `DATABASE_URL`. Keep it secret.
4. Open the database **SQL editor** (Netlify Database / Neon / Supabase all
   have one), paste the whole contents of
   `database/cyberwren-certificate-database-postgres.sql`, and run it once.
   It creates the `students`, `courses`, `certificates` and `enquiries`
   tables and inserts the 9 CyberWren courses.

## Step 3 — Set environment variables on Netlify

Netlify → your site → **Site configuration → Environment variables → Add a variable**:

| Variable       | Value                                                        |
|----------------|--------------------------------------------------------------|
| `DATABASE_URL` | the PostgreSQL connection string from Step 2                 |
| `ADMIN_KEY`    | a long random secret only you know (used to issue certificates) |
| `SITE_URL`     | optional — `https://www.cyberwren.com` (default if not set)  |

After adding/changing variables, trigger a new deploy
(**Deploys → Trigger deploy → Deploy site**) so the functions pick them up.

## Step 4 — Connect GitHub to Netlify (free hosting)

1. Go to https://app.netlify.com → **Add new site → Import an existing project**.
2. Choose **GitHub**, authorize Netlify, and select the `cyberwren-website` repo.
3. Build settings: **Build command: leave empty**. **Publish directory: `.`**
   (the included `netlify.toml` already sets publish + functions, so Netlify
   should detect them automatically.)
4. Click **Deploy**. Netlify installs `pg` + `qrcode` from `package.json`
   and deploys the two functions automatically.
5. Your site opens at `https://<your-site-name>.netlify.app`. Later, connect
   your own domain under **Domain management → Add a domain**
   (`cyberwren.com`) and follow Netlify's DNS instructions.
6. From now on, every push to GitHub redeploys the site automatically.

## Step 5 — Add one test entry and check verification

Issue a test certificate with the admin function (replace the site name and
ADMIN_KEY with yours). In PowerShell on Windows:

```powershell
$headers = @{ "x-admin-key" = "YOUR_ADMIN_KEY"; "Content-Type" = "application/json" }
$body = @{
  full_name   = "Test Student"
  cnic        = "12345-1234567-1"
  course_name = "RHCSA Linux Administrator"
  issue_date  = "2026-12-25"
} | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "https://YOUR-SITE.netlify.app/.netlify/functions/issue-certificate" -Headers $headers -Body $body
```

Or with curl (Mac/Linux/Git Bash):

```bash
curl -X POST https://YOUR-SITE.netlify.app/.netlify/functions/issue-certificate \
  -H "x-admin-key: YOUR_ADMIN_KEY" \
  -H "Content-Type: application/json" \
  -d '{"full_name":"Test Student","cnic":"12345-1234567-1","course_name":"RHCSA Linux Administrator","issue_date":"2026-12-25"}'
```

The response contains the new `certificate_number` (e.g. `CW-2026-0001`),
the `verify_url`, and the `qr_svg` QR code for the printed certificate.

Then check it:

1. Open your site → **Verify a Certificate**.
2. Enter the certificate number from the response → **Verify Certificate**.
   The full CyberWren certificate should appear with the test student's name,
   course, number, date, institute, issuer and QR code.
3. Try the CNIC `12345-1234567-1` — it should find the same certificate.
4. Try a wrong number like `CW-2026-9999` — it should say
   "No matching certificate found".
5. Scan the QR code on the rendered certificate with your phone — it should
   open the verification page for that certificate.

When the test works, delete the test rows in the SQL editor:

```sql
DELETE FROM certificates WHERE certificate_number = 'CW-2026-0001';
DELETE FROM students WHERE cnic = '12345-1234567-1';
```

## Issuing real certificates

Use the same `issue-certificate` call for every student (real name, real CNIC,
course name, issue date). Optional fields: `email`, `phone`, `institute_name`,
`issuer_name`, `issuer_title`. The function returns the certificate number,
verify URL and QR code SVG — put the number and QR code on the printed
certificate (design: `cyberwren-certificate-template.png`).

To revoke a certificate, run in the SQL editor:

```sql
UPDATE certificates SET status = 'revoked' WHERE certificate_number = 'CW-2026-0001';
```

## Troubleshooting

- **"Verification service not connected yet"** — `DATABASE_URL` is missing or
  the functions didn't deploy. Check Step 3, then redeploy and look at
  **Netlify → Functions → verify-certificate** logs.
- **401 on issue-certificate** — the `x-admin-key` header doesn't match the
  `ADMIN_KEY` environment variable.
- **500 on issue/verify** — the schema probably wasn't run (Step 2.4), or
  `DATABASE_URL` is wrong. Check the function logs in Netlify.
- **Certificate shows but QR opens the wrong domain** — set `SITE_URL` to
  your real domain and redeploy. (Old certificates keep the verify URL stored
  when they were issued; update `certificates.verify_url` in SQL if needed.)
