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

    fetchProfileData();
  }, [id]);

  if (loading) return <p style={{ textAlign: 'center', padding: '40px' }}>Loading profile...</p>;
  if (!profile) return (
    <div className="card" style={{ textAlign: 'center', margin: '40px auto', maxWidth: '400px' }}>
      <p>User not found or profile is private.</p>
      <Link to="/browse" className="button-secondary" style={{ display: 'inline-block', marginTop: '10px' }}>Go Back</Link>
    </div>
  );

  return (
    <div style={{ marginTop: '20px' }}>
      <header style={{ marginBottom: '32px', textAlign: 'center' }}>
        <div style={{ 
          width: '80px', 
          height: '80px', 
          borderRadius: '50%', 
          backgroundColor: 'var(--primary)', 
          color: 'white',
          fontSize: '2rem',
          fontWeight: '700',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 16px auto',
          boxShadow: 'var(--shadow)'
        }}>
          {profile.full_name ? profile.full_name.charAt(0).toUpperCase() : '?'}
        </div>
        <h2 style={{ marginBottom: '4px', fontSize: '1.75rem' }}>{profile.full_name || 'Anonymous User'}</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Community Member Since 2024</p>
      </header>

      <section style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(3, 1fr)', 
        gap: '12px',
        marginBottom: '40px'
      }}>
        <div className="card" style={{ textAlign: 'center', marginBottom: 0, padding: '20px 10px' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--accent)' }}>{stats.chainLength}</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Connections</div>
        </div>
        <div className="card" style={{ textAlign: 'center', marginBottom: 0, padding: '20px 10px' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--primary)' }}>{stats.postsCreated}</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Contributions</div>
        </div>
        <div className="card" style={{ textAlign: 'center', marginBottom: 0, padding: '20px 10px' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: '800', color: '#b7791f' }}>{stats.kindnessSent}</div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: '600', textTransform: 'uppercase' }}>Kindness Sent</div>
        </div>
      </section>

      <h3 style={{ marginBottom: '20px' }}>Recent Activity</h3>
      {posts.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          <p>No public posts yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {posts.map(post => (
            <article key={post.id} className="card" style={{ 
              borderLeft: `4px solid ${post.type === 'offer' ? 'var(--primary)' : '#ef4444'}`
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', alignItems: 'center' }}>
                <span style={{ 
                  fontWeight: '700', 
                  fontSize: '0.7rem', 
                  color: post.type === 'offer' ? 'var(--primary)' : '#ef4444',
                  textTransform: 'uppercase'
                }}>
                  {post.type}
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(post.created_at).toLocaleDateString()}</span>
              </div>
              <p style={{ margin: 0, fontSize: '1rem', lineHeight: '1.5' }}>{post.content}</p>
            </article>
          ))}
        </div>
      )}
      
      <div style={{ marginTop: '40px', textAlign: 'center' }}>
        <Link to="/browse" className="nav-link" style={{ fontWeight: '600' }}>← Back to Community Feed</Link>
      </div>
    </div>
  );
}
