# FlyFishTech — Complete Deployment Guide

This walks you through deploying on **Railway** using:
- **Neon** — your PostgreSQL database (stores users, trades, balances, etc.)
- **Supabase** — stores images that users upload in support chat
- **Railway** — hosts and runs the website

Estimated time: **30–40 minutes** (most of it is just waiting for things to load).

---

## Before You Start

You'll need accounts on three websites. All of them have **free tiers** that are enough for your app.

1. **GitHub** — you probably already have this. Your code needs to be in a GitHub repository.
2. **Neon** — the database. Sign up at [neon.tech](https://neon.tech)
3. **Cloudflare** — for file storage. Sign up at [cloudflare.com](https://www.cloudflare.com)
4. **Railway** — the hosting. Sign up at [railway.app](https://railway.app) (use "Continue with GitHub")

---

## Step 1 — Push Your Code to GitHub

If your project isn't on GitHub yet:

1. Go to [github.com/new](https://github.com/new)
2. Give it a name like `flyfishtech`, set it to **Private**, click **Create repository**
3. Open your terminal, go into your project folder, and run:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/flyfishtech.git
git push -u origin main
```

Replace `YOUR-USERNAME` with your GitHub username.

---

## Step 2 — Set Up Neon (Database)

1. Go to [neon.tech](https://neon.tech) and log in.
2. Click **"Create a project"**.
3. Give it any name (e.g. `flyfishtech`).
4. For **Region**, pick **AWS ap-south-1 (Mumbai)** — closest to India.
5. Click **Create project**.
6. You'll see a screen with connection details. Click the dropdown that says **"Node.js"** and change it to **"Connection string"**.
7. Copy the connection string — it looks like this:
   ```
   postgresql://username:password@ep-something.ap-south-1.aws.neon.tech/neondb?sslmode=require
   ```
8. Save it somewhere (Notepad, Notes app) — you'll paste it into Railway later. This is your **DATABASE_URL**.

---

## Step 3 — Set Up Supabase Storage (File Uploads)

Supabase is where user-uploaded images (support chat attachments) get stored.
It's **completely free** with no credit card required.

1. Go to [supabase.com](https://supabase.com) and click **"Start your project"**.
2. Sign up with GitHub (easiest) or with your email.
3. Click **"New project"**.
   - Give it a name like `flyfishtech`.
   - Set a **Database Password** (write it down, you might need it later).
   - Choose **Region**: pick `Southeast Asia (Singapore)` — closest to India.
   - Click **"Create new project"**.
   - Wait about 1–2 minutes for it to finish setting up.

4. **Create the storage bucket**:
   - In the left sidebar, click **"Storage"**.
   - Click **"New bucket"**.
   - Name it exactly: `attachments`
   - Make sure **"Public bucket"** is **OFF** (keep it private — images are served through your own app).
   - Click **"Create bucket"**.

5. **Get your API keys**:
   - In the left sidebar, click **"Project Settings"** (the gear icon at the bottom).
   - Click **"API"** in the settings menu.
   - You'll see two things you need to copy:
     - **Project URL** — looks like `https://abcdefghijklmn.supabase.co` → this is your **SUPABASE_URL**
     - Under "Project API Keys", find the **service_role** key (NOT the anon key) → this is your **SUPABASE_SERVICE_ROLE_KEY**

> ⚠️ Use the **service_role** key, not the **anon** key. The service_role key lets your server upload files. Keep it secret — never put it in front-end code.

Save both values — you'll paste them into Railway in the next step.

---

## Step 4 — Generate Secret Keys

These are random strings used to secure your app. Open your terminal and run each command separately:

```bash
# Run this for your JWT secret (copy the output):
openssl rand -base64 64w
```

```bash
# Run this for your encryption key (copy the output):
openssl rand -hex 32
```

Save both outputs. The first is your **JWT_SECRET**, the second is your **ENCRYPTION_KEY**.

> If you don't have `openssl`, just make up a random 64-character string for JWT_SECRET and a 64-character hex string for ENCRYPTION_KEY. Or use [1password.com/password-generator](https://1password.com/password-generator/).

---

## Step 5 — Deploy on Railway

1. Go to [railway.app](https://railway.app) and log in with GitHub.
2. Click **"New Project"** → **"Deploy from GitHub repo"**.
3. Find and select your `flyfishtech` repository.
4. Railway will start deploying automatically. It'll fail the first time because the environment variables aren't set yet — that's fine.
5. Click on your service (it'll be in the project view), then click the **"Variables"** tab.
6. Add each of these variables one by one by clicking **"+ New Variable"**:

| Variable Name | Value |
|---|---|
| `DATABASE_URL` | Your Neon connection string from Step 2 |
| `JWT_SECRET` | Output of first `openssl` command from Step 4 |
| `ENCRYPTION_KEY` | Output of second `openssl` command from Step 4 |
| `ADMIN_EMAIL` | The email you want to use to log in as admin |
| `ADMIN_PASSWORD` | A strong password for your admin account |
| `ADMIN_WITHDRAW_PASSWORD` | A different password for approving withdrawals |
| `SUPABASE_URL` | Your Supabase project URL from Step 3 |
| `SUPABASE_SERVICE_ROLE_KEY` | The service_role key from Step 3 |
| `SUPABASE_STORAGE_BUCKET` | `attachments` |
| `ALLOWED_ORIGINS` | Your Railway URL (you'll get this after first deploy — come back and add it) |

7. After adding the variables, Railway will automatically redeploy.
8. Once the deploy finishes (green checkmark), click **"View"** to open your site.

---

## Step 6 — Get Your URL and Finish Setup

1. After your site is live, copy your Railway URL (looks like `https://flyfishtech-production.up.railway.app`).
2. Go back to Railway → Variables → find `ALLOWED_ORIGINS` and set it to your Railway URL (no trailing slash).
3. Railway will redeploy one more time. This is the last one.
4. Open your site and **log in with the ADMIN_EMAIL and ADMIN_PASSWORD** you set.
5. Go to the **Admin dashboard** → **Invitation Codes** tab → create some invitation codes before sharing the site with users.

---

## Step 7 — Custom Domain (Optional)

If you have your own domain (e.g. flyfishtech.com):

1. In Railway, go to your service → **Settings** → **Networking** → **Custom Domain**.
2. Enter your domain. Railway will show you a CNAME record.
3. Add that CNAME record in your domain registrar (GoDaddy, Namecheap, etc.).
4. Update your `ALLOWED_ORIGINS` environment variable to include your domain:
   ```
   ALLOWED_ORIGINS=https://flyfishtech.com,https://www.flyfishtech.com
   ```

---

## Updating the Site

Every time you push code to GitHub, Railway automatically redeploys. That's it.

```bash
git add .
git commit -m "Your change description"
git push
```

---

## If Something Goes Wrong

- **Site won't load / crashes**: Go to Railway → your service → **Deployments** tab → click the failed deploy → look at the logs. The error message will be at the bottom.
- **Database error on first load**: Make sure `DATABASE_URL` is set correctly and the Neon project is active.
- **Login doesn't work**: Make sure `JWT_SECRET` is set and is at least 32 characters.
- **Images not uploading**: Check that all 3 Supabase variables are set correctly (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`). Make sure you used the **service_role** key, not the anon key.

---

## Local Development (on your computer)

1. Create a file called `.env.local` in the project folder with this content:

```env
DATABASE_URL=postgresql://username:password@ep-something.ap-south-1.aws.neon.tech/neondb?sslmode=require
JWT_SECRET=any-random-string-at-least-32-characters-long
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=admin123
```

You can use your Neon database for local dev too — Neon's free tier gives you one database you can use from anywhere.

2. Run the dev server:
```bash
npm install
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000)

For local dev, file uploads are saved to `./data/uploads/` on your computer (R2 is not required locally).

---

## Environment Variable Reference

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | ✅ Yes | Neon PostgreSQL connection string |
| `JWT_SECRET` | ✅ Yes | Session signing key (at least 32 chars) |
| `ENCRYPTION_KEY` | ✅ Yes | 64-character hex key (from openssl rand -hex 32) |
| `ADMIN_EMAIL` | ✅ Yes (prod) | Admin login email |
| `ADMIN_PASSWORD` | ✅ Yes (prod) | Admin login password |
| `ADMIN_WITHDRAW_PASSWORD` | No | Separate withdrawal password (defaults to ADMIN_PASSWORD) |
| `ALLOWED_ORIGINS` | ✅ Yes (prod) | Your site URL for CSRF protection |
| `SUPABASE_URL` | ✅ Yes (prod) | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ Yes (prod) | service_role key (not the anon key) |
| `SUPABASE_STORAGE_BUCKET` | ✅ Yes (prod) | `attachments` |
