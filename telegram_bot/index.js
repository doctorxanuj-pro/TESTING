const TelegramBot = require('node-telegram-bot-api');
const dotenv = require('dotenv');
const { createClient } = require('@supabase/supabase-js');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const axios = require('axios');

// Load environment variables
dotenv.config({ path: __dirname + '/.env' });

// Environment variables (fallbacks for compatibility)
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN;
const AUTH_CHANNELS_RAW = process.env.AUTH_CHANNELS || process.env.FSUB_CHANNELS || '';

if (!TELEGRAM_BOT_TOKEN) {
  console.error('Missing TELEGRAM_BOT_TOKEN/BOT_TOKEN in environment');
  process.exit(1);
}

// Initialize Telegram Bot
const bot = new TelegramBot(TELEGRAM_BOT_TOKEN, { polling: true });

// Initialize Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Configuration
const AUTH_CHANNELS = AUTH_CHANNELS_RAW.split(',').map(id => id.trim()).filter(Boolean);
const WEBSITE_URL = (process.env.WEBSITE_URL || '').replace(/\/$/, '');
const JWT_SECRET = process.env.JWT_SECRET;

// Helper function to generate secure token
function generateSecureToken() {
  return crypto.randomBytes(32).toString('hex');
}

// Helper function to create JWT token
function createJWTToken(userId) {
  return jwt.sign(
    { 
      userId: userId,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + (60 * 60) // 1 hour expiry
    },
    JWT_SECRET
  );
}

