# TESTER Telegram Bot

A Telegram bot for the TESTER website that handles user verification and login token generation.

## Features

- **Channel Verification**: Ensures users join all required channels before accessing the website
- **Secure Token Generation**: Creates one-time use tokens with short expiry (1 minute)
- **URL Shortening**: Automatically shortens login URLs for better user experience
- **Database Integration**: Stores tokens in Supabase for verification
- **User-friendly Interface**: Interactive buttons and clear instructions

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Configuration

Copy `.env.example` to `.env` and fill in your configuration:

```bash
cp .env.example .env
```

Required environment variables:

- `TELEGRAM_BOT_TOKEN`: Your Telegram bot token from @BotFather
- `TELEGRAM_BOT_USERNAME`: Your bot's username
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY`: Your Supabase service role key
- `WEBSITE_URL`: Your website URL (e.g., https://yourwebsite.com)
- `AUTH_CHANNELS`: Comma-separated list of channel IDs that users must join
- `JWT_SECRET`: Secret key for JWT token generation

### 3. Database Setup

Create the `login_tokens` table in your Supabase database:

```sql
CREATE TABLE login_tokens (
  id SERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  expiry TIMESTAMP WITH TIME ZONE NOT NULL,
  used BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX idx_login_tokens_token ON login_tokens(token);
CREATE INDEX idx_login_tokens_user_id ON login_tokens(user_id);
CREATE INDEX idx_login_tokens_expiry ON login_tokens(expiry);
```

### 4. Bot Configuration

1. Create a new bot with @BotFather on Telegram
2. Get your bot token
3. Add your bot to the required channels as an administrator
4. Get the channel IDs (you can use @userinfobot to get channel IDs)

### 5. Run the Bot

```bash
# Development mode
npm run dev

# Production mode
npm start
```

## How It Works

### 1. User Starts Bot
- User sends `/start` command
- Bot captures their Telegram ID

### 2. Channel Verification
- Bot checks if user has joined all required channels
- If not joined: Shows join buttons and verification option
- If joined: Proceeds to token generation

### 3. Token Generation
- Generates secure random token
- Creates JWT token with user ID
- Saves token to Supabase with 1-minute expiry
- Creates shortened login URL

### 4. Website Login
- User clicks the login link
- Website verifies token in database
- If valid: User is logged in, token marked as used
- If invalid/expired: Login fails

## Security Features

- **One-time Use**: Each token can only be used once
- **Short Expiry**: Tokens expire in 1 minute
- **Channel Verification**: Users must join all required channels
- **Secure Generation**: Uses crypto.randomBytes for token generation
- **JWT Integration**: Additional security layer with JWT tokens

## API Endpoints

The bot doesn't expose HTTP endpoints directly. It communicates with:

- **Telegram API**: For bot functionality
- **Supabase**: For token storage and verification
- **URL Shortener**: For shortening login URLs

## Deployment

### Using PM2 (Recommended)

```bash
# Install PM2
npm install -g pm2

# Start the bot
pm2 start index.js --name "tester-bot"

# Save PM2 configuration
pm2 save
pm2 startup
```

### Using Docker

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .

CMD ["npm", "start"]
```

### Environment Variables for Production

Make sure to set all required environment variables in your production environment:

```bash
export TELEGRAM_BOT_TOKEN="your_bot_token"
export SUPABASE_URL="your_supabase_url"
export SUPABASE_SERVICE_ROLE_KEY="your_service_key"
export WEBSITE_URL="https://yourwebsite.com"
export AUTH_CHANNELS="-1001234567890,-1001234567891"
export JWT_SECRET="your_jwt_secret"
```

## Monitoring

The bot logs important events to the console:

- Bot startup and configuration
- User interactions and verifications
- Token generation and database operations
- Errors and exceptions

## Troubleshooting

### Common Issues

1. **Bot not responding**: Check if the bot token is correct
2. **Channel verification failing**: Ensure bot is admin in all channels
3. **Token generation errors**: Verify Supabase connection and permissions
4. **URL shortening issues**: Check if the URL shortener service is accessible

### Logs

Monitor the console output for detailed error messages and debugging information.

## Support

For issues and support, contact the development team or create an issue in the repository.