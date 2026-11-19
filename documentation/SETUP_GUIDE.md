# CampusShield — Windows Setup Guide

This guide explains how to download, configure, run, and test the CampusShield project on a Windows 10/11 computer.

**Repository:** https://github.com/joshishreekar/CampusShieldAI

## 1. What you need

Install these tools before starting:

| Software | Minimum / recommended version | Purpose |
|---|---:|---|
| Windows | Windows 10 or 11 | Operating system |
| Git | Latest stable | Clone the repository |
| Python | 3.11 or newer (3.13 is suitable) | FastAPI backend and AI components |
| Node.js | 20 or newer (includes npm) | React frontend |
| PostgreSQL | 15 or newer | Application database |
| VS Code | Recommended | Edit configuration and source files |

During installation, enable the option to add Python and Node.js to PATH where offered.

Open **Command Prompt (CMD)** and verify:

```cmd
git --version
python --version
node --version
npm --version
psql --version
```

If `psql` is not recognized, PostgreSQL may still be installed; add its `bin` directory to PATH or use the SQL Shell (psql) application installed with PostgreSQL.

## 2. Download CampusShield

Open CMD and run:

```cmd
cd /d "%USERPROFILE%"
git clone https://github.com/joshishreekar/CampusShieldAI.git
cd CampusShieldAI
```

Alternatively, open the GitHub repository, select **Code → Download ZIP**, extract it, and open CMD in the extracted `CampusShieldAI` folder.

## 3. Create the PostgreSQL database

Open **SQL Shell (psql)** or connect to PostgreSQL using an account with permission to create roles and databases.

Run the following SQL, replacing the example password with a strong password of your own:

```sql
CREATE USER campusshield_user WITH PASSWORD 'ChangeThisToYourOwnStrongPassword';
CREATE DATABASE campusshield OWNER campusshield_user;
```

If you already have a suitable PostgreSQL user, you can use that account instead. Do not publish your database password.

## 4. Configure the backend

In CMD, from the project root:

```cmd
cd /d "%USERPROFILE%\CampusShieldAI\backend"
copy .env.example .env
```

Open `backend\.env` in VS Code or Notepad. Set the database URL and secret key. For example:

```env
APP_NAME=CampusShield API
APP_ENV=development
SECRET_KEY=replace-this-with-a-long-random-secret
ACCESS_TOKEN_EXPIRE_MINUTES=60
DATABASE_URL=postgresql+psycopg://campusshield_user:YOUR_PASSWORD@localhost:5432/campusshield
FRONTEND_ORIGINS=http://localhost:5173
UPLOAD_DIR=uploads
TRUSTED_HOSTS=["localhost","127.0.0.1","testserver"]
```

Replace `YOUR_PASSWORD` with the password created in PostgreSQL. If the password contains URL-reserved characters (such as `@`, `:`, `/`, or `#`), URL-encode those characters in the connection URL.

Generate a private random secret key; do not leave the example value in place for a real deployment. Keep `.env` private and never commit it to Git.

## 5. Install backend dependencies

Still inside the `backend` folder, run:

```cmd
python -m venv .venv
.venv\Scripts\activate
python -m pip install --upgrade pip
pip install -r requirements.txt
```

Wait for the installation to finish. Keep this CMD window open and make sure the virtual environment is active.

### Apply database migrations

From the same `backend` folder, run:

```cmd
python -m alembic upgrade head
```

This creates or updates the CampusShield database tables.

### Add the initial administrator account

Run:

```cmd
python -m app.services.create_admin
```

Enter the administrator's full name, username, email, and a password when prompted. The password must be at least 8 characters. Keep these login details private.

### Seed the default departments

Run:

```cmd
python -m app.services.seed_departments
```

This adds the default departments and skips departments that already exist.

## 6. Start the backend

From the `backend` folder, with the virtual environment active:

```cmd
python -m uvicorn app.main:app --reload
```

Keep this window running.

Open these addresses in a browser:

- API: http://127.0.0.1:8000
- API documentation: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/health

The health endpoint should report a healthy application and a connected database. If it does not, check the backend terminal and verify PostgreSQL is running and the `DATABASE_URL` is correct.

