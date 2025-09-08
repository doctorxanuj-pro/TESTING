# Telegram Bot (Python)

Pro-level Telegram bot with:
- Multi FSub (force subscribe) support (multiple channels)
- Request-to-join invite links (where possible)
- Verification + Token generator (Supabase storage, short expiry)
- Welcome message in groups
- /broadcast — broadcast to all users who started the bot
- /grp_broadcast — broadcast to all groups where the bot is present
- /auth — add/remove/list FSUB channels

## 1) Configure

Edit `telegram_bot/config.py` and fill at minimum:
- BOT_TOKEN
- OWNER_ID
- SUPABASE_URL
- SUPABASE_SERVICE_ROLE_KEY
- WEBSITE_URL (e.g. https://yourwebsite.com)
- Optionally FSUB_CHANNELS (e.g. channels to enforce)

Example:

```python path=null start=null
BOT_TOKEN = "123456:ABC..."
OWNER_ID = 123456789
SUDO_USERS = [123456789]  # optional additional admins
FSUB_CHANNELS = ["@yourchannel1", -1001234567890]
```

Notes:
- You may also use environment variables (BOT_TOKEN, OWNER_ID, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, WEBSITE_URL, FSUB_CHANNELS, SHORTEN_URLS, SHORTENER_PROVIDER, URL_SHORTENER_API_KEY, ...). Env vars override the config file values.
- Default DB is a local SQLite file at `telegram_bot/data/bot.sqlite3`. You can set `DATABASE_URL` (e.g. PostgreSQL) if deploying to a cloud DB.
- Supabase table required: `login_tokens` (see existing `telegram_bot/database_setup.sql`).

## 2) Run (one command)

Windows PowerShell:

```powershell path=null start=null
./telegram_bot/run.ps1
```

Linux/Mac:

```bash path=null start=null
bash telegram_bot/run.sh
```

Both scripts will create a virtualenv, install dependencies, and start the bot.

You can also run manually:

```bash path=null start=null
python -m venv .venv
. .venv/bin/activate  # Windows: .\.venv\Scripts\activate
pip install -r telegram_bot/requirements.txt
python -m telegram_bot
```

## 3) Render Deployment

- Commit your changes and push to GitHub.
- Make sure `render.yaml` exists at repo root (already added).
- In Render dashboard: New > Blueprint > connect your repo.
- Render will use:
  - build: `pip install -r telegram_bot/requirements.txt`
  - start: `python -m telegram_bot`
  - Type: Worker (no web port needed for polling)

If you prefer webhook mode, set `USE_WEBHOOK=true` and `WEBHOOK_URL` in environment variables, then deploy as a Web Service instead of a Worker.

## 4) Admin Commands

- /broadcast <text> — send message to all users
  - Or reply to any message with `/broadcast` to copy it to all users
- /grp_broadcast <text> — send to all groups
  - Or reply to any message with `/grp_broadcast`
- /auth list — show FSUB channels
- /auth add <@chan|-100id> [more...] — add one or more channels
- /auth remove <@chan|-100id> [more...] — remove channels

Only OWNER_ID and SUDO_USERS can use these commands.

## 5) Verification + Token Flow

- In private chat, the bot checks FSub.
- If passed, it creates a secure random token, stores it in Supabase (`login_tokens`) with short expiry (default 1 minute), and sends a login link: `WEBSITE_URL/login?token=<token>`.
- The link can optionally be shortened (providers: tinyurl, bitly, cuttly). Configure via SHORTENER_PROVIDER and URL_SHORTENER_API_KEY.
- Your website should verify the token against Supabase and mark it used.

## 6) Multi FSub & Request-to-Join

- The bot verifies membership in all configured FSUB channels for private users.
- If the bot is an admin in those channels, it attempts to generate request-to-join invite links.
- Otherwise it shows public t.me links. Users tap "I AM JOINED - Verify" to re-check.

## 7) Welcome Message

- When new members join a group where the bot is present, it sends a customizable welcome message.
- Customize via `WELCOME_MESSAGE` in config.py. You can use `{mention}` placeholder.

## 8) Data Storage

- Users who start the bot are stored in `users` table (for broadcast).
- Groups where the bot sees messages/new members are stored in `groups` table.
- FSUB channels are in `auth_channels` table. Values from `FSUB_CHANNELS` in config are seeded on first run.

## 9) Tips

- Shortener providers supported: tinyurl (no API key), bitly (needs URL_SHORTENER_API_KEY), cuttly (needs URL_SHORTENER_API_KEY)
- Example env for Bitly:

```bash path=null start=null
SHORTEN_URLS=true
SHORTENER_PROVIDER=bitly
URL_SHORTENER_API_KEY={{BITLY_TOKEN}}
```

- Ensure the bot is admin in FSUB channels for the best experience (join-request links and membership checks).
- For large broadcasts, the bot throttles sends to avoid rate limits.

