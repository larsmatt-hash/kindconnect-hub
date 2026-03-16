import { useState } from 'react';
import { supabase } from '../supabaseClient';

function PostForm({ session }) {
  const [content, setContent] = useState('');
  const [type, setType] = useState('offer');
  const [category, setCategory] = useState('General');
  const [zipCode, setZipCode] = useState('55068');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase
        .from('posts')
        .insert([{ 
          user_id: session.user.id, 
          content, 
          type, 
          category, 
          location_zip: zipCode 
        }]);

      if (error) {
        alert(error.message);
      } else {
        alert("Kindness post is live! ✨");
        setContent('');
      }
    } catch (err) {
      console.error("Critical error:", err);
      alert("Something went wrong while creating the post.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h3 id="post-form-title" style={{ marginBottom: '20px' }}>What would you like to share?</h3>
      
      <form onSubmit={handleSubmit} aria-labelledby="post-form-title" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        
        <div>
          <label htmlFor="post-type" className="sr-only">Type of Post</label>
          <select 
            id="post-type"
            value={type} 
            onChange={(e) => setType(e.target.value)} 
          >
            <option value="offer">I'm offering help 🎁</option>
            <option value="request">I need help 🆘</option>
          </select>
        </div>

        <div>
          <label htmlFor="post-category" className="sr-only">Category</label>
          <select 
            id="post-category"
            value={category} 
            onChange={(e) => setCategory(e.target.value)} 
          >
            <option value="General">General Category</option>
            <option value="Animal Care">Animal Care</option>
            <option value="Elderly Support">Elderly Support</option>
            <option value="Food">Food / Groceries</option>
          </select>
        </div>

        <div>
          <label htmlFor="post-zip" className="sr-only">Zip Code</label>
          <input 
            type="text"
            id="post-zip"
            placeholder="Zip Code"
            value={zipCode}
            onChange={(e) => setZipCode(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="post-content" className="sr-only">Post Details</label>
          <textarea 
            id="post-content"
            placeholder="e.g., 'Helping a neighbor with groceries' or 'Need someone to walk my dog while I'm at work'"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            style={{ height: '120px' }}
          />
        </div>

        <button 
          type="submit" 
          disabled={loading} 
          className="button-primary"
          style={{ width: '100%' }}
        >
          {loading ? 'Posting...' : 'Post to Community'}
        </button>
      </form>
    </div>
  );
}

export default PostForm;
