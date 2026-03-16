import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';

export default function GlobalKindnessCounter() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    async function fetchGlobalCount() {
      // Supabase query to count all records in kindness_links
      const { count: totalCount } = await supabase
        .from('kindness_links')
        .select('id', { count: 'exact', head: true });

      setCount(totalCount || 0);
    }

    fetchGlobalCount();

    // Subscribe to real-time changes
    const channel = supabase
      .channel('global_kindness_counter')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'kindness_links' }, () => {
        setCount(prev => prev + 1);
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'kindness_links' }, () => {
        setCount(prev => prev - 1);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div style={{ 
      background: '#fff', 
      border: '1px solid #FFD700', 
      borderRadius: '12px', 
      padding: '15px', 
      textAlign: 'center',
      marginBottom: '20px',
      boxShadow: '0 4px 6px rgba(0,0,0,0.05)'
    }}>
      <h3 style={{ margin: '0 0 5px 0', fontSize: '1.2rem' }}>🌍 Global Kindness Chain</h3>
      <p style={{ margin: 0, fontWeight: 'bold', fontSize: '1.1rem', color: '#b7791f' }}>
        {count.toLocaleString()} links and growing! ✨
      </p>
    </div>
  );
}
