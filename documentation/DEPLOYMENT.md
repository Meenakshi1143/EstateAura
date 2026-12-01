# Deploying EstateAura (Vercel + Flask + Cloud MySQL)

## Architecture Overview

Vercel excels at hosting the **React + Vite frontend** (`frontend/`) on its global edge CDN. Because **EstateAura** uses a **Python Flask REST API**, **MySQL (`estateaura_db`)**, and **local file uploads (`backend/uploads/`)**, the recommended production setup is:

1. **Database (Cloud MySQL 8.0)** -> **Aiven for MySQL**, **Railway MySQL**, or **Clever Cloud**
2. **Backend (Flask API)** -> **Render** or **Railway** (using `wsgi.py` + `gunicorn`)
3. **Frontend (React + Vite)** -> **Vercel** (`frontend/` with `frontend/vercel.json`)

> **Why not host everything on Vercel alone?**
> - Vercel does not provide a managed MySQL database.
> - Vercel Serverless Functions have a read-only/ephemeral filesystem, so uploaded property images saved to `backend/uploads/` would disappear between requests unless you switch `STORAGE_BACKEND` to Cloudinary/S3.

---

## Step 1: Host MySQL (`estateaura_db`) in the Cloud

1. Create a free MySQL 8.0 database on **Aiven** (https://aiven.io) or **Railway** (https://railway.app).
2. Copy the connection credentials (`host`, `port`, `user`, `password`, `database`).
3. Import `database/schema.sql` into your cloud MySQL database (using MySQL Workbench or `mysql` CLI).

---

## Step 2: Deploy the Flask Backend (Render or Railway)

### On Render (Web Service)
1. Push your `EstateAura` project to a GitHub repository.
2. Create a new **Web Service** on Render and connect the repo.
3. Configure:
   - **Root Directory**: `backend`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn wsgi:app --bind 0.0.0.0:$PORT`
4. Add **Environment Variables** in Render:
   - `FLASK_ENV=production`
   - `FLASK_DEBUG=0`
   - `SECRET_KEY=<strong-random-32+-char-string>`
   - `JWT_SECRET_KEY=<strong-random-32+-char-string>`
   - `MYSQL_HOST=<cloud-mysql-host>`
   - `MYSQL_PORT=<cloud-mysql-port>`
   - `MYSQL_USER=<cloud-mysql-user>`
   - `MYSQL_PASSWORD=<cloud-mysql-password>`
   - `MYSQL_DATABASE=estateaura_db`
   - `CORS_ORIGINS=https://<your-vercel-domain>.vercel.app`
5. Once deployed, run `python seed.py` once from the Render Shell to seed the sample properties and Admin/Agent/User accounts.
6. Note your backend URL, e.g. `https://estateaura-api.onrender.com`.

*(Note: For persistent user-uploaded images in cloud hosting, attach a persistent disk on Render/Railway or wire up `CloudinaryStorageProvider` in `backend/app/services/storage_service.py`.)*

---

## Step 3: Deploy the React Frontend on Vercel

### Option A: Deploy via Vercel CLI (No GitHub Required)
From `c:\Users\User\Desktop\EstateAura\frontend`:

```powershell
cd frontend
npx.cmd vercel
```

Follow the prompts:
- Set up and deploy? **Yes**
- Which scope? Select your Vercel account
- Link to existing project? **No**
- Project name: `estateaura`
- In which directory is your code located? `./`

Then set your production environment variables in Vercel (or via CLI):
```powershell
npx.cmd vercel env add VITE_API_BASE_URL production
# Enter: https://estateaura-api.onrender.com/api

npx.cmd vercel env add VITE_BACKEND_URL production
# Enter: https://estateaura-api.onrender.com

npx.cmd vercel --prod
```

### Option B: Deploy via GitHub + Vercel Dashboard
1. Go to https://vercel.com/new and import your GitHub repository.
2. Configure:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add **Environment Variables**:
   - `VITE_API_BASE_URL` = `https://estateaura-api.onrender.com/api`
   - `VITE_BACKEND_URL` = `https://estateaura-api.onrender.com`
4. Click **Deploy**.
5. Copy your live Vercel URL (e.g. `https://estateaura.vercel.app`) and make sure it is included in your backend's `CORS_ORIGINS` environment variable!
