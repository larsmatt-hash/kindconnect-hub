import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';

export default function AdminDashboard({ session }) {
  const [posts, setPosts] = useState([]);
  const [metrics, setMetrics] = useState({
    postsCreated: 0,
    postsBlockedAI: 0,
    postsRateLimited: 0,
    reportsSubmitted: 0,
    kindnessLinksSent: 0
  });
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    async function checkAdmin() {
      if (!session) {
        navigate('/');
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();

      if (error || !data || data.role !== 'admin') {
        navigate('/');
        return;
      }

      setIsAdmin(true);
      await Promise.all([fetchPosts(), fetchMetrics()]);
    }

    checkAdmin();
  }, [session, navigate]);

  async function fetchMetrics() {
    const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const fetchCount = async (eventType) => {
      const { count, error } = await supabase
        .from('events')
        .select('id', { count: 'exact', head: true })
        .eq('event_type', eventType)
        .gt('created_at', last24h);
      
      if (error) console.error(`Error fetching ${eventType} count:`, error);
      return count || 0;
    };

    const [created, blockedAI, rateLimited, reports, kindness] = await Promise.all([
      fetchCount('post_created'),
      fetchCount('post_blocked_by_ai'),
      fetchCount('post_rate_limited'),
      fetchCount('report_created'),
      fetchCount('kindness_sent')
    ]);

    setMetrics({
      postsCreated: created,
      postsBlockedAI: blockedAI,
      postsRateLimited: rateLimited,
      reportsSubmitted: reports,
      kindnessLinksSent: kindness
    });
  }

  async function fetchPosts() {
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('Error fetching posts:', error);
    } else {
      setPosts(data || []);
    }
    setLoading(false);
  }

  async function handleHide(postId) {
    const { error } = await supabase
      .from('posts')
      .update({ is_hidden: true })
      .eq('id', postId);

    if (error) {
      alert(error.message);
    } else {
      setPosts(posts.map(post => post.id === postId ? { ...post, is_hidden: true } : post));
    }
  }

  async function handleDelete(postId) {
    if (!window.confirm("Are you sure you want to permanently delete this post")) {
      return;
    }

    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', postId);

    if (error) {
      alert(error.message);
    } else {
      setPosts(posts.filter(post => post.id !== postId));
    }
  }

  if (loading) return <p>Loading...</p>;
  if (!isAdmin) return null;

  return (
    <div style={{ marginTop: '20px' }}>
      <h2>Admin Dashboard</h2>
      
      <section style={{ marginBottom: '30px', padding: '20px', background: '#f8f9fa', borderRadius: '12px', border: '1px solid #dee2e6' }}>
        <h3 style={{ marginTop: 0, marginBottom: '20px' }}>Platform Activity (Last 24 Hours)</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px' }}>
          <div style={{ flex: '1 1 150px', padding: '15px', background: '#fff', border: '1px solid #dee2e6', borderRadius: '8px', textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#4CAF50' }}>{metrics.postsCreated}</div>
            <div style={{ fontSize: '0.85rem', color: '#666' }}>Posts Created</div>
          </div>
          <div style={{ flex: '1 1 150px', padding: '15px', background: '#fff', border: '1px solid #dee2e6', borderRadius: '8px', textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#c53030' }}>{metrics.postsBlockedAI}</div>
            <div style={{ fontSize: '0.85rem', color: '#666' }}>Blocked by AI</div>
          </div>
          <div style={{ flex: '1 1 150px', padding: '15px', background: '#fff', border: '1px solid #dee2e6', borderRadius: '8px', textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#f6ad55' }}>{metrics.postsRateLimited}</div>
            <div style={{ fontSize: '0.85rem', color: '#666' }}>Rate Limited</div>
          </div>
          <div style={{ flex: '1 1 150px', padding: '15px', background: '#fff', border: '1px solid #dee2e6', borderRadius: '8px', textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#666' }}>{metrics.reportsSubmitted}</div>
            <div style={{ fontSize: '0.85rem', color: '#666' }}>Reports Submitted</div>
          </div>
          <div style={{ flex: '1 1 150px', padding: '15px', background: '#fff', border: '1px solid #dee2e6', borderRadius: '8px', textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#FFD700' }}>{metrics.kindnessLinksSent}</div>
            <div style={{ fontSize: '0.85rem', color: '#666' }}>Kindness Links Sent</div>
          </div>
        </div>
      </section>

      <h3>Recent Posts</h3>
      {posts.length === 0 && <p>No posts found.</p>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        {posts.map(post => (
          <article key={post.id} style={{ 
            border: '1px solid #ddd', 
            padding: '15px', 
            borderRadius: '8px',
            opacity: post.is_hidden ? 0.6 : 1,
            background: post.is_hidden ? '#f9f9f9' : '#fff'
          }}>
            <p style={{ margin: '0 0 10px 0', fontSize: '1.1rem' }}>{post.content}</p>
            <div style={{ fontSize: '0.8rem', color: '#666', marginBottom: '10px' }}>
              <p style={{ margin: '0' }}>Author ID: {post.user_id}</p>
              <p style={{ margin: '0' }}>Timestamp: {new Date(post.created_at).toLocaleString()}</p>
              {post.is_hidden && <p style={{ margin: '5px 0 0 0', color: '#c53030', fontWeight: 'bold' }}>HIDDEN</p>}
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              {!post.is_hidden && (
                <button 
                  onClick={() => handleHide(post.id)}
                  aria-label={`Hide post ${post.id}`}
                  style={{ padding: '5px 10px', cursor: 'pointer' }}
                >
                  Hide Post
                </button>
              )}
              <button 
                onClick={() => handleDelete(post.id)}
                aria-label={`Delete post ${post.id}`}
                style={{ padding: '5px 10px', cursor: 'pointer', color: '#c53030' }}
              >
                Delete Post
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
