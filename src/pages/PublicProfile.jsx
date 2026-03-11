import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';

export default function PublicProfile() {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [stats, setStats] = useState({
    chainLength: 0,
    postsCreated: 0,
    kindnessSent: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfileData();
  }, [id]);

  async function fetchProfileData() {
    setLoading(true);
    
    // 1. Fetch Profile
    const { data: profileData } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', id)
      .single();
    
    setProfile(profileData);

    // 2. Fetch User Posts (not hidden)
    const { data: postData, count: postCount } = await supabase
      .from('posts')
      .select('*', { count: 'exact' })
      .eq('user_id', id)
      .eq('is_hidden', false)
      .order('created_at', { ascending: false });
    
    setPosts(postData || []);

    // 3. Fetch Chain Length (links where user is sender or receiver)
    const { count: chainCount } = await supabase
      .from('kindness_links')
      .select('id', { count: 'exact', head: true })
      .or(`from_user.eq.${id},to_user.eq.${id}`);

    // 4. Fetch Kindness Sent (links where user is the sender)
    const { count: sentCount } = await supabase
      .from('kindness_links')
      .select('id', { count: 'exact', head: true })
      .eq('from_user', id);

    setStats({
      chainLength: chainCount || 0,
      postsCreated: postCount || 0,
      kindnessSent: sentCount || 0
    });

    setLoading(false);
  }

  if (loading) return <p>Loading profile...</p>;
  if (!profile) return <p>User not found.</p>;

  return (
    <div style={{ marginTop: '20px' }}>
      <header style={{ marginBottom: '30px', textAlign: 'center' }}>
        <h2 style={{ marginBottom: '5px' }}>{profile.full_name || 'Anonymous User'}</h2>
        <p style={{ color: '#666', fontSize: '0.9rem' }}>User ID: {id}</p>
      </header>

      <section style={{ 
        display: 'flex', 
        justifyContent: 'space-around', 
        padding: '20px', 
        background: '#f8f9fa', 
        borderRadius: '12px',
        marginBottom: '30px',
        border: '1px solid #dee2e6'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#FFD700' }}>{stats.chainLength}</div>
          <div style={{ fontSize: '0.8rem', color: '#666' }}>Chain Links</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#4CAF50' }}>{stats.postsCreated}</div>
          <div style={{ fontSize: '0.8rem', color: '#666' }}>Posts</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#b7791f' }}>{stats.kindnessSent}</div>
          <div style={{ fontSize: '0.8rem', color: '#666' }}>Kindness Sent</div>
        </div>
      </section>

      <h3>User Activity</h3>
      {posts.length === 0 ? (
        <p>No public posts yet.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {posts.map(post => (
            <article key={post.id} style={{ 
              border: '1px solid #eee', 
              padding: '15px', 
              borderRadius: '8px',
              background: post.type === 'offer' ? '#f0fff4' : '#fff5f5'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                <span style={{ fontWeight: 'bold', fontSize: '0.8rem', color: post.type === 'offer' ? '#2f855a' : '#c53030' }}>
                  {post.type.toUpperCase()}
                </span>
                <span style={{ fontSize: '0.7rem', color: '#999' }}>{new Date(post.created_at).toLocaleDateString()}</span>
              </div>
              <p style={{ margin: 0 }}>{post.content}</p>
            </article>
          ))}
        </div>
      )}
      
      <div style={{ marginTop: '30px', textAlign: 'center' }}>
        <Link to="/browse" style={{ color: '#4CAF50', textDecoration: 'none' }}>← Back to Community Feed</Link>
      </div>
    </div>
  );
}
