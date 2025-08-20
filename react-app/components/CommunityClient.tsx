"use client";
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

type Challenge = {
  id?: string;
  owner_id?: string | null;
  name: string;
  description?: string;
  target?: number;
  start_date?: string;
  end_date?: string;
  category?: 'challenge' | 'event';
  created_at?: string;
};

type Post = {
  id?: string;
  author?: string | null; // email or username if available
  title: string;
  content: string;
  created_at?: string;
};

const LS_CHALLENGES = 'ct_challenges';
const LS_POSTS = 'ct_posts';

function readLS<T>(key: string, fallback: T): T {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as T : fallback; } catch { return fallback; }
}
function writeLS<T>(key: string, val: T) { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }

export default function CommunityClient() {
  // Challenges state
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [filter, setFilter] = useState<'all'|'challenge'|'event'>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [chForm, setChForm] = useState<Challenge>({ name: '', description: '', target: 0, start_date: '', end_date: '', category: 'challenge' });
  // Posts state
  const [posts, setPosts] = useState<Post[]>([]);
  const [postOpen, setPostOpen] = useState(false);
  const [postForm, setPostForm] = useState<Post>({ title: '', content: '' });

  const filteredChallenges = useMemo(() => challenges.filter(c => filter === 'all' ? true : (c.category||'challenge') === filter), [challenges, filter]);

  async function loadChallenges() {
    // Try Supabase first
    try {
      const { data, error } = await supabase
        .from('challenges')
        .select('id, creator_id, name, description, target, start_date, end_date, created_at')
        .order('created_at', { ascending: false })
        .limit(100);
      if (!error && data) {
        setChallenges(data.map((d: any) => ({
          id: d.id,
          owner_id: d.creator_id,
          name: d.name,
          description: d.description,
          target: d.target,
          start_date: d.start_date,
          end_date: d.end_date,
          category: 'challenge',
          created_at: d.created_at,
        })));
        return;
      }
    } catch {}
    // Fallback: localStorage
    setChallenges(readLS<Challenge[]>(LS_CHALLENGES, []));
  }

  async function createChallenge() {
    const payload: Challenge = { ...chForm, created_at: new Date().toISOString() };
    // Try Supabase insert
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const owner = session?.user?.id || null;
      const { error } = await supabase.from('challenges').insert({
        name: payload.name,
        description: payload.description,
        target: payload.target,
        start_date: payload.start_date,
        end_date: payload.end_date,
        creator_id: owner,
      });
      if (!error) { await loadChallenges(); setCreateOpen(false); return; }
    } catch {}
    // Fallback local
    const list = readLS<Challenge[]>(LS_CHALLENGES, []);
    list.unshift({ ...payload, id: crypto.randomUUID() });
    writeLS(LS_CHALLENGES, list);
    setChallenges(list);
    setCreateOpen(false);
  }

  async function loadPosts() {
    // No guaranteed table; use localStorage first
    setPosts(readLS<Post[]>(LS_POSTS, []));
  }

  function createPost() {
    const payload: Post = { ...postForm, created_at: new Date().toISOString() };
    const list = readLS<Post[]>(LS_POSTS, []);
    list.unshift({ ...payload, id: crypto.randomUUID() });
    writeLS(LS_POSTS, list);
    setPosts(list);
    setPostOpen(false);
    setPostForm({ title: '', content: '' });
  }

  useEffect(() => { loadChallenges(); loadPosts(); }, []);

  return (
    <div className="container">
      <h2>🌍 Events & Challenges</h2>
      <p className="muted">Join or create challenges, share progress, and keep everyone motivated.</p>

      <div className="card">
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8, flexWrap:'wrap' }}>
          <h3 style={{ margin:0 }}>🏆 Events & Challenges</h3>
          <div style={{ display:'flex', gap:8, alignItems:'center' }}>
            <button className="btn btn-outline" onClick={loadChallenges}>Refresh</button>
            <button className="btn" onClick={() => setCreateOpen(v=>!v)}>{createOpen? 'Close' : 'Create'}</button>
          </div>
        </div>

        {createOpen && (
          <div className="card" style={{ marginTop:12 }}>
            <h4 style={{ margin: '0 0 6px' }}>✨ Create a Challenge</h4>
            <label>Name</label>
            <input value={chForm.name} onChange={e=>setChForm({ ...chForm, name: e.target.value })} placeholder="e.g., Bike to Work Week" />
            <label>Description</label>
            <textarea rows={3} value={chForm.description} onChange={e=>setChForm({ ...chForm, description: e.target.value })} placeholder="What is this challenge about?" />
            <label>Target CO₂ reduction (kg)</label>
            <input type="number" value={chForm.target||0} onChange={e=>setChForm({ ...chForm, target: Number(e.target.value||0) })} placeholder="100" />
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))', gap:8 }}>
              <div>
                <label>Start date</label>
                <input type="date" value={chForm.start_date||''} onChange={e=>setChForm({ ...chForm, start_date: e.target.value })} />
              </div>
              <div>
                <label>End date</label>
                <input type="date" value={chForm.end_date||''} onChange={e=>setChForm({ ...chForm, end_date: e.target.value })} />
              </div>
              <div>
                <label>Category</label>
                <select value={chForm.category} onChange={e=>setChForm({ ...chForm, category: e.target.value as any })}>
                  <option value="challenge">Challenge</option>
                  <option value="event">Event</option>
                </select>
              </div>
            </div>
            <div className="spacer" />
            <button className="btn" onClick={createChallenge} disabled={!chForm.name.trim()}>Create</button>
          </div>
        )}

        <div className="spacer" />

        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8, flexWrap:'wrap' }}>
          <h4 style={{ margin:'0 0 6px' }}>📋 Browse</h4>
          <div style={{ display:'flex', gap:8, alignItems:'center' }}>
            <label className="sr-only">Type</label>
            <select value={filter} onChange={e=>setFilter(e.target.value as any)}>
              <option value="all">All</option>
              <option value="challenge">Challenges</option>
              <option value="event">Events</option>
            </select>
          </div>
        </div>
        <div className="stack" aria-live="polite">
          {filteredChallenges.map(ch => (
            <div key={ch.id || ch.name} className="card">
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8, flexWrap:'wrap' }}>
                <div>
                  <div style={{ fontWeight:800 }}>{ch.name}</div>
                  <div className="muted" style={{ fontSize:12 }}>{ch.category || 'challenge'} • target: {ch.target || 0} kg</div>
                </div>
                <div className="muted" style={{ fontSize:12 }}>{(ch.start_date||'').toString()} → {(ch.end_date||'').toString()}</div>
              </div>
              {ch.description && <p style={{ marginTop:6 }}>{ch.description}</p>}
            </div>
          ))}
          {filteredChallenges.length === 0 && <div className="muted">No challenges yet.</div>}
        </div>
      </div>

      <div className="card">
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8, flexWrap:'wrap' }}>
          <h4 style={{ margin:'0 0 6px' }}>💬 Recent Posts</h4>
          <div style={{ display:'flex', gap:8 }}>
            <button className="btn btn-outline" onClick={loadPosts}>Refresh</button>
            <button className="btn" onClick={() => setPostOpen(v=>!v)}>{postOpen? 'Close' : 'Create Post'}</button>
          </div>
        </div>

        {postOpen && (
          <div className="card" style={{ marginTop:12 }}>
            <h4 style={{ margin:'0 0 6px' }}>✍️ Create Post</h4>
            <label>Title</label>
            <input value={postForm.title} onChange={e=>setPostForm({ ...postForm, title: e.target.value })} placeholder="Quick title (e.g., Switched to biking!)" />
            <label>Content</label>
            <textarea rows={3} value={postForm.content} onChange={e=>setPostForm({ ...postForm, content: e.target.value })} placeholder="Write something helpful or share your progress..." />
            <div className="spacer" />
            <button className="btn" onClick={createPost} disabled={!postForm.title.trim() || !postForm.content.trim()}>Post</button>
          </div>
        )}

        <div className="stack" aria-live="polite" style={{ marginTop:12 }}>
          {posts.map(p => (
            <div key={p.id || p.title} className="card">
              <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8, flexWrap:'wrap' }}>
                <div style={{ fontWeight:800 }}>{p.title}</div>
                <div className="muted" style={{ fontSize:12 }}>{new Date(p.created_at || Date.now()).toLocaleString()}</div>
              </div>
              <p style={{ marginTop:6 }}>{p.content}</p>
            </div>
          ))}
          {posts.length === 0 && <div className="muted">No posts yet.</div>}
        </div>
      </div>
    </div>
  );
}