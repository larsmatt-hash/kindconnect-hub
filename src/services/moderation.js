// src/services/moderation.js
import { supabase } from '../supabaseClient';

/**
 * Checks content safety using the Supabase Edge Function 'moderate-content'
 * @param {string} text The content to moderate
 * @returns {Promise<{isSafe: boolean, error?: string}>}
 */
export const checkContentSafety = async (text) => {
  try {
    const { data, error } = await supabase.functions.invoke('moderate-content', {
      body: { content: text },
    });

    if (error) {
      // If the function returns a 403 status (flagged content), error will be present
      // but we should check if data also contains information
      console.error("Moderation function error:", error);
      
      // If it's a 403 status, the message might be in the data
      const errorMessage = data?.error || "This content violates community guidelines";
      
      return { isSafe: false, error: errorMessage };
    }

    return { isSafe: data.isSafe, error: data.error };
  } catch (error) {
    console.error("Moderation check failed", error);
    // Fail-open: if the moderation service is down, we allow the post
    return { isSafe: true };
  }
};
