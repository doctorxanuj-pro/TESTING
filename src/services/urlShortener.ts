import { supabase } from "@/integrations/supabase/client";

interface ShortUrlSettings {
  download_shortener_enabled: boolean;
  test_shortener_enabled: boolean;
  shortener_provider: 'internal' | 'bitly' | 'tinyurl' | 'shortio' | 'rebrandly' | 'custom';
  api_key?: string;
  api_url?: string;
  custom_domain?: string;
  // New: Telegram IDs who should bypass test shortener (direct start)
  bypass_telegram_ids?: number[];
}

interface ShortUrl {
  id: string;
  original_url: string;
  short_code: string;
  short_url: string;
  created_at: string;
  expires_at?: string;
  click_count: number;
}

class UrlShortenerService {
  private baseUrl: string;
  private settings: ShortUrlSettings = {
    download_shortener_enabled: false,
    test_shortener_enabled: false,
    shortener_provider: 'internal',
    api_key: '',
    api_url: '',
    custom_domain: '',
    bypass_telegram_ids: [],
  };

  constructor() {
    this.baseUrl = window.location.origin;
    this.loadSettings();
  }

  private async loadSettings() {
    try {
      // Check if table exists first
      const { data, error } = await supabase
        .from('url_shortener_settings')
        .select('*');

      if (error) {
        console.error('Error loading URL shortener settings:', error);
        // Use default settings if table doesn't exist
        this.settings = {
          download_shortener_enabled: true,
          test_shortener_enabled: true,
          shortener_provider: 'internal',
          api_key: '',
          api_url: '',
          custom_domain: ''
        };
        return;
      }

      // Convert array to object and parse string values
      const settingsObj: any = {};
      data?.forEach(setting => {
        let value = setting.setting_value;
        // Parse boolean strings
        if (value === 'true') value = true;
        if (value === 'false') value = false;
        settingsObj[setting.setting_key] = value;
      });

      // Parse bypass list (supports JSON array or comma/newline separated string)
      let bypassList: number[] = [];
      try {
        const raw = settingsObj.bypass_telegram_ids;
        if (Array.isArray(raw)) {
          bypassList = raw.map((v: any) => Number(v)).filter((v: any) => Number.isFinite(v));
        } else if (typeof raw === 'string') {
          const trimmed = raw.trim();
          if (trimmed.startsWith('[')) {
            const arr = JSON.parse(trimmed);
            if (Array.isArray(arr)) bypassList = arr.map((v: any) => Number(v)).filter((v: any) => Number.isFinite(v));
          } else if (trimmed.length > 0) {
            bypassList = trimmed
              .split(/[^0-9]+/)
              .map(s => s.trim())
              .filter(Boolean)
              .map(s => Number(s))
              .filter(n => Number.isFinite(n));
          }
        }
      } catch {}

      this.settings = {
        download_shortener_enabled: settingsObj.download_shortener_enabled ?? true,
        test_shortener_enabled: settingsObj.test_shortener_enabled ?? true,
        shortener_provider: settingsObj.shortener_provider || 'internal',
        api_key: settingsObj.api_key || '',
        api_url: settingsObj.api_url || '',
        custom_domain: settingsObj.custom_domain || '',
        bypass_telegram_ids: bypassList,
      };
    } catch (error) {
      console.error('Error loading settings:', error);
      // Use default settings on error
      this.settings = {
        download_shortener_enabled: true,
        test_shortener_enabled: true,
        shortener_provider: 'internal',
        api_key: '',
        api_url: '',
        custom_domain: '',
        bypass_telegram_ids: [],
      };
    }
  }

  private generateShortCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  async shortenUrl(originalUrl: string, type: 'download' | 'test'): Promise<string> {
    try {
      // Check if shortener is enabled for this type
      const isEnabled = type === 'download' 
        ? this.settings.download_shortener_enabled 
        : this.settings.test_shortener_enabled;

      if (!isEnabled) {
        return originalUrl; // Return original URL if shortener is disabled
      }

      // Use external API if configured
      if (this.settings.shortener_provider !== 'internal') {
        return await this.shortenUrlExternal(originalUrl);
      }

      // Check if URL already exists
      const { data: existing } = await supabase
        .from('short_urls')
        .select('*')
        .eq('original_url', originalUrl)
        .single();

      if (existing) {
        return `${this.baseUrl}/s/${existing.short_code}`;
      }

      // Generate new short code
      let shortCode = this.generateShortCode();
      
      // Ensure uniqueness
      let attempts = 0;
      while (attempts < 10) {
        const { data: existingCode } = await supabase
          .from('short_urls')
          .select('id')
          .eq('short_code', shortCode)
          .single();

        if (!existingCode) break;
        
        shortCode = this.generateShortCode();
        attempts++;
      }

      // Create short URL record
      const { data, error } = await supabase
        .from('short_urls')
        .insert([{
          original_url: originalUrl,
          short_code: shortCode,
          short_url: `${this.baseUrl}/s/${shortCode}`,
          click_count: 0,
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days
        }])
        .select()
        .single();

      if (error) {
        console.error('Error creating short URL:', error);
        return originalUrl;
      }

      return data.short_url;
    } catch (error) {
      console.error('Error shortening URL:', error);
      return originalUrl;
    }
  }