// Helper function to shorten URL
async function shortenURL(originalURL) {
  try {
    // Using TinyURL API (you can replace with your preferred URL shortener)
    const response = await axios.get(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(originalURL)}`);
    return response.data;
  } catch (error) {
    console.error('Error shortening URL:', error);
    return originalURL; // Return original URL if shortening fails
  }
}

// Helper function to check if user is member of all auth channels
async function checkChannelMembership(userId) {
  const membershipStatus = [];
  
  for (const channelId of AUTH_CHANNELS) {
    try {
      const member = await bot.getChatMember(channelId, userId);
      membershipStatus.push({
        channelId: channelId,
        isMember: ['member', 'administrator', 'creator'].includes(member.status)
      });
    } catch (error) {
      console.error(`Error checking membership for channel ${channelId}:`, error);
      membershipStatus.push({
        channelId: channelId,
        isMember: false
      });
    }
  }
  
  return membershipStatus;
}

// Helper function to save login token to database
async function saveLoginToken(userId, token) {
  try {
    const { data, error } = await supabase
      .from('login_tokens')
      .insert([
        {
          user_id: userId,
          token: token,
          expiry: new Date(Date.now() + 5 * 60 * 1000).toISOString(), // 5 minutes expiry
          used: false
        }
      ])
      .select();

    if (error) {
      console.error('Error saving login token:', error);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Error saving login token:', error);
    return false;
  }
}

// Helper function to get channel info
async function getChannelInfo(channelId) {
  try {
    const chat = await bot.getChat(channelId);
    return {
      title: chat.title,
      username: chat.username,
      inviteLink: chat.invite_link
    };
  } catch (error) {
    console.error(`Error getting channel info for ${channelId}:`, error);
    return {
      title: 'Channel',
      username: null,
      inviteLink: null
    };
  }
}

// Start command handler
bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;
const username = msg.from.username || msg.from.first_name;
const displayName = [msg.from.first_name, msg.from.last_name].filter(Boolean).join(' ');

  try {
    // Check channel membership
    const membershipStatus = await checkChannelMembership(userId);
    const allJoined = membershipStatus.every(status => status.isMember);

    if (!allJoined) {
      // User hasn't joined all channels
      let message = `👋 Hello ${username}!\n\n`;
      message += `🔐 To access the TESTER website, you need to join our authorized channels first.\n\n`;
      message += `📋 **Required Channels:**\n\n`;

      // Get channel info and create join buttons
      const keyboard = [];
      for (const status of membershipStatus) {
        if (!status.isMember) {
          const channelInfo = await getChannelInfo(status.channelId);
          message += `❌ ${channelInfo.title}\n`;
          
          if (channelInfo.inviteLink) {
            keyboard.push([{
              text: `Join ${channelInfo.title}`,
              url: channelInfo.inviteLink
            }]);
          }
        } else {
          const channelInfo = await getChannelInfo(status.channelId);
          message += `✅ ${channelInfo.title}\n`;
        }
      }

      message += `\n⚠️ **Important:** Join ALL channels above, then click "I AM JOINED" button below.`;

      keyboard.push([{
        text: '🔍 I AM JOINED - Verify Again',
        callback_data: 'verify_channels'
      }]);

      await bot.sendMessage(chatId, message, {
        parse_mode: 'Markdown',
        reply_markup: {
          inline_keyboard: keyboard
        }
      });
    } else {
      // User has joined all channels, generate login token
      const token = generateSecureToken();
      const jwtToken = createJWTToken(userId);
      
      // Save token to database
      const tokenSaved = await saveLoginToken(userId, token);
      
      if (tokenSaved) {
        // Create login URL with Telegram details
        const loginURL = `${WEBSITE_URL}/login?token=${token}&tg_id=${userId}&tg_name=${encodeURIComponent(displayName)}&tg_username=${encodeURIComponent(username || '')}`;
        const shortURL = await shortenURL(loginURL);
        
        let message = `🎉 Welcome ${username}!\n\n`;
        message += `✅ You have successfully joined all required channels!\n\n`;
        message += `🔑 Your login token has been generated.\n`;
        message += `⏰ **Token expires in 5 minutes**\n\n`;
        message += `🌐 Click the link below to login to TESTER website:\n\n`;
        message += `🔗 ${shortURL}\n\n`;
        message += `⚠️ **Important:**\n`;
        message += `• This link can only be used once\n`;
        message += `• Token expires in 5 minutes\n`;
        message += `• Keep this link secure\n\n`;
        message += `🚀 Happy learning!`;

        await bot.sendMessage(chatId, message, {
          parse_mode: 'Markdown',
          reply_markup: {
            inline_keyboard: [[
              {
                text: '🌐 Open TESTER Website',
                url: shortURL
              }
            ]]
          }
        });
      } else {
        await bot.sendMessage(chatId, '❌ Error generating login token. Please try again later.');
      }
    }
  } catch (error) {
    console.error('Error in /start command:', error);
    await bot.sendMessage(chatId, '❌ An error occurred. Please try again later.');
  }
});

// Callback query handler for channel verification
bot.on('callback_query', async (callbackQuery) => {
  const chatId = callbackQuery.message.chat.id;
  const userId = callbackQuery.from.id;
  const username = callbackQuery.from.username || callbackQuery.from.first_name;
  const data = callbackQuery.data;

  if (data === 'verify_channels') {
    try {
      // Re-check channel membership
      const membershipStatus = await checkChannelMembership(userId);
      const allJoined = membershipStatus.every(status => status.isMember);

      if (!allJoined) {
        let message = `🔍 Verification Result:\n\n`;
        message += `❌ You still haven't joined all required channels.\n\n`;
        message += `📋 **Status:**\n`;

        for (const status of membershipStatus) {
          const channelInfo = await getChannelInfo(status.channelId);
          if (status.isMember) {
            message += `✅ ${channelInfo.title}\n`;
          } else {
            message += `❌ ${channelInfo.title}\n`;
          }
        }

        message += `\n⚠️ Please join ALL channels and try again.`;

        await bot.answerCallbackQuery(callbackQuery.id, {
          text: 'Please join all channels first!',
          show_alert: true
        });

        await bot.editMessageText(message, {
          chat_id: chatId,
          message_id: callbackQuery.message.message_id,
          parse_mode: 'Markdown'
        });
      } else {
        // User has joined all channels, generate login token
        const token = generateSecureToken();
        const jwtToken = createJWTToken(userId);
        
        // Save token to database
        const tokenSaved = await saveLoginToken(userId, token);
        
        if (tokenSaved) {
          // Create login URL with Telegram details
          const loginURL = `${WEBSITE_URL}/login?token=${token}&tg_id=${userId}&tg_name=${encodeURIComponent(displayName)}&tg_username=${encodeURIComponent(username || '')}`;
          const shortURL = await shortenURL(loginURL);
          
          let message = `🎉 Verification Successful!\n\n`;
          message += `✅ Welcome ${username}!\n`;
          message += `✅ You have joined all required channels!\n\n`;
          message += `🔑 Your login token has been generated.\n`;
          message += `⏰ **Token expires in 5 minutes**\n\n`;
          message += `🌐 Click the link below to login to TESTER website:\n\n`;
          message += `🔗 ${shortURL}\n\n`;
          message += `⚠️ **Important:**\n`;
          message += `• This link can only be used once\n`;
          message += `• Token expires in 5 minutes\n`;
          message += `• Keep this link secure\n\n`;
          message += `🚀 Happy learning!`;

          await bot.answerCallbackQuery(callbackQuery.id, {
            text: 'Verification successful! Login link generated.',
            show_alert: false
          });

          await bot.editMessageText(message, {
            chat_id: chatId,
            message_id: callbackQuery.message.message_id,
            parse_mode: 'Markdown',
            reply_markup: {
              inline_keyboard: [[
                {
                  text: '🌐 Open TESTER Website',
                  url: shortURL
                }
              ]]
            }
          });
        } else {
          await bot.answerCallbackQuery(callbackQuery.id, {
            text: 'Error generating login token!',
            show_alert: true
          });
        }
      }
    } catch (error) {
      console.error('Error in callback query:', error);
      await bot.answerCallbackQuery(callbackQuery.id, {
        text: 'An error occurred. Please try again.',
        show_alert: true
      });
    }
  }
});

// Help command
bot.onText(/\/help/, async (msg) => {
  const chatId = msg.chat.id;
  
  const helpMessage = `🤖 **TESTER Bot Help**\n\n`;
  helpMessage += `**Available Commands:**\n`;
  helpMessage += `• /start - Start the verification process\n`;
  helpMessage += `• /help - Show this help message\n\n`;
  helpMessage += `**How it works:**\n`;
  helpMessage += `1. Use /start to begin verification\n`;
  helpMessage += `2. Join all required channels\n`;
  helpMessage += `3. Click "I AM JOINED" to verify\n`;
  helpMessage += `4. Get your login link for TESTER website\n\n`;
  helpMessage += `**Support:**\n`;
  helpMessage += `If you face any issues, contact our support team.`;

  await bot.sendMessage(chatId, helpMessage, { parse_mode: 'Markdown' });
});

// Error handling
bot.on('error', (error) => {
  console.error('Bot error:', error);
});

bot.on('polling_error', (error) => {
  console.error('Polling error:', error);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down bot...');
  bot.stopPolling();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('Shutting down bot...');
  bot.stopPolling();
  process.exit(0);
});

console.log('🤖 TESTER Telegram Bot is running...');
console.log(`📋 Monitoring ${AUTH_CHANNELS.length} auth channels`);
console.log(`🌐 Website URL: ${WEBSITE_URL}`);