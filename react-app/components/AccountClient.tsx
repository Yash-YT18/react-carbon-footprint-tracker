"use client";
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function AccountClient() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function refreshUser() {
    const { data } = await supabase.auth.getUser();
    setUserEmail(data.user?.email ?? null);
  }

  useEffect(() => { refreshUser(); }, []);

  const signIn = async () => {
    try {
      setLoading(true);
      setMessage(null);
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await refreshUser();
      setMessage('Signed in');
    } catch (e: any) {
      setMessage(e?.message || 'Login failed');
    } finally { setLoading(false); }
  };

  const signUp = async () => {
    try {
      setLoading(true);
      setMessage(null);
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      await refreshUser();
      setMessage('Account created. Check your email for verification if required.');
    } catch (e: any) {
      setMessage(e?.message || 'Signup failed');
    } finally { setLoading(false); }
  };

  const changePassword = async () => {
    try {
      setLoading(true);
      setMessage(null);
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setMessage('Password updated');
      setNewPassword('');
    } catch (e: any) {
      setMessage(e?.message || 'Password update failed');
    } finally { setLoading(false); }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    await refreshUser();
  };

  return (
    <div className="container">
      <h2>👤 Account</h2>
      {message && <p className="muted">{message}</p>}

      {!userEmail && (
        <div className="card" style={{ maxWidth: 560 }}>
          <h3>🔐 Sign In</h3>
          <label>Email</label>
          <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" />
          <label>Password</label>
          <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" />
          <div className="spacer" />
          <div style={{ display:'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn" disabled={loading} onClick={signIn}>Login</button>
            <button className="btn btn-outline" disabled={loading} onClick={signUp}>Create Account</button>
          </div>
        </div>
      )}

      {userEmail && (
        <div className="card" style={{ maxWidth: 560 }}>
          <h3>📊 Account Details</h3>
          <p className="muted">Signed in as: <strong>{userEmail}</strong></p>
          <label>New Password</label>
          <input type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="New password" />
          <div className="spacer" />
          <div style={{ display:'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn" disabled={loading || !newPassword} onClick={changePassword}>Change Password</button>
            <button className="btn btn-outline" onClick={logout}>Logout</button>
          </div>
        </div>
      )}
    </div>
  );
}