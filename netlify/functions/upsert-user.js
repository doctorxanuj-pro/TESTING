import { createClient } from '@supabase/supabase-js';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'POST,OPTIONS',
};

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'method_not_allowed' }) };
  }

  try {
    const SUPABASE_URL = process.env.SUPABASE_URL;
    const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'supabase_not_configured' }) };
    }

    const payload = JSON.parse(event.body || '{}');
    const { id, telegram_id, name, class: klass, exam, photo_url, level, xp } = payload || {};

    if (!telegram_id || !name) {
      return { statusCode: 400, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'missing_fields' }) };
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Upsert by telegram_id
    const { data: existing, error: selErr } = await supabase
      .from('users')
      .select('*')
      .eq('telegram_id', telegram_id)
      .maybeSingle();

    if (selErr) {
      return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'db_error', details: selErr.message }) };
    }

    let result = existing;

    if (!existing) {
      const insertPayload = {
        telegram_id,
        name,
        class: klass || null,
        exam: exam || null,
        photo_url: photo_url || null,
        level: level ?? 1,
        xp: xp ?? 0,
      };
      const { data: inserted, error: insErr } = await supabase
        .from('users')
        .insert(insertPayload)
        .select('*')
        .single();
      if (insErr) {
        return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'insert_failed', details: insErr.message }) };
      }
      result = inserted;
    } else {
      const updatePayload = {
        name,
        class: klass || existing.class,
        exam: exam || existing.exam,
        photo_url: photo_url ?? existing.photo_url,
      };
      const { data: updated, error: updErr } = await supabase
        .from('users')
        .update(updatePayload)
        .eq('id', existing.id)
        .select('*')
        .single();
      if (updErr) {
        return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'update_failed', details: updErr.message }) };
      }
      result = updated;
    }

    return { statusCode: 200, headers: corsHeaders, body: JSON.stringify({ ok: true, user: result }) };
  } catch (e) {
    return { statusCode: 500, headers: corsHeaders, body: JSON.stringify({ ok: false, error: 'internal_error', details: String(e?.message || e) }) };
  }
};
