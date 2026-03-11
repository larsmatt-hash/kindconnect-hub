// src/services/moderation.js
import { supabase } from '../supabaseClient';

/**
 * Checks content safety and rate limits using the Supabase Edge Function 'moderate-content'
 * @param {string} text The content to moderate (optional for reports if just checking rate limit)
 * @param {string} type The type of check: 'post' or 'report'
 * @returns {Promise<{isSafe: boolean, error?: string}>}
 */
export const checkContentSafety = async (text, type = 'post') => {
  try {
    const { data, error } = await supabase.functions.invoke('moderate-content', {
      body: { content: text, type },
    });

    if (error) {
      console.error("Moderation function error:", error);
      
      // The error object from invoke might not contain the body if status is not 200
      // But Supabase client usually parses it if it's JSON
      const errorMessage = data?.error || error.message || "Action blocked";
      
      return { isSafe: false, error: errorMessage };
    }

    return { isSafe: data.isSafe, error: data.error };
  } catch (error) {
    console.error("Moderation check failed", error);
    // Fail-open for network errors
    return { isSafe: true };
  }
};
