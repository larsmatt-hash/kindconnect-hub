import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import PostForm from './components/PostForm';
import AdminDashboard from './pages/AdminDashboard';
import GlobalKindnessCounter from './components/GlobalKindnessCounter';
import PublicProfile from './pages/PublicProfile';
import { checkContentSafety } from './services/moderation';

function App() {
  const [session, setSession] = useState(null);
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    // Show the install prompt
    deferredPrompt.prompt();
    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    // We've used the prompt, and can't use it again, throw it away
    setDeferredPrompt(null);
  };

  return (
    <Router>
      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '20px', fontFamily: 'system-ui' }}>
        <header style={{ textAlign: 'center', marginBottom: '20px' }}>
          <h1>KindConnect Hub</h1>
          <p>Small acts. Big ripples. 🌟</p>
          {deferredPrompt && (
            <button 
              onClick={handleInstallClick}
              style={{
                padding: '8px 16px',
                background: '#4CAF50',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                marginTop: '10px'
              }}
            >
              Install KindConnect
            </button>
          )}
        </header>

        {!session ? (
          <Auth />
        ) : (
          <>
            <nav style={{ marginBottom: '20px', textAlign: 'center' }}>
              <Link to="/" style={{ margin: '0 10px' }}>Home</Link>
              <Link to="/profile" style={{ margin: '0 10px' }}>My Profile</Link>
              <Link to="/post" style={{ margin: '0 10px' }}>Post Kindness</Link>
              <Link to="/browse" style={{ margin: '0 10px' }}>Browse</Link>
              <Link to="/chain" style={{ margin: '0 10px' }}>Kindness Chain</Link>
              <Link to="/admin" style={{ margin: '0 10px' }}>Admin</Link>
              <button onClick={() => supabase.auth.signOut()}>Sign Out</button>
            </nav>

            <Routes>
              <Route path="/" element={<Home session={session} />} />
              <Route path="/profile" element={<ProfileSetup session={session} />} />
              <Route path="/post" element={<PostForm session={session} />} />
              <Route path="/browse" element={<Browse session={session} />} />
              <Route path="/chain" element={<KindnessChain session={session} />} />
              <Route path="/admin" element={<AdminDashboard session={session} />} />
              <Route path="/user/:id" element={<PublicProfile />} />
            </Routes>
          </>
        )}
      </div>
    </Router>
  );
}

function ProfileSetup({ session }) {
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState('');
  const [zip, setZip] = useState('');
  const [interests, setInterests] = useState([]);

  const categories = ['Animal Care', 'Elderly Support', 'Environment', 'Food Distribution', 'Tech Help'];

  useEffect(() => {
    getProfile();
  }, [session]);

  async function getProfile() {
    let { data, error } = await supabase
      .from('profiles')
      .select(`full_name, location_zip, interests`)
      .eq('id', session.user.id)
      .single();

    if (data) {
      setFullName(data.full_name || '');
      setZip(data.location_zip || '');
      setInterests(data.interests || []);
    }
    setLoading(false);
  }

  async function updateProfile() {
    const updates = {
      id: session.user.id,
      full_name: fullName,
      location_zip: zip,
      interests: interests,
      updated_at: new Date(),
    };

    let { error } = await supabase.from('profiles').upsert(updates);
    if (error) alert(error.message);
    else alert('Profile updated! 🌟');
  }

  const toggleInterest = (cat) => {
    setInterests(prev => prev.includes(cat) ? prev.filter(i => i !== cat) : [...prev, cat]);
  };

  return (
    <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '12px' }}>
      <h2>Complete Your Profile</h2>
      
      <div style={{ marginBottom: '15px' }}>
        <label htmlFor="full-name" style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Full Name</label>
        <input 
          id="full-name"
          placeholder="e.g. Jane Doe" 
          value={fullName} 
          onChange={e => setFullName(e.target.value)} 
          style={{ display: 'block', width: '100%', padding: '8px', boxSizing: 'border-box' }}
        />
      </div>

      <div style={{ marginBottom: '15px' }}>
        <label htmlFor="zip-code" style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Your Zip Code</label>
        <input 
          id="zip-code"
          placeholder="e.g. 12345" 
          value={zip} 
          onChange={e => setZip(e.target.value)} 
          style={{ display: 'block', width: '100%', padding: '8px', boxSizing: 'border-box' }}
        />
      </div>
      
      <fieldset style={{ border: 'none', padding: 0, margin: '0 0 15px 0' }}>
        <legend style={{ fontWeight: 'bold', marginBottom: '10px' }}>I am interested in helping with:</legend>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
          {categories.map(cat => (
            <button 
              key={cat} 
              type="button"
              onClick={() => toggleInterest(cat)}
              aria-pressed={interests.includes(cat)}
              style={{ 
                background: interests.includes(cat) ? '#4CAF50' : '#eee',
                color: interests.includes(cat) ? 'white' : 'black',
                border: 'none', borderRadius: '15px', padding: '5px 12px', cursor: 'pointer'
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      </fieldset>

      <button onClick={updateProfile} disabled={loading} style={{ padding: '10px 20px', cursor: 'pointer' }}>
        Save Profile
      </button>
    </div>
  );
}

function Auth() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSignup = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) setMessage(error.message);
    else setMessage('Check your email for confirmation!');
    setLoading(false);
  };

  const handleLogin = async () => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMessage(error.message);
    setLoading(false);
  };

  return (
    <div style={{ textAlign: 'center', maxWidth: '400px', margin: '0 auto' }}>
      <div style={{ marginBottom: '15px', textAlign: 'left' }}>
        <label htmlFor="auth-email" style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Email Address</label>
        <input
          id="auth-email"
          type="email"
          placeholder="your@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ display: 'block', padding: '8px', width: '100%', boxSizing: 'border-box' }}
        />
      </div>

      <div style={{ marginBottom: '15px', textAlign: 'left' }}>
        <label htmlFor="auth-password" style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>Password</label>
        <input
          id="auth-password"
          type="password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ display: 'block', padding: '8px', width: '100%', boxSizing: 'border-box' }}
        />
      </div>

      <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
        <button onClick={handleLogin} disabled={loading} style={{ padding: '8px 16px', cursor: 'pointer' }}>Login</button>
        <button onClick={handleSignup} disabled={loading} style={{ padding: '8px 16px', cursor: 'pointer' }}>Sign Up</button>
      </div>
      {message && <p role="alert">{message}</p>}
    </div>
  );
}

