# EstateAura Installation & Setup Guide (Windows)

## Prerequisites Verified
- **Python**: 3.15.2 (all `backend/requirements.txt` packages have compatible wheels)
- **Node.js**: v26.14.0+ & **npm** 11+
- **MySQL**: MySQL Server 8.0+ & MySQL Workbench 8.0+

---

## Step 1: Configure Environment Variables

Copy `.env.example` to `.env` in the project root (`EstateAura/.env`):

```powershell
Copy-Item .env.example .env
```

Edit `.env` and update your MySQL credentials:
```env
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=YOUR_MYSQL_ROOT_PASSWORD
MYSQL_DATABASE=estateaura_db
```

---

## Step 2: Create the MySQL Database (`estateaura_db`)

### Option A: Using MySQL Workbench
1. Open **MySQL Workbench** and connect to your local MySQL 8.0 instance.
2. Go to **File -> Open SQL Script...** and select `database/schema.sql`.
3. Execute the entire script (Lightning Bolt icon) to create `estateaura_db` and all 8 tables (`users`, `properties`, `property_images`, `favourites`, `enquiries`, `amenities`, `property_amenities`, `contact_messages`).

### Option B: Using MySQL CLI
```powershell
& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p < database\schema.sql
```

---

## Step 3: Set Up and Run the Flask Backend

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python seed.py
python run.py
```

The Flask API will run at: `http://127.0.0.1:5000`

### Optional: Running Flask-Migrate Commands
```powershell
$env:FLASK_APP = "run.py"
flask db migrate -m "Initial schema"
flask db upgrade
```

---

## Step 4: Set Up and Run the React Frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

> **Windows PowerShell Note:** If Windows blocks `npm.ps1` due to execution policy (`PSSecurityException`), use `npm.cmd`:
> ```powershell
> npm.cmd install
> npm.cmd run dev
> ```

The React application will run at: `http://localhost:5173`

---

## Step 5: Running Tests

### Backend Tests (Pytest)
```powershell
cd backend
.\venv\Scripts\python.exe -m pytest -v
```

### Frontend Tests (Vitest + React Testing Library)
```powershell
cd frontend
npm.cmd test
```
