import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import PostForm from './components/PostForm';
import AdminDashboard from './pages/AdminDashboard';
import GlobalKindnessCounter from './components/GlobalKindnessCounter';
import PublicProfile from './pages/PublicProfile';

function App() {
  const [session, setSession] = useState(null);
  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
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
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  return (
    <Router>
      <div className="container">
        <header className="header">
          <Link to="/" className="header-title">KindConnect Hub</Link>
          <nav className="nav-links">
            {session && (
              <>
                <Link to="/" className="nav-link">Home</Link>
                <Link to="/browse" className="nav-link">Browse</Link>
                <Link to="/post" className="nav-link">Post</Link>
                <Link to="/chain" className="nav-link">Chain</Link>
                <Link to="/profile" className="nav-link">Profile</Link>
                <button className="button-secondary" style={{ padding: '6px 12px', fontSize: '0.9rem' }} onClick={() => supabase.auth.signOut()}>Sign Out</button>
              </>
            )}
          </nav>
        </header>

        <main>
          {!session ? (
            <Auth />
          ) : (
            <>
              {deferredPrompt && (
                <div className="card" style={{ textAlign: 'center', backgroundColor: 'var(--accent-light)', borderColor: 'var(--accent)' }}>
                  <p style={{ margin: '0 0 10px 0', fontWeight: '500' }}>Get the full experience on your home screen! 🌟</p>
                  <button onClick={handleInstallClick} className="button-primary">
                    Install KindConnect
                  </button>
                </div>
              )}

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
        </main>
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
    async function getProfile() {
      let { data } = await supabase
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

    getProfile();
  }, [session]);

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
    <div className="card">
      <h2>Complete Your Profile</h2>
      
      <div style={{ marginBottom: '15px' }}>
        <label htmlFor="full-name" style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Full Name</label>
        <input 
          id="full-name"
          placeholder="e.g. Jane Doe" 
          value={fullName} 
          onChange={e => setFullName(e.target.value)} 
        />
      </div>

      <div style={{ marginBottom: '15px' }}>
        <label htmlFor="zip-code" style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Your Zip Code</label>
        <input 
          id="zip-code"
          placeholder="e.g. 12345" 
          value={zip} 
          onChange={e => setZip(e.target.value)} 
        />
      </div>
      
      <fieldset style={{ border: 'none', padding: 0, margin: '0 0 20px 0' }}>
        <legend style={{ fontWeight: '600', marginBottom: '10px' }}>I am interested in helping with:</legend>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {categories.map(cat => (
            <button 
              key={cat} 
              type="button"
              onClick={() => toggleInterest(cat)}
              aria-pressed={interests.includes(cat)}
              className={interests.includes(cat) ? "button-primary" : "button-secondary"}
              style={{ padding: '6px 14px', borderRadius: '20px', fontSize: '0.9rem' }}
            >
              {cat}
            </button>
          ))}
        </div>
      </fieldset>

      <button onClick={updateProfile} disabled={loading} className="button-primary" style={{ width: '100%' }}>
        {loading ? 'Saving...' : 'Save Profile'}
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
    <div className="card" style={{ maxWidth: '400px', margin: '40px auto' }}>
      <h2 style={{ textAlign: 'center', marginBottom: '24px' }}>Welcome Back</h2>
      <div style={{ marginBottom: '15px' }}>
        <label htmlFor="auth-email" style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Email Address</label>
        <input
          id="auth-email"
          type="email"
          placeholder="your@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <div style={{ marginBottom: '20px' }}>
        <label htmlFor="auth-password" style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Password</label>
        <input
          id="auth-password"
          type="password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <button onClick={handleLogin} disabled={loading} className="button-primary">Login</button>
        <button onClick={handleSignup} disabled={loading} className="button-secondary">Sign Up</button>
      </div>
      {message && <p role="alert" style={{ textAlign: 'center', marginTop: '15px', color: 'var(--text-muted)', fontSize: '0.9rem' }}>{message}</p>}
    </div>
  );
}

function Home({ session }) {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '40px 20px' }}>
      <h2 style={{ fontSize: '2rem', marginBottom: '10px' }}>Hello, {session.user.email.split('@')[0]}! 👋</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>Ready to spread some kindness today? 🌈</p>
      <div style={{ marginTop: '30px', display: 'flex', justifyContent: 'center', gap: '15px' }}>
        <Link to="/post" className="button-primary" style={{ textDecoration: 'none' }}>Post Kindness</Link>
        <Link to="/browse" className="button-secondary" style={{ textDecoration: 'none' }}>Browse Needs</Link>
      </div>
    </div>
  );
}