function Home({ session }) {
  return <p>Welcome, {session.user.email}! Ready to spread some kindness? 🌈</p>;
}

function Browse({ session }) {
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    fetchPosts();
  }, []);

  async function fetchPosts() {
    const { data } = await supabase
      .from('posts')
      .select('*')
      .eq('is_hidden', false)
      .order('created_at', { ascending: false });
    setPosts(data || []);
  }

  async function handleHelp(postId) {
    const { error } = await supabase
      .from('kindness_actions')
      .insert([{ post_id: postId, helper_id: session.user.id }]);

    if (error) {
      alert(error.message);
    } else {
      alert("Awesome! You've been linked to this act of kindness. 🌟");
    }
  }

  async function handleSendKindness(postId, toUserId) {
    // 1. Check account age protection (and rate limits/etc)
    const { isSafe, error: safetyError } = await checkContentSafety(null, 'kindness');
    if (!isSafe) {
      alert(safetyError || "Your account is too new to perform this action.");
      return;
    }

    const { error } = await supabase
      .from('kindness_links')
      .insert([{ 
        from_user: session.user.id, 
        to_user: toUserId, 
        post_id: postId 
      }]);

    if (error) {
      if (error.code === '23505') {
        alert("You've already sent kindness to this person for this post! ✨");
      } else {
        alert(error.message);
      }
    } else {
      // Log the kindness_sent event silently
      await supabase.from("events").insert({
        event_type: "kindness_sent",
        user_id: session.user.id,
        metadata: { post_id: postId, to_user_id: toUserId }
      });

      alert("Kindness sent! Your chain is growing. ⛓️✨");
    }
  }

  async function handleReport(postId) {
    // 1. Check rate limit
    const { isSafe, error: rateError } = await checkContentSafety(null, 'report');
    if (!isSafe) {
      alert(rateError || "You have reached the report limit for now.");
      return;
    }

    const reason = window.prompt("Why are you reporting this post?");
    if (!reason) return;

    const { error: reportError } = await supabase
      .from('reports')
      .insert([{ 
        post_id: postId, 
        reporter_id: session.user.id, 
        reason: reason 
      }]);

    if (reportError) {
      if (reportError.code === '23505') {
        alert("You have already reported this post.");
      } else {
        alert(reportError.message);
      }
      return;
    }

    // Log the report_created event silently
    await supabase.from("events").insert({
      event_type: "report_created",
      user_id: session.user.id,
      metadata: { post_id: postId, reason: reason }
    });

    alert("Thanks for helping keep the community positive.");

    // Auto-hide logic: check report count
    const { count, error: countError } = await supabase
      .from('reports')
      .select('*', { count: 'exact', head: true })
      .eq('post_id', postId);

    if (!countError && count >= 3) {
      await supabase
        .from('posts')
        .update({ is_hidden: true })
        .eq('id', postId);
      
      // Refresh feed to remove the hidden post
      fetchPosts();
    }
  }

  return (
    <div style={{ marginTop: '20px' }}>
      <GlobalKindnessCounter />
      <h2>Community Needs & Offers</h2>
      {posts.length === 0 && <p>Looking for kindness... check back soon!</p>}
      {posts.map((post) => (
        <article key={post.id} style={{ 
          border: '1px solid #eee', 
          padding: '20px', 
          borderRadius: '12px', 
          marginBottom: '15px', 
          background: post.type === 'offer' ? '#f0fff4' : '#fff5f5',
          boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
            <span style={{ fontWeight: 'bold', color: post.type === 'offer' ? '#2f855a' : '#c53030' }}>
              {post.type === 'offer' ? '🎁 OFFER' : '🆘 REQUEST'}
            </span>
            <span style={{ fontSize: '0.8rem', color: '#666' }}>{post.category}</span>
          </div>
          <p style={{ fontSize: '1.1rem', marginBottom: '15px' }}>{post.content}</p>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '10px' }}>
              {post.user_id !== session.user.id && (
                <button 
                  onClick={() => handleHelp(post.id)}
                  style={{ 
                    flex: 2,
                    padding: '10px', 
                    background: '#fff', 
                    border: '1px solid #ddd', 
                    borderRadius: '8px', 
                    cursor: 'pointer',
                    fontWeight: 'bold'
                  }}
                >
                  {post.type === 'offer' ? 'I’d like this!' : 'I can help with this!'}
                </button>
              )}
              {post.user_id !== session.user.id && (
                <button 
                  onClick={() => handleSendKindness(post.id, post.user_id)}
                  aria-label={`Send kindness to author of post ${post.id}`}
                  style={{ 
                    flex: 1,
                    padding: '10px', 
                    background: '#fff', 
                    border: '1px solid #FFD700', 
                    borderRadius: '8px', 
                    cursor: 'pointer',
                    fontWeight: 'bold'
                  }}
                >
                  Send Kindness
                </button>
              )}
            </div>
            {post.user_id !== session.user.id && (
              <button 
                onClick={() => handleReport(post.id)}
                aria-label={`Report post ${post.id}`}
                style={{ 
                  width: '100%',
                  padding: '10px', 
                  background: '#fff', 
                  border: '1px solid #ddd', 
                  borderRadius: '8px', 
                  cursor: 'pointer',
                  color: '#666',
                  fontSize: '0.9rem'
                }}
              >
                Report
              </button>
            )}
          </div>
          {post.user_id === session.user.id && (
            <span style={{ fontSize: '0.8rem', color: '#999', fontStyle: 'italic' }}>This is your post</span>
          )}
          {post.user_id !== session.user.id && (
            <Link to={`/user/${post.user_id}`} style={{ fontSize: '0.8rem', color: '#4CAF50', textDecoration: 'none' }}>
              View Author Profile
            </Link>
          )}
        </article>
      ))}
    </div>
  );
}

function KindnessChain({ session }) {
  const [chainCount, setChainCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchChainLength = async () => {
      // Query used to calculate chain length
      const { count, error } = await supabase
        .from('kindness_links')
        .select('*', { count: 'exact', head: true })
        .or(`from_user.eq.${session.user.id},to_user.eq.${session.user.id}`);

      if (error) console.error(error);
      else setChainCount(count || 0);
      setLoading(false);
    };

    fetchChainLength();
  }, [session]);

  return (
    <div style={{ padding: '20px', textAlign: 'center' }}>
      <h2>Your Kindness Chain ⛓️✨</h2>
      {loading ? (
        <p>Loading your impact...</p>
      ) : (
        <div style={{ fontSize: '1.2rem', padding: '20px', background: '#f9f9f9', borderRadius: '12px' }}>
          <p style={{ fontWeight: 'bold', margin: '0' }}>{chainCount} connections made</p>
          <p style={{ color: '#666', fontSize: '0.9rem', marginTop: '10px' }}>
            Every connection strengthens our community!
          </p>
        </div>
      )}
    </div>
  );
}

export default App;