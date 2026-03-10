// supabase/functions/moderate-content/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const HUGGINGFACE_API_KEY = Deno.env.get('HUGGINGFACE_API_KEY');
const MODEL_ID = 'facebook/roberta-hate-speech-detox';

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
    const { content } = await req.json();

    if (!content) {
      return new Response(JSON.stringify({ error: 'Content is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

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
    
    // Result format is usually [[{label: 'hate', score: 0.9}, {label: 'nothate', score: 0.1}]]
    // Check for the "hate" label with score > 0.8
    const hateScore = result?.[0]?.find((item: any) => item.label === 'hate')?.score || 0;

    if (hateScore > 0.8) {
      return new Response(
        JSON.stringify({ 
          isSafe: false, 
          error: "This content violates community guidelines" 
        }),
        {
          headers: { 
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
          status: 403,
        }
      );
    }

    return new Response(
      JSON.stringify({ isSafe: true }),
      {
        headers: { 
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        status: 200,
      }
    );
  } catch (error: any) {
    console.error("Moderation error:", error.message);
    // Fail-open: Let it pass if the API is down, or return 200 isSafe: true
    return new Response(
      JSON.stringify({ isSafe: true, warning: "Moderation unavailable" }),
      {
        headers: { 
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
        },
        status: 200,
      }
    );
  }
})