function Browse({ session }) {
  const [posts, setPosts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedType, setSelectedType] = useState('');

  useEffect(() => {
    async function fetchPosts() {
      const { data } = await supabase
        .from('posts')
        .select('*')
        .eq('is_hidden', false)
        .order('created_at', { ascending: false });
      setPosts(data || []);
    }
    fetchPosts();

    // Subscribe to real-time changes
    const channel = supabase
      .channel('browse_posts')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, (payload) => {
        if (!payload.new.is_hidden) {
          setPosts(prev => [payload.new, ...prev]);
        }
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'posts' }, (payload) => {
        if (payload.new.is_hidden) {
          setPosts(prev => prev.filter(post => post.id !== payload.new.id));
        } else {
          setPosts(prev => prev.map(post => post.id === payload.new.id ? payload.new : post));
        }
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'posts' }, (payload) => {
        setPosts(prev => prev.filter(post => post.id !== payload.old.id));
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Filter posts based on search and filters
  const filteredPosts = posts.filter(post => {
    const matchesSearch = post.content.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !selectedCategory || post.category === selectedCategory;
    const matchesType = !selectedType || post.type === selectedType;
    return matchesSearch && matchesCategory && matchesType;
  });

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
      alert("Kindness sent! Your chain is growing. ⛓️✨");
    }
  }

  async function handleReport(postId) {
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

    alert("Thanks for helping keep the community positive.");

    const { count, error: countError } = await supabase
      .from('reports')
      .select('*', { count: 'exact', head: true })
      .eq('post_id', postId);

    if (!countError && count >= 3) {
      await supabase
        .from('posts')
        .update({ is_hidden: true })
        .eq('id', postId);
    }
  }

  return (
    <div style={{ marginTop: '20px' }}>
      <GlobalKindnessCounter />
      <h2 style={{ marginBottom: '24px' }}>Community Needs & Offers</h2>
      
      {/* Filter Section */}
      <div className="card" style={{ marginBottom: '20px', padding: '20px' }}>
        <h3 style={{ marginBottom: '15px', fontSize: '1.1rem' }}>🔍 Filter & Search</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', alignItems: 'center' }}>
          <div style={{ flex: '1', minWidth: '200px' }}>
            <label htmlFor="search" style={{ display: 'block', marginBottom: '5px', fontWeight: '600', fontSize: '0.9rem' }}>Search Posts</label>
            <input
              id="search"
              type="text"
              placeholder="Search by content..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>
          <div>
            <label htmlFor="category-filter" style={{ display: 'block', marginBottom: '5px', fontWeight: '600', fontSize: '0.9rem' }}>Category</label>
            <select
              id="category-filter"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              <option value="General">General</option>
              <option value="Animal Care">Animal Care</option>
              <option value="Elderly Support">Elderly Support</option>
              <option value="Food">Food / Groceries</option>
              <option value="Environment">Environment</option>
              <option value="Tech Help">Tech Help</option>
            </select>
          </div>
          <div>
            <label htmlFor="type-filter" style={{ display: 'block', marginBottom: '5px', fontWeight: '600', fontSize: '0.9rem' }}>Type</label>
            <select
              id="type-filter"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
            >
              <option value="">All Types</option>
              <option value="offer">Offers</option>
              <option value="request">Requests</option>
            </select>
          </div>
          {(searchTerm || selectedCategory || selectedType) && (
            <button 
              onClick={() => { setSearchTerm(''); setSelectedCategory(''); setSelectedType(''); }}
              className="button-secondary"
              style={{ alignSelf: 'flex-end' }}
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>
      
      {filteredPosts.length === 0 && posts.length > 0 && (
        <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No posts match your filters. Try adjusting them!</p>
      )}
      {posts.length === 0 && <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Looking for kindness... check back soon!</p>}
      {filteredPosts.map((post) => (
        <article key={post.id} className="card" style={{ 
          borderLeft: `4px solid ${post.type === 'offer' ? 'var(--primary)' : '#ef4444'}`
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', alignItems: 'center' }}>
            <span style={{ 
              fontWeight: '700', 
              fontSize: '0.75rem', 
              color: post.type === 'offer' ? 'var(--primary)' : '#ef4444',
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              {post.type === 'offer' ? '🎁 Offer' : '🆘 Request'}
            </span>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: '500' }}>{post.category}</span>
          </div>
          <p style={{ fontSize: '1.1rem', marginBottom: '20px', lineHeight: '1.6' }}>{post.content}</p>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', gap: '12px' }}>
              {post.user_id !== session.user.id && (
                <button 
                  onClick={() => handleHelp(post.id)}
                  className="button-primary"
                  style={{ flex: 2 }}
                >
                  {post.type === 'offer' ? 'I’d like this' : 'I can help'}
                </button>
              )}
              {post.user_id !== session.user.id && (
                <button 
                  onClick={() => handleSendKindness(post.id, post.user_id)}
                  className="button-secondary"
                  style={{ flex: 1, borderColor: 'var(--accent)', color: 'var(--accent)' }}
                >
                  ✨ Kindness
                </button>
              )}
            </div>
            {post.user_id !== session.user.id && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                <Link to={`/user/${post.user_id}`} className="nav-link" style={{ fontSize: '0.85rem' }}>
                  View Author Profile
                </Link>
                <button 
                  onClick={() => handleReport(post.id)}
                  style={{ 
                    background: 'none', 
                    border: 'none', 
                    color: '#ef4444', 
                    fontSize: '0.85rem', 
                    cursor: 'pointer',
                    fontWeight: '500'
                  }}
                >
                  Report
                </button>
              </div>
            )}
          </div>
          {post.user_id === session.user.id && (
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>This is your post</span>
          )}
        </article>
      ))}
    </div>
  );
}

function KindnessChain({ session }) {
  const [chainCount, setChainCount] = useState(0);
  const [animatedCount, setAnimatedCount] = useState(0);
  const [recentLinks, setRecentLinks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Achievement levels
  const achievements = [
    { level: 1, name: 'First Step', icon: '👶' },
    { level: 5, name: 'Kind Helper', icon: '🤝' },
    { level: 10, name: 'Community Builder', icon: '🌟' },
    { level: 25, name: 'Chain Master', icon: '⛓️' },
    { level: 50, name: 'Kindness Champion', icon: '🏆' },
    { level: 100, name: 'Legend', icon: '👑' }
  ];

  const currentAchievement = achievements.filter(a => chainCount >= a.level).pop();

  // Animate counter
  useEffect(() => {
    if (animatedCount !== chainCount) {
      const increment = chainCount > animatedCount ? 1 : -1;
      const timer = setTimeout(() => {
        setAnimatedCount(prev => prev + increment);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [animatedCount, chainCount]);

  useEffect(() => {
    const fetchChainData = async () => {
      // Fetch count
      const { count, error: countError } = await supabase
        .from('kindness_links')
        .select('*', { count: 'exact', head: true })
        .or(`from_user.eq.${session.user.id},to_user.eq.${session.user.id}`);

      if (countError) console.error(countError);
      else setChainCount(count || 0);

      // Fetch recent links with post details
      const { data: linksData, error: linksError } = await supabase
        .from('kindness_links')
        .select(`
          id,
          created_at,
          posts!inner(content, type, category)
        `)
        .or(`from_user.eq.${session.user.id},to_user.eq.${session.user.id}`)
        .order('created_at', { ascending: false })
        .limit(5);

      if (linksError) console.error(linksError);
      else setRecentLinks(linksData || []);

      setLoading(false);
    };

    fetchChainData();

    // Subscribe to real-time changes
    const channel = supabase
      .channel('user_kindness_chain')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'kindness_links' }, (payload) => {
        if (payload.new.from_user === session.user.id || payload.new.to_user === session.user.id) {
          setChainCount(prev => prev + 1);
          // Refresh recent links
          fetchChainData();
        }
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'kindness_links' }, (payload) => {
        if (payload.old.from_user === session.user.id || payload.old.to_user === session.user.id) {
          setChainCount(prev => prev - 1);
          // Refresh recent links
          fetchChainData();
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session]);

  const getMotivationalMessage = () => {
    if (chainCount === 0) return "Start your kindness journey today! 🌱";
    if (chainCount < 5) return "Every link makes a difference! 💫";
    if (chainCount < 10) return "You're building something beautiful! ✨";
    if (chainCount < 25) return "Your kindness is inspiring others! 🌈";
    if (chainCount < 50) return "You're a true community hero! 🦸";
    return "Legendary kindness champion! 👑";
  };

  return (
    <div className="container" style={{ padding: '0' }}>
      <h2 style={{ textAlign: 'center', marginBottom: '24px' }}>Your Impact</h2>
      {loading ? (
        <p style={{ textAlign: 'center' }}>Loading your impact...</p>
      ) : chainCount === 0 ? (
        /* Special onboarding for new users */
        <div style={{ textAlign: 'center' }}>
          {/* Hero Section */}
          <div className="card" style={{ 
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
            color: 'white', 
            marginBottom: '20px',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ 
              position: 'absolute', 
              top: '-50%', 
              left: '-50%', 
              width: '200%', 
              height: '200%', 
              background: 'radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%)',
              animation: 'pulse 3s ease-in-out infinite'
            }}></div>
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div style={{ fontSize: '4rem', marginBottom: '15px' }}>🌟</div>
              <h3 style={{ margin: '0 0 10px 0', fontSize: '1.8rem' }}>Begin Your Kindness Adventure!</h3>
              <p style={{ margin: '0', fontSize: '1.1rem', opacity: 0.9 }}>
                Every act of kindness creates ripples that touch countless lives
              </p>
            </div>
          </div>

          {/* Quick Start Actions */}
          <div className="card" style={{ marginBottom: '20px' }}>
            <h4 style={{ marginBottom: '15px', color: 'var(--primary)' }}>🚀 Get Started</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <Link to="/post" className="button-primary" style={{ textDecoration: 'none', textAlign: 'center' }}>
                🎁 Share Your First Kindness
              </Link>
              <Link to="/browse" className="button-secondary" style={{ textDecoration: 'none', textAlign: 'center' }}>
                🔍 Discover Community Needs
              </Link>
            </div>
          </div>

          {/* Achievement Preview */}
          <div className="card" style={{ marginBottom: '20px' }}>
            <h4 style={{ marginBottom: '15px' }}>🏆 What You'll Unlock</h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px' }}>
              {achievements.slice(0, 3).map((achievement) => (
                <div key={achievement.level} style={{ 
                  textAlign: 'center', 
                  padding: '12px', 
                  background: 'var(--bg-secondary)', 
                  borderRadius: '8px',
                  opacity: 0.7
                }}>
                  <div style={{ fontSize: '1.5rem', marginBottom: '5px' }}>{achievement.icon}</div>
                  <div style={{ fontSize: '0.8rem', fontWeight: '600' }}>{achievement.name}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Level {achievement.level}</div>
                </div>
              ))}
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '10px' }}>
              And many more achievements await your kindness journey! ✨
            </p>
          </div>

          {/* Inspirational Quote */}
          <div className="card" style={{ background: 'linear-gradient(135deg, var(--accent-light), var(--primary-light))', border: 'none' }}>
            <blockquote style={{ 
              margin: 0, 
              fontSize: '1.1rem', 
              fontStyle: 'italic', 
              textAlign: 'center',
              position: 'relative'
            }}>
              <span style={{ fontSize: '2rem', position: 'absolute', left: '-10px', top: '-5px' }}>❝</span>
              The best way to find yourself is to lose yourself in the service of others.
              <span style={{ fontSize: '2rem', position: 'absolute', right: '-10px', bottom: '-15px' }}>❞</span>
            </blockquote>
            <cite style={{ display: 'block', marginTop: '10px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              — Mahatma Gandhi
            </cite>
          </div>
        </div>
      ) : (
        <>
          {/* Achievement Badge */}
          {currentAchievement && (
            <div className="card" style={{ textAlign: 'center', marginBottom: '20px', background: 'linear-gradient(135deg, var(--accent-light), var(--primary-light))' }}>
              <div style={{ fontSize: '3rem', marginBottom: '10px' }}>{currentAchievement.icon}</div>
              <h3 style={{ margin: '0 0 5px 0', color: 'var(--primary)' }}>{currentAchievement.name}</h3>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--text-muted)' }}>Level {currentAchievement.level} unlocked!</p>
            </div>
          )}

          {/* Animated Counter */}
          <div className="chain-display" style={{ marginBottom: '20px' }}>
            <div style={{ fontSize: '3rem', fontWeight: '800', color: 'var(--accent)', marginBottom: '8px', transition: 'all 0.3s ease' }}>
              {animatedCount.toLocaleString()}
            </div>
            <div style={{ fontWeight: '600', fontSize: '1.1rem', marginBottom: '8px' }}>Community Connections Made</div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', margin: '0', fontStyle: 'italic' }}>
              {getMotivationalMessage()}
            </p>
          </div>

          {/* Progress to Next Achievement */}
          {currentAchievement && achievements[achievements.indexOf(currentAchievement) + 1] && (
            <div className="card" style={{ marginBottom: '20px' }}>
              <h4 style={{ marginBottom: '10px' }}>Next Achievement</h4>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '1.5rem' }}>{achievements[achievements.indexOf(currentAchievement) + 1].icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '5px' }}>
                    <span>{achievements[achievements.indexOf(currentAchievement) + 1].name}</span>
                    <span>{chainCount}/{achievements[achievements.indexOf(currentAchievement) + 1].level}</span>
                  </div>
                  <div style={{ width: '100%', height: '8px', background: 'var(--bg-secondary)', borderRadius: '4px' }}>
                    <div 
                      style={{ 
                        width: `${(chainCount / achievements[achievements.indexOf(currentAchievement) + 1].level) * 100}%`, 
                        height: '100%', 
                        background: 'var(--accent)', 
                        borderRadius: '4px',
                        transition: 'width 0.5s ease'
                      }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Recent Activity */}
          {recentLinks.length > 0 && (
            <div className="card">
              <h4 style={{ marginBottom: '15px' }}>Recent Kindness Links</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {recentLinks.map((link) => (
                  <div key={link.id} style={{ 
                    padding: '12px', 
                    background: 'var(--bg-secondary)', 
                    borderRadius: '8px',
                    borderLeft: '3px solid var(--accent)'
                  }}>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '5px' }}>
                      {new Date(link.created_at).toLocaleDateString()}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.95rem' }}>
                      Connected with: <strong>{link.posts.type === 'offer' ? '🎁' : '🆘'} {link.posts.content.substring(0, 50)}...</strong>
                    </p>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{link.posts.category}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default App;
