// supabase/functions/moderate-content/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const HUGGINGFACE_API_KEY = Deno.env.get('HUGGINGFACE_API_KEY');
const MODEL_ID = 'facebook/roberta-hate-speech-detox';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || '';
const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY') || '';

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      },
    });
  }

  try {
    const supabaseClient = createClient(
      SUPABASE_URL,
      SUPABASE_ANON_KEY,
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    )

    // Get the user from the token
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser()
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
      });
    }

    const { content, type = 'post' } = await req.json();

    // 1. ACCOUNT AGE PROTECTION
    const { data: profile, error: profileError } = await supabaseClient
      .from('profiles')
      .select('created_at')
      .eq('id', user.id)
      .single();

    if (profileError) throw profileError;

    const accountAgeMs = Date.now() - new Date(profile.created_at).getTime();
    const fiveMinutesMs = 5 * 60 * 1000;

    if (accountAgeMs < fiveMinutesMs) {
      // Log event: interaction_blocked_new_account
      await supabaseClient.from('events').insert({
        event_type: 'interaction_blocked_new_account',
        user_id: user.id,
        metadata: { action: type }
      });

      return new Response(
        JSON.stringify({ 
          isSafe: false, 
          error: "New accounts must wait a few minutes before interacting." 
        }),
        {
          headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
          status: 403,
        }
      );
    }

    // RATE LIMITING LOGIC
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    if (type === 'post') {
      // Post Rate Limit: 5 per hour
      const { count, error: postCountError } = await supabaseClient
        .from('posts')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .gt('created_at', oneHourAgo);

      if (postCountError) throw postCountError;

      if (count !== null && count >= 5) {
        return new Response(
          JSON.stringify({ 
            isSafe: false, 
            error: "You're posting too quickly. Please wait a bit before posting again." 
          }),
          {
            headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
            status: 429,
          }
        );
      }
    } else if (type === 'report') {
      // Report Rate Limit: 10 per hour
      const { count, error: reportCountError } = await supabaseClient
        .from('reports')
        .select('*', { count: 'exact', head: true })
        .eq('reporter_id', user.id)
        .gt('created_at', oneHourAgo);

      if (reportCountError) throw reportCountError;

      if (count !== null && count >= 10) {
        return new Response(
          JSON.stringify({ 
            isSafe: false, 
            error: "You have reached the report limit for now." 
          }),
          {
            headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
            status: 429,
          }
        );
      }
    }

    // MODERATION LOGIC (only for posts)
    if (type === 'post' && content) {
      const response = await fetch(
        `https://api-inference.huggingface.co/models/${MODEL_ID}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${HUGGINGFACE_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ inputs: content }),
        }
      );

      const result = await response.json();
      const hateScore = result?.[0]?.find((item: any) => item.label === 'hate')?.score || 0;

      if (hateScore > 0.8) {
        return new Response(
          JSON.stringify({ 
            isSafe: false, 
            error: "This content violates community guidelines" 
          }),
          {
            headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
            status: 403,
          }
        );
      }
    }

    return new Response(
      JSON.stringify({ isSafe: true }),
      {
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        status: 200,
      }
    );
  } catch (error: any) {
    console.error("Function error:", error.message);
    return new Response(
      JSON.stringify({ isSafe: true, warning: "Check unavailable" }),
      {
        headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
        status: 200,
      }
    );
  }
})
