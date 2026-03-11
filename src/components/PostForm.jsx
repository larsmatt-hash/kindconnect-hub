import { useState } from 'react';
import { supabase } from '../supabaseClient';
import { checkContentSafety } from '../services/moderation';

function PostForm({ session }) {
  const [content, setContent] = useState('');
  const [type, setType] = useState('offer');
  const [category, setCategory] = useState('General');
  const [zipCode, setZipCode] = useState('55068');
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ text: '', isError: false });

  // src/components/PostForm.jsx

const handleSubmit = async (e) => {
  e.preventDefault();
  setLoading(true);

  try {
    // 1. STOP: Call the Bouncer first!
    const { isSafe, error: moderationError } = await checkContentSafety(content);
    
    // 2. CHECK: If not safe, block the post
    if (!isSafe) {
      // Determine event type based on the error message
      const isRateLimit = moderationError?.includes("quickly");
      const eventType = isRateLimit ? "post_rate_limited" : "post_blocked_by_ai";
      
      // Log the rejection event silently
      await supabase.from("events").insert({
        event_type: eventType,
        user_id: session.user.id,
        metadata: { content_length: content.length, error: moderationError }
      });

      alert(moderationError || "This content violates community guidelines. Let's keep it kind!");
      setLoading(false);
      return;
    }

    // 3. PROCEED: Only if the code is still running, call Supabase
    const { error } = await supabase
      .from('posts')
      .insert([{ user_id: session.user.id, content, type, category, location_zip: zipCode }]);

    if (error) {
      alert(error.message);
    } else {
      // Log the success event silently
      await supabase.from("events").insert({
        event_type: "post_created",
        user_id: session.user.id,
        metadata: { type, category }
      });

      alert("Kindness post is live! ✨");
      setContent('');
    }
  } catch (err) {
    console.error("Critical error:", err);
    alert("Something went wrong with the moderation check.");
  } finally {
    setLoading(false);
  }
};

  return (
    <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '12px', background: '#fff', color: '#333' }}>
      <h3 id="post-form-title">What would you like to share?</h3>
      
      {statusMessage.text && (
        <div style={{ 
          padding: '10px', 
          marginBottom: '15px', 
          borderRadius: '8px', 
          backgroundColor: statusMessage.isError ? '#ffebee' : '#e8f5e9',
          color: statusMessage.isError ? '#c62828' : '#2e7d32',
          border: `1px solid ${statusMessage.isError ? '#ef9a9a' : '#a5d6a7'}`,
          fontSize: '0.9rem'
        }}>
          {statusMessage.text}
        </div>
      )}

      <form onSubmit={handleSubmit} aria-labelledby="post-form-title" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        
        {/* Type selection with visually hidden label */}
        <div>
          <label htmlFor="post-type" className="sr-only">
            Type of Post
          </label>
          <select 
            id="post-type"
            value={type} 
            onChange={(e) => setType(e.target.value)} 
            style={{ padding: '10px', width: '100%', borderRadius: '8px', border: '1px solid #ccc' }}
          >
            <option value="offer">I'm offering help 🎁</option>
            <option value="request">I need help 🆘</option>
          </select>
        </div>

        {/* Category selection with visually hidden label */}
        <div>
          <label htmlFor="post-category" className="sr-only">
            Category
          </label>
          <select 
            id="post-category"
            value={category} 
            onChange={(e) => setCategory(e.target.value)} 
            style={{ padding: '10px', width: '100%', borderRadius: '8px', border: '1px solid #ccc' }}
          >
            <option value="General">General Category</option>
            <option value="Animal Care">Animal Care</option>
            <option value="Elderly Support">Elderly Support</option>
            <option value="Food">Food / Groceries</option>
          </select>
        </div>

        {/* Zip Code input with visually hidden label */}
        <div>
          <label htmlFor="post-zip" className="sr-only">
            Zip Code
          </label>
          <input 
            type="text"
            id="post-zip"
            placeholder="Zip Code"
            value={zipCode}
            onChange={(e) => setZipCode(e.target.value)}
            style={{ padding: '10px', width: '100%', borderRadius: '8px', border: '1px solid #ccc', boxSizing: 'border-box' }}
          />
        </div>

        {/* Textarea with visually hidden label */}
        <div>
          <label htmlFor="post-content" className="sr-only">
            Post Details
          </label>
          <textarea 
            id="post-content"
            placeholder="e.g., 'Helping a neighbor with groceries' or 'Need someone to walk my dog while I'm at work'"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            style={{ width: '100%', height: '100px', padding: '10px', borderRadius: '8px', border: '1px solid #ccc', boxSizing: 'border-box' }}
          />
        </div>

        <button 
          type="submit" 
          disabled={loading} 
          style={{ padding: '10px', background: '#4CAF50', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
        >
          {loading ? 'Posting...' : 'Post to Community'}
        </button>
      </form>
    </div>
  );
}

export default PostForm;