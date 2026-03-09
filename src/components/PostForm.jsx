import { useState } from 'react';
import { supabase } from '../supabaseClient';

function PostForm({ session }) {
  const [content, setContent] = useState('');
  const [type, setType] = useState('offer');
  const [category, setCategory] = useState('General');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase
      .from('posts')
      .insert([
        { 
          user_id: session.user.id, 
          content, 
          type, 
          category,
          location_zip: '55068' 
        },
      ]);

    if (error) {
      alert(error.message);
    } else {
      alert("Kindness post is live! ✨");
      setContent('');
    }
    setLoading(false);
  };

  return (
    <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '12px', background: '#fff' }}>
      <h3 id="post-form-title">What would you like to share?</h3>
      <form onSubmit={handleSubmit} aria-labelledby="post-form-title" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        <div>
          <label htmlFor="post-type" style={{ marginRight: '10px', fontWeight: 'bold' }}>Type of Post:</label>
          <select 
            id="post-type"
            value={type} 
            onChange={(e) => setType(e.target.value)} 
            style={{ padding: '5px' }}
          >
            <option value="offer">I'm offering help 🎁</option>
            <option value="request">I need help 🆘</option>
          </select>
        </div>

        <div>
          <label htmlFor="post-category" style={{ marginRight: '10px', fontWeight: 'bold' }}>Category:</label>
          <select 
            id="post-category"
            value={category} 
            onChange={(e) => setCategory(e.target.value)} 
            style={{ padding: '5px' }}
          >
            <option value="General">General</option>
            <option value="Animal Care">Animal Care</option>
            <option value="Elderly Support">Elderly Support</option>
            <option value="Food">Food / Groceries</option>
          </select>
        </div>

        <div>
          <label htmlFor="post-content" style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Details:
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

        <button type="submit" disabled={loading} style={{ padding: '10px', background: '#4CAF50', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
          {loading ? 'Posting...' : 'Post to Community'}
        </button>
      </form>
    </div>
  );
}

export default PostForm;