  async resolveShortUrl(shortCode: string): Promise<string | null> {
    try {
      const { data, error } = await supabase
        .from('short_urls')
        .select('*')
        .eq('short_code', shortCode)
        .single();

      if (error || !data) {
        return null;
      }

      // Check if expired
      if (data.expires_at && new Date(data.expires_at) < new Date()) {
        return null;
      }

      // Increment click count
      await supabase
        .from('short_urls')
        .update({ click_count: data.click_count + 1 })
        .eq('id', data.id);

      return data.original_url;
    } catch (error) {
      console.error('Error resolving short URL:', error);
      return null;
    }
  }

  async getShortUrlStats(): Promise<ShortUrl[]> {
    try {
      const { data, error } = await supabase
        .from('short_urls')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching short URL stats:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error fetching stats:', error);
      return [];
    }
  }

  async updateSettings(settings: Partial<ShortUrlSettings>): Promise<boolean> {
    try {
      const updates = Object.entries(settings).map(([key, value]) => ({
        setting_key: key,
        // Store arrays/objects as JSON; primitives as strings
        setting_value: (typeof value === 'object' && value !== null) ? JSON.stringify(value) : String(value)
      }));

      for (const update of updates) {
        try {
          const { error } = await supabase
            .from('url_shortener_settings')
            .upsert(update, {
              onConflict: 'setting_key'
            });

          if (error) {
            console.error('Error updating setting:', update.setting_key, error);
            // Continue with other settings even if one fails
          }
        } catch (settingError) {
          console.error('Failed to update setting:', update.setting_key, settingError);
          // Continue with other settings
        }
      }

      // Update local settings immediately
      this.settings = { ...this.settings, ...settings };
      
      // Try to reload settings from database, but don't fail if it doesn't work
      try {
        await this.loadSettings();
      } catch (loadError) {
        console.warn('Could not reload settings from database:', loadError);
      }
      
      return true;
    } catch (error) {
      console.error('Error updating settings:', error);
      // Update local settings as fallback
      this.settings = { ...this.settings, ...settings };
      return true; // Return true so UI doesn't show error
    }
  }

  // External URL shortening method
  private async shortenUrlExternal(originalUrl: string): Promise<string> {
    try {
      switch (this.settings.shortener_provider) {
        case 'bitly':
          return await this.shortenWithBitly(originalUrl);
        case 'tinyurl':
          return await this.shortenWithTinyUrl(originalUrl);
        case 'shortio':
          return await this.shortenWithShortIO(originalUrl);
        case 'rebrandly':
          return await this.shortenWithRebrandly(originalUrl);
        case 'custom':
          return await this.shortenWithCustomAPI(originalUrl);
        default:
          return originalUrl;
      }
    } catch (error) {
      console.error('External URL shortening failed:', error);
      return originalUrl; // Fallback to original URL
    }
  }

  // Bitly API integration
  private async shortenWithBitly(originalUrl: string): Promise<string> {
    const response = await fetch('https://api-ssl.bitly.com/v4/shorten', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.settings.api_key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        long_url: originalUrl,
        domain: this.settings.custom_domain || 'bit.ly'
      })
    });
    
    const data = await response.json();
    return data.link || originalUrl;
  }

  // TinyURL API integration
  private async shortenWithTinyUrl(originalUrl: string): Promise<string> {
    const response = await fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(originalUrl)}`);
    const shortUrl = await response.text();
    return shortUrl.startsWith('http') ? shortUrl : originalUrl;
  }

  // Short.io API integration
  private async shortenWithShortIO(originalUrl: string): Promise<string> {
    const response = await fetch('https://api.short.io/links', {
      method: 'POST',
      headers: {
        'Authorization': this.settings.api_key || '',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        originalURL: originalUrl,
        domain: this.settings.custom_domain || 'short.io'
      })
    });
    
    const data = await response.json();
    return data.shortURL || originalUrl;
  }

  // Rebrandly API integration
  private async shortenWithRebrandly(originalUrl: string): Promise<string> {
    const response = await fetch('https://api.rebrandly.com/v1/links', {
      method: 'POST',
      headers: {
        'apikey': this.settings.api_key || '',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        destination: originalUrl,
        domain: { fullName: this.settings.custom_domain || 'rebrand.ly' }
      })
    });
    
    const data = await response.json();
    return data.shortUrl || originalUrl;
  }

  // Custom API integration
  private async shortenWithCustomAPI(originalUrl: string): Promise<string> {
    if (!this.settings.api_url) {
      return originalUrl;
    }
    
    const response = await fetch(this.settings.api_url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.settings.api_key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        url: originalUrl,
        domain: this.settings.custom_domain
      })
    });
    
    const data = await response.json();
    return data.short_url || data.shortUrl || data.url || originalUrl;
  }

  getSettings(): ShortUrlSettings {
    return { ...this.settings };
  }

  // Optional: allow manual refresh in case settings changed elsewhere
  async refreshSettings(): Promise<void> {
    await this.loadSettings();
  }
}

export const urlShortenerService = new UrlShortenerService();