## 7. Configure and install the frontend

Open a **second CMD window**. From the project root, run:

```cmd
cd /d "%USERPROFILE%\CampusShieldAI\frontend"
copy .env.example .env
npm install
```

The frontend `.env` should contain:

```env
VITE_API_URL=http://127.0.0.1:8000
```

If you changed the backend address or port, update this value to match.

## 8. Start the frontend

In the same frontend CMD window:

```cmd
npm run dev
```

Keep this window running. Open:

http://localhost:5173

You should see the CampusShield public landing page. Use the administrator account created in Step 5 to sign in and access the admin dashboard.

## 9. Quick start using the included Windows scripts

The repository includes helper scripts. From the extracted project folder:

1. Double-click `scripts\setup_backend.bat` to create the backend virtual environment and install Python dependencies.
2. Edit `backend\.env` and configure the PostgreSQL connection and secret key.
3. Run the database migration and initial account commands from Step 5 in a CMD window opened inside `backend`.
4. Double-click `scripts\setup_frontend.bat` to install frontend packages.
5. Double-click `scripts\run_backend.bat` to start the backend.
6. Double-click `scripts\run_frontend.bat` to start the frontend.

The backend and frontend run in separate terminal windows. Do not close them while using the application.

## 10. Test the application

- Confirm `http://127.0.0.1:8000/health` reports a healthy backend and connected database.
- Open `http://127.0.0.1:8000/docs` to inspect the API.
- Open `http://localhost:5173` and sign in with the administrator account.
- Register a student or lecturer account and test incident reporting.
- Use the admin dashboard to inspect users, departments, and incident management.
- Use the supplied sample video at `sample_videos\campus_cctv_test.mp4` for supported camera/video testing workflows.

AI camera detections are candidate alerts and should be reviewed by authorized staff. Do not treat an AI detection as proof that an emergency occurred.

## 11. Common problems

### `python` is not recognized

Reinstall Python and enable **Add Python to PATH**, then close and reopen CMD. Verify with `python --version`.

### `npm` is not recognized

Install Node.js 20 or newer, then close and reopen CMD. Verify with `node --version` and `npm --version`.

### PostgreSQL connection refused

Make sure the PostgreSQL service is running. Check the host, port (normally `5432`), database name, username, and password in `backend\.env`.

### Password authentication failed

The credentials in `DATABASE_URL` do not match the PostgreSQL user. Reset the PostgreSQL user's password or correct the URL.

### `alembic` or Python module not found

Activate the backend virtual environment and reinstall dependencies:

```cmd
cd /d "%USERPROFILE%\CampusShieldAI\backend"
.venv\Scripts\activate
pip install -r requirements.txt
```

Then retry:

```cmd
python -m alembic upgrade head
```

### Frontend cannot reach the backend

Check that the backend is running, that `/health` works, and that `frontend\.env` has the correct `VITE_API_URL`. Restart the Vite development server after changing `.env`.

### Port already in use

Stop the other process using port `8000` or `5173`, or configure a different port and update the frontend API URL and backend CORS settings consistently.

## 12. Important security notes

- Never share or commit `backend\.env` or any real database password or secret key.
- Use a unique, strong administrator password.
- This guide describes a local development setup, not a production deployment.
- Do not expose the development server directly to the public internet.
- For real campus CCTV/IP camera use, the computer must have network access to the camera and the correct stream configuration. Physical CCTV hardware and campus network integration must be tested separately.
- Store uploaded evidence and database backups securely and restrict access to authorized people.

## 13. Project folders

```text
CampusShieldAI/
├── ai_engine/       # AI detection code and model
├── backend/         # FastAPI API, database models, migrations and tests
├── database/        # Database notes
├── documentation/  # Project documentation and guides
├── frontend/        # React + Vite web application
├── sample_videos/   # Sample CCTV video for testing
├── scripts/         # Windows setup and run scripts
└── README.md
```

## 14. Need help?

Open an issue in the GitHub repository and include the exact error message (remove passwords, tokens, and other secrets before sharing):

https://github.com/joshishreekar/CampusShieldAI/issues
