# FUSE Messenger

<p align="center">
  <img src="backend/site_assets/assets/fuse-logo.webp.b64" alt="FUSE logo" width="112" />
</p>

<p align="center">
  <strong>A gaming-first community and messaging platform.</strong><br>
  <strong>یک فضای ارتباطی برای گیمرها، تیم‌ها و کامیونیتی‌ها</strong>
</p>

<p align="center">
  <a href="https://github.com/Mahdiyar206040/fuse">GitHub</a> ·
  <a href="https://fuse-messenger.onrender.com">Live application</a>
</p>

FUSE is a gaming-focused messenger designed to bring direct conversations, group chats, and community servers together in one organized space. Users can create a server for their community, arrange conversations into channels, and personalize their public profile.

فیوز با تمرکز بر ارتباطات گیمرها ساخته می‌شود؛ فضایی برای گفتگوهای خصوصی و گروهی، ساخت سرورهای کامیونیتی، ایجاد کانال‌های موضوعی و شخصی‌سازی پروفایل. هدف FUSE این است که ارتباط اعضای یک تیم، قبل و بعد از بازی، در یک محیط منظم ادامه پیدا کند.

> **Project status / وضعیت پروژه**
>
> FUSE is under active development and is not yet presented as a production-ready, fully verified service. The repository contains a Django-backed messaging application and a bilingual public landing page. Some UI interactions are currently being fixed and require browser-level verification. In particular, see [PR #27](https://github.com/Mahdiyar206040/fuse/pull/27) for the pending fix to collection-selector usage in the messenger interface. Features described below are implemented in the codebase unless explicitly marked as configuration-dependent; their availability on the live deployment can differ until fixes are merged and deployed.
>
> پروژه همچنان در حال توسعه است و نباید آن را نسخه‌ای کاملاً پایدار و تأییدشده برای استفاده عملیاتی دانست. برخی تعاملات رابط کاربری در دست اصلاح و نیازمند آزمایش واقعی در مرورگر هستند.

---

## Table of contents

- [Features](#features)
- [Authentication and accounts](#authentication-and-accounts)
- [Messaging](#messaging)
- [Community servers](#community-servers)
- [Profiles and personalization](#profiles-and-personalization)
- [Privacy and presence](#privacy-and-presence)
- [Interface and experience](#interface-and-experience)
- [What FUSE does not provide yet](#what-fuse-does-not-provide-yet)
- [Technology stack](#technology-stack)
- [Repository structure](#repository-structure)
- [Run locally](#run-locally)
- [Environment variables](#environment-variables)
- [Google OAuth setup](#google-oauth-setup)
- [Email delivery setup](#email-delivery-setup)
- [Deployment](#deployment)
- [Security notes](#security-notes)
- [Bots and developer API](#bots-and-developer-api)
- [API overview](#api-overview)
- [Contributing](#contributing)
- [License](#license)

## Features

### Authentication and accounts

FUSE includes a Django session-based account system with two authentication paths:

- **Email and password registration:** the user enters an email address. New addresses receive a six-digit verification code by email before account creation.
- **Existing-account sign-in:** existing users can sign in using either their email address or username and password.
- **Google sign-in:** OAuth 2.0 Authorization Code flow with PKCE, state and nonce validation, and Google ID-token verification.
- **Google profile completion:** first-time Google users are asked to choose a unique username and set a local password before entering the messenger.
- **Optional Google email activation:** Google sign-in does not require a separate FUSE activation email to create the account. Users can request an activation link later from account settings.
- **Password reset:** users can request a password-reset email and follow Django's password-reset flow.
- **Session management:** authenticated requests use Django sessions and CSRF protection; users can sign out.

Email-based registration, password reset, and optional Google email activation require working SMTP configuration. Google sign-in requires valid Google OAuth credentials and an exact redirect URI.

### Messaging

- **Direct conversations:** start a one-to-one conversation by username.
- **Group conversations:** create a named group and add multiple existing FUSE users by username.
- **Conversation list:** see conversations, participant identity, the latest message preview, and its timestamp.
- **Message sending:** send text messages up to 4,000 characters.
- **Message editing and deletion:** authors can edit or delete their own messages.
- **Message history:** conversation history is stored in the database; the API returns recent messages and supports a cursor for older direct-conversation messages.
- **Read tracking:** opening a direct conversation updates the member's last-read timestamp.
- **Profile shortcuts:** select a sender's avatar or display name to open their public profile.
- **Keyboard support:** Enter sends a message; Shift+Enter inserts a new line.
- **Conversation filtering:** filter the conversation list by its available categories and search conversation names or preview text.

The current implementation supports text messaging. It does not currently implement voice or video calls.

### Community servers

Servers provide a separate space for a gaming team, friend group, or community.

- **Create a server:** set a server name and description, and optionally upload a server image.
- **Default channel:** a newly created server receives a `general` channel by default (with the topic set to `General`).
- **Invite-code joining:** members can join an existing server using its invite code.
- **Server switcher:** move between servers from the server rail.
- **Server overview:** view the server name, description, member count, online count, and available channels.
- **Channels:** create topic-focused text channels inside a server.
- **Channel topics:** add a short topic or description to a channel.
- **Channel messaging:** send, edit, and delete your own text messages in channels.
- **Online member list:** view members whose recent presence heartbeat indicates that they are online and whose online visibility is enabled.
- **Owner controls:** server owners can update the server name and description.
- **Channel permissions:** channel creation is restricted by the backend to server members with the `owner` or `admin` role.

Server membership and channel access are checked by the backend. A server's invite code is generated when the server is created.

### Profiles and personalization

Each account has a profile that can be customized:

- Username and display name
- Short biography
- Status text
- Profile avatar
- Profile banner
- Public profile preview before saving
- Public profile view opened from messages
- Image cropping controls for avatar, banner, and server images
- Multiple built-in appearance themes

Supported uploaded image formats are PNG, JPEG, and WebP. Images are validated and stored as image data by the application.

### Privacy and presence

Users can control two account-level privacy options:

- **Direct messages:** allow or disallow other users from starting a direct conversation.
- **Online visibility:** allow or hide the user's online presence.

Server presence is based on periodic authenticated heartbeat requests. A member is considered online when their last heartbeat is recent (within the backend's 90-second presence window) and their online visibility setting is enabled. This is an application-level presence indicator, not a real-time connection guarantee.

### Interface and experience

- Dark, gaming-inspired visual identity using the official FUSE logo.
- Responsive landing page and messenger layout.
- Persian-first messenger interface with right-to-left layout.
- Public landing page translations for Persian and English, with a language switcher.
- Distinct areas for home, private/group conversations, server channels, and account settings.
- Theme choices including FUSE, Nebula, Abyss, Aurora, Ember, Sakura, Cyber, Lagoon, Royal, Solar, Mono, Candy, and Forest.
- Modal-based workflows for creating conversations, servers, and channels.
- Toast messages for operation feedback.
- Responsive navigation and layouts for smaller screens.

---

## What FUSE does not provide yet

The following should **not** be assumed to exist in the current implementation:

- Voice or video calls
- Screen sharing or streaming
- File and document attachments in messages
- Image, video, or audio messages
- Emoji reactions
- Message replies or threads
- Message pinning
- Message search across full message history
- Push notifications
- End-to-end encryption
- WebSocket-based real-time messaging
- Direct-message bots, webhook delivery, and third-party integrations
- Mobile native applications

These may be considered for future development, but they are not described as current capabilities.

## Technology stack

| Layer | Technologies |
|---|---|
| Public landing page | HTML, CSS, vanilla JavaScript |
| Messenger frontend | Django templates, vanilla JavaScript, CSS |
| Backend | Python, Django 5.2 |
| Authentication | Django sessions, Google OAuth 2.0, PKCE |
| Database | Django ORM; SQLite by default, configurable database path |
| Static assets | WhiteNoise |
| Production server | Gunicorn |
| Email | Django email backend / SMTP |
| Hosting | Render deployment configuration |

## Repository structure

```text
.
├── index.html                     # Public landing page
├── styles.css                    # Landing page styles
├── script.js                     # Landing page interactions and translations
├── backend/
│   ├── manage.py                 # Django management entry point
│   ├── requirements.txt          # Python dependencies
│   ├── .env.example              # Environment variable template
│   ├── README.md                 # Backend setup and OAuth notes
│   ├── fuse_backend/
│   │   ├── settings.py           # Django configuration
│   │   ├── urls.py               # Application routes
│   │   └── wsgi.py               # WSGI entry point
│   ├── accounts/
│   │   ├── models.py             # Accounts, conversations, servers, channels
│   │   ├── views.py              # Authentication and messaging APIs
│   │   └── migrations/           # Database migrations
│   ├── templates/
│   │   └── messenger.html        # Authenticated messenger interface
│   └── site_assets/
│       ├── messenger.js          # Messenger interactions and API client
│       ├── messenger.css         # Messenger styles
│       └── assets/               # Brand and interface assets
└── README.md
```

## Run locally

### Requirements

- Python 3.10 or newer (use a version supported by the selected Django release)
- pip
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Mahdiyar206040/fuse.git
cd fuse
```

### 2. Create and activate a virtual environment

**Windows (PowerShell):**

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
```

**Linux / macOS:**

```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Install backend dependencies

```bash
pip install -r backend/requirements.txt
```

### 4. Configure environment variables

Copy the example file and set the values in your shell or hosting environment. Django does not automatically load a `.env` file in this project.

**Windows PowerShell:**

```powershell
Copy-Item backend/.env.example backend/.env
```

**Linux / macOS:**

```bash
cp backend/.env.example backend/.env
```

Set at least a secure `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS`, and an appropriate `DATABASE_PATH`. Add Google OAuth and SMTP values when those services are required.

### 5. Apply database migrations

```bash
python backend/manage.py migrate
```

### 6. Start the development server

```bash
python backend/manage.py runserver
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000).

The root route serves the public landing/authentication page. Authenticated users enter the messenger at `/app/`.

## Environment variables

The complete template is in [backend/.env.example](backend/.env.example).

| Variable | Purpose |
|---|---|
| `DJANGO_SECRET_KEY` | Secret key used by Django. Use a long, random value. |
| `DJANGO_DEBUG` | Enables or disables Django debug mode. Keep `false` in production. |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated allowed hostnames. |
| `DATABASE_PATH` | SQLite database file path used by the current configuration. |
| `GOOGLE_CLIENT_ID` | Google OAuth web client ID. |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret. Keep it private. |
| `GOOGLE_REDIRECT_URI` | Exact Google OAuth callback URL. |
| `FRONTEND_URL` | Public frontend origin used by deployment configuration. |
| `CORS_ALLOWED_ORIGINS` | Comma-separated trusted frontend origins. |
| `EMAIL_BACKEND` | Django email backend. |
| `EMAIL_HOST` | SMTP server hostname. |
| `EMAIL_PORT` | SMTP server port. |
| `EMAIL_HOST_USER` | SMTP username. |
| `EMAIL_HOST_PASSWORD` | SMTP password or provider app password. |
| `EMAIL_USE_TLS` | Whether SMTP TLS is enabled. |
| `EMAIL_USE_SSL` | Whether SMTP SSL is enabled. |
| `DEFAULT_FROM_EMAIL` | Sender address for application emails. |

Never commit real secrets, OAuth credentials, SMTP passwords, or production database files.

## Google OAuth setup

1. Create a Google OAuth 2.0 Client ID with application type **Web application**.
2. Add the backend callback URL to the client's **Authorized redirect URIs**:
   
   ```text
   https://YOUR_BACKEND_DOMAIN/auth/google/callback/
   ```

3. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI` in the backend environment.
4. Ensure the configured redirect URI exactly matches the URI registered in Google Cloud Console, including scheme, hostname, path, and trailing slash.
5. Use HTTPS for deployed environments.

The backend uses Authorization Code flow with PKCE and validates the OAuth state, nonce, issuer, and ID token. A mismatch between the registered and configured redirect URI causes Google sign-in to fail.

## Email delivery setup

SMTP is required for:

- Sending the six-digit email verification code during email registration.
- Sending password-reset links.
- Sending optional Google-account email activation links.

Configure the SMTP variables listed above. If email delivery is unavailable, the relevant endpoint returns an error instead of silently treating the email as sent.

For local development, use a test SMTP service or a controlled mail server. Do not expose SMTP credentials in frontend code.

## Deployment

The application is configured for deployment as a Django service. The backend deployment instructions are also documented in [backend/README.md](backend/README.md).

Typical Render commands from the repository root:

**Build command**

```bash
pip install -r backend/requirements.txt && python backend/manage.py migrate
```

**Start command**

```bash
cd backend && gunicorn fuse_backend.wsgi:application
```

Configure the environment variables in the Render service dashboard. Attach persistent storage for the SQLite database at the configured `DATABASE_PATH`, or migrate to PostgreSQL for a multi-instance or higher-scale deployment. Do not rely on an ephemeral filesystem for persistent user data.

Current public deployment URL: [https://fuse-messenger.onrender.com](https://fuse-messenger.onrender.com).

## Security notes

- Keep `DJANGO_SECRET_KEY`, Google OAuth secrets, and SMTP credentials out of source control.
- Keep Django debug mode disabled in production.
- Use HTTPS in production.
- The backend uses authenticated Django sessions, CSRF checks for state-changing requests, and HTTP-only session cookies.
- Conversation and channel endpoints verify membership before returning messages or accepting message actions.
- Only the author can edit or delete their own messages.
- Server settings are restricted to the server owner; channel creation is restricted to owner/admin roles.
- Profile and server image payloads are validated for supported image formats and size limits.
- Passwords are handled by Django's password hashing and validation facilities.
- Email verification challenges have expiration and attempt limits.
- Google OAuth validates state, nonce, issuer, and the returned ID token.

Security features in code do not replace a full security audit, production monitoring, backups, rate-limit review, or deployment hardening.

## Bots and developer API

The initial Fusebot release adds a token-authenticated Bot API and an official Python SDK for text channels in community servers. Create a bot through the authenticated `POST /api/bots/create/` endpoint, install it into a server you own with `POST /api/bots/{bot_id}/install/`, then use `GET /api/bot/getUpdates/` and `POST /api/bot/sendMessage/` with a Bearer token. Tokens are displayed only when created or regenerated. See [the Fusebot SDK guide](fusebot/README.md) for installation and examples. Direct-message bots, webhooks, attachments, and interactive buttons are not included in this initial release.

## Fusebot developer SDK

FUSE includes a token-authenticated Bot API and an official Python SDK in `fusebot/`. The SDK offers synchronous and asyncio clients, command and message handlers, polling, server/channel discovery, message history, text and file attachments, replies, message editing/deletion, reactions, polls, raffles, location cards, and music cards.

Install locally with `pip install ./fusebot`. Create a bot using the authenticated `POST /api/bots/create/` endpoint, install it into a server you own, then run it with its Bearer token. See [Fusebot documentation](fusebot/README.md) for setup and examples.

The current Bot API scope is text channels in installed servers. Direct-message bots, webhook delivery, interactive buttons, stage controls, and moderation/administration operations are not yet exposed.

## API overview

All application API routes are served by Django. Authenticated routes require a valid session unless noted.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health/` | Service health check |
| GET | `/auth/google/` | Start Google OAuth |
| GET | `/auth/google/callback/` | Complete Google OAuth |
| POST | `/api/auth/email-step/` | Identify existing email or start registration verification |
| POST | `/api/auth/verify-email/` | Verify registration code |
| POST | `/api/auth/register/` | Create verified email account |
| POST | `/api/auth/login/` | Sign in with email/username and password |
| POST | `/api/auth/password-reset/` | Request password reset |
| POST | `/api/auth/google/profile/` | Complete first-time Google profile |
| POST | `/api/auth/google/activation-email/` | Request Google-account activation email |
| GET | `/api/auth/me/` | Get current session user |
| POST | `/api/auth/logout/` | Sign out |
| GET | `/api/bots/` | List bots owned by the current user |
| POST | `/api/bots/create/` | Create a bot and issue its one-time token |
| POST | `/api/bots/{id}/token/` | Regenerate a bot token |
| POST | `/api/bots/{id}/install/` | Install a bot into a server owned by the current user |
| GET | `/api/bot/getMe/` | Get bot identity using a Bearer token |
| GET | `/api/bot/getUpdates/` | Poll new messages from installed servers |
| POST | `/api/bot/sendMessage/` | Send a text message to an installed text channel |
| GET | `/api/conversations/` | List the user's conversations |
| POST | `/api/conversations/create/` | Create a direct or group conversation |
| GET | `/api/conversations/{id}/messages/` | Retrieve direct/group messages |
| POST | `/api/conversations/{id}/send/` | Send a direct/group message |
| PATCH / DELETE | `/api/conversations/{id}/messages/{message_id}/` | Edit or delete an authored message |
| GET | `/api/servers/` | List joined servers and their visible presence |
| POST | `/api/servers/create/` | Create a server and its default channel |
| POST | `/api/servers/join/` | Join a server using an invite code |
| PATCH | `/api/servers/{id}/` | Update server details as owner |
| POST | `/api/servers/{id}/channels/create/` | Create a channel with permission checks |
| GET | `/api/channels/{id}/messages/` | Retrieve channel messages |
| POST | `/api/channels/{id}/send/` | Send a channel message |
| PATCH / DELETE | `/api/channels/{id}/messages/{message_id}/` | Edit or delete an authored channel message |
| GET / PATCH | `/api/profile/` | Read or update the current profile and privacy settings |
| GET | `/api/users/{id}/profile/` | Read a public user profile |
| POST | `/api/presence/` | Update server presence heartbeat |

## Contributing

Contributions, bug reports, and suggestions are welcome.

1. Open an issue describing the problem or proposed improvement.
2. Create a focused branch for your change.
3. Keep changes scoped and avoid committing secrets or generated database files.
4. Run the available checks before opening a pull request.
5. Include reproduction steps and screenshots for UI changes when possible.

Because FUSE is under active development, please verify both the relevant backend behavior and the browser UI before describing a feature as complete.

## License

No license has been specified in this repository yet. Unless a license is added, standard copyright applies and reuse or redistribution is not automatically granted.
