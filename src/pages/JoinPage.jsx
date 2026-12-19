import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { api } from '../lib/api.js';

export default function JoinPage() {
  const { user, getToken, isConfigured } = useAuth();
  const navigate = useNavigate();
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    if (!user) {
      navigate('/login', { state: { from: '/join' } });
      return;
    }
    if (!isConfigured) return setError('AWS is not configured yet. Add your API details to .env.local first.');
    if (!inviteCode.trim()) return setError('Please enter an invite code.');
    setLoading(true);
    try {
      const token = await getToken();
      const data = await api.joinGroup(token, { inviteCode: inviteCode.trim().toUpperCase() });
      setSuccess('You have joined the group! Taking you there...');
      setTimeout(() => navigate(`/groups/${data.groupId}`), 700);
    } catch (err) {
      setError(err.message || 'Could not join the group. Please check the code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-page">
      <div className="container" style={{ maxWidth: 760 }}>
        <div className="page-header" style={{ marginBottom: 24 }}>
          <div>
            <p className="eyebrow">Join a group</p>
            <h1>Got an invite code?</h1>
            <p className="page-sub">Enter the code your organiser shared and we’ll add you to the group.</p>
          </div>
        </div>

        <div className="panel">
          <div className="panel-body">
            {error && <div className="form-error">{error}</div>}
            {success && <div className="form-success">{success}</div>}
            {!user && (
              <div className="form-note">
                You’ll need to <Link to="/login" state={{ from: '/join' }} style={{ color: 'var(--red)', fontWeight: 700, textDecoration: 'underline' }}>log in</Link> or <Link to="/register" style={{ color: 'var(--red)', fontWeight: 700, textDecoration: 'underline' }}>create an account</Link> before joining a group.
              </div>
            )}
            <form onSubmit={submit} style={{ maxWidth: 480 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="inviteCode">Invite code</label>
                <input
                  className="input"
                  id="inviteCode"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="e.g. SANTA-7K4M"
                  style={{ textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 600 }}
                  autoComplete="off"
                />
                <p className="form-hint">The code looks something like <strong>SANTA-7K4M</strong>.</p>
              </div>
              <div className="inline-actions">
                <button className="btn btn-primary" type="submit" disabled={loading}>
                  {loading ? 'Joining...' : 'Join group'}
                </button>
                <Link to={user ? '/dashboard' : '/'} className="btn btn-ghost">Back</Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
