import { createClient } from '@supabase/supabase-js';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET,OPTIONS',
};

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders };
  }

  try {
    const token = (event.queryStringParameters && event.queryStringParameters.token) || '';
    if (!token) {
      return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'token_required' }) };
    }

    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const TABLE = process.env.SUPABASE_TABLE_LOGIN_TOKENS || 'login_tokens';

    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'supabase_not_configured' }) };
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const nowIso = new Date().toISOString();
    const { data, error } = await supabase
      .from(TABLE)
      .update({ used: true })
      .eq('token', token)
      .eq('used', false)
      .gt('expiry', nowIso)
      .select('id, user_id')
      .maybeSingle();

    if (error) {
      return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'db_error', details: error.message }) };
    }

    if (!data) {
      return { statusCode: 401, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'invalid_or_expired' }) };
    }

    return { statusCode: 200, headers: corsHeaders, body: JSON.stringify({ ok: true, user_id: data.user_id }) };
  } catch (e) {
    return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'internal_error' }) };
  }
};

