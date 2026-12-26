# FUSE backend

Django backend scaffold with Google OAuth 2.0 Authorization Code flow + PKCE.

## Endpoints

- `GET /health/` — health check
- `GET /auth/google/` — starts Google sign-in and redirects to Google
- `GET /auth/google/callback/` — validates state, exchanges the code, verifies the ID token and signs the user in
- `POST /api/auth/email-step/` — detects an existing account or sends a verification code for a new email\n- `POST /api/auth/verify-email/` — verifies the registration code\n- `POST /api/auth/register/` — creates an account after email verification\n- `POST /api/auth/login/` — signs in with email and password\n- `POST /api/auth/password-reset/` — requests a password reset email\n- `POST /api/auth/google/profile/` — completes a new Google profile with a unique username and local password\n- `POST /api/auth/google/activation-email/` — sends a Google-account activation link only when requested\n- `GET /api/auth/me/` — returns the current session user
- `POST /api/auth/logout/` — ends the current session

## Local setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\\Scripts\\activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py runserver
```

Set the variables in `.env` in your process environment (Django does not load dotenv files automatically). Configure SMTP using `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `EMAIL_USE_TLS`, and `DEFAULT_FROM_EMAIL`; without valid SMTP credentials, email registration and activation requests return an email-delivery error. For local development, use a real HTTPS tunnel or configure your local OAuth client with the exact local callback URL.

## Google Cloud Console

Create an OAuth Client ID of type **Web application** and register this exact Authorized redirect URI:

```
https://YOUR_BACKEND_DOMAIN/auth/google/callback/
```

Set `GOOGLE_REDIRECT_URI` to the identical value. Register the frontend origin under Authorized JavaScript origins only if the frontend uses Google Identity Services directly; this backend redirect flow does not require that field.

Keep `GOOGLE_CLIENT_SECRET` and `DJANGO_SECRET_KEY` private. Never put them in frontend JavaScript or commit real values.

## Deployment

Build command: `pip install -r backend/requirements.txt && python backend/manage.py migrate`

Start command (from repository root): `cd backend && gunicorn fuse_backend.wsgi:application`

For production, attach persistent storage for SQLite at `DATABASE_PATH` or switch to PostgreSQL before multiple instances/production scale. Configure all environment variables from `.env.example`, including SMTP credentials. Use HTTPS. The frontend must call the backend with credentials included to read the session.
