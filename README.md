# EstateAura – Full-Stack Luxury Real Estate Marketplace

**EstateAura** is a full-stack real estate marketplace built with **React 18 + Vite + Bootstrap 5**, **Python Flask REST API**, and **MySQL (`estateaura_db`)** via **SQLAlchemy ORM**.

## Key Features

- **Luxury Brand Identity**: Obsidian Black (`#111111`), Champagne Gold (`#C8A45D`), Warm Cream (`#F8F5EF`), Crisp White (`#FFFFFF`), and Slate Grey (`#777777`) palette with `Cormorant Garamond` & `Plus Jakarta Sans` typography.
- **Role-Based Access Control (`USER`, `AGENT`, `ADMIN`)**:
  - **Public Registration**: Supports `USER` and `AGENT` only (public `ADMIN` registration is strictly blocked).
  - **Moderation Workflow**: All newly submitted listings start in `PENDING` status and appear publicly only after `ADMIN` approval.
  - **Ownership Enforcement**: Users and agents can edit/delete only their own properties; Admins can moderate, edit, and delete any property and manage users/agents.
- **Full-Stack Search, Filtering & Pagination**: Backend SQLAlchemy filtering by keyword, city, locality, Buy/Rent, property type, INR price range, bedrooms, bathrooms, area (sq.ft.), furnishing, sorting (`latest`, `price_asc`, `price_desc`), and pagination.
- **Interactive Media Gallery**: Multiple image uploads per property stored locally under `backend/uploads/properties/` (with a `StorageProvider` interface ready for Cloudinary integration) and an interactive full-screen Lightbox viewer.
- **Dashboards & Interactions**: Favourites, direct property enquiries (sent & received), contact concierge form (`contact_messages`), and role-specific User, Agent, and Admin dashboards.

## Technology Stack

- **Frontend**: React.js 18, Vite, Bootstrap 5, React Router DOM, Axios, Lucide Icons, Vitest + React Testing Library
- **Backend**: Python 3.15, Flask 3.1, Flask-SQLAlchemy, Flask-Migrate, Flask-JWT-Extended, Flask-CORS, Marshmallow, Werkzeug, Pytest
- **Database**: MySQL Server 8.0 (`estateaura_db`) + PyMySQL + SQLAlchemy ORM

## Project Structure

```text
EstateAura/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/images/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── styles/
│   │   ├── utils/
│   │   ├── __tests__/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── app/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── config.py
│   │   └── __init__.py
│   ├── migrations/
│   ├── uploads/properties/
│   ├── tests/
│   ├── run.py
│   ├── seed.py
│   └── requirements.txt
├── database/
│   └── schema.sql
├── documentation/
│   ├── API.md
│   └── INSTALLATION.md
├── .env.example
├── .gitignore
└── README.md
```

## Quick Start (Windows)

See [documentation/INSTALLATION.md](documentation/INSTALLATION.md) for full setup details.

### 1. Database & Environment
1. Copy `.env.example` to `.env` and set your MySQL password (`MYSQL_PASSWORD=...`).
2. Run `database/schema.sql` in MySQL Workbench or `mysql` CLI to create `estateaura_db`.

### 2. Backend
```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python seed.py
python run.py
```

### 3. Frontend (new terminal)
```powershell
cd frontend
npm install
npm run dev
```

*(If PowerShell blocks `npm.ps1`, run `npm.cmd install` and `npm.cmd run dev`.)*

### Seeded Accounts (`seed.py`)
| Role | Email | Password |
| :--- | :--- | :--- |
| **ADMIN** | `admin@estateaura.in` | `Admin@123` |
| **AGENT** | `arjun.agent@estateaura.in` | `Agent@123` |
| **AGENT** | `kavya.agent@estateaura.in` | `Agent@123` |
| **USER** | `priya.owner@estateaura.in` | `User@123` |
