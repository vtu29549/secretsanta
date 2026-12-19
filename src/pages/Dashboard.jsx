import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { api } from '../lib/api.js';
import { EmptyIllustration } from '../components/Illustration.jsx';

const emptyForm = { groupName: '', budget: '', exchangeDate: '', description: '' };

export default function Dashboard() {
  const { user, getToken, isConfigured } = useAuth();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const load = async () => {
    if (!isConfigured) { setLoading(false); return; }
    setLoading(true);
    setError('');
    try {
      const token = await getToken();
      const data = await api.listGroups(token);
      setGroups(data.groups || []);
    } catch (err) {
      setError(err.message || 'Could not load your groups.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const createGroup = async (e) => {
    e.preventDefault();
    setCreateError('');
    if (!form.groupName.trim()) return setCreateError('Please give your group a name.');
    if (!form.budget || Number(form.budget) <= 0) return setCreateError('Please enter a valid budget.');
    if (!form.exchangeDate) return setCreateError('Please choose an exchange date.');
    setCreating(true);
    try {
      const token = await getToken();
      await api.createGroup(token, {
        groupName: form.groupName.trim(),
        budget: Number(form.budget),
        exchangeDate: form.exchangeDate,
        description: form.description.trim()
      });
      setShowCreate(false);
      setForm(emptyForm);
      await load();
    } catch (err) {
      setCreateError(err.message || 'Could not create the group.');
    } finally {
      setCreating(false);
    }
  };

  const total = groups.length;
  const drawn = groups.filter(g => g.drawStatus === 'DRAWN').length;
  const pending = groups.filter(g => g.drawStatus !== 'DRAWN').length;

  return (
    <div className="app-page">
      <div className="container">
        <div className="page-header">
          <div>
            <p className="eyebrow">Your space</p>
            <h1>Welcome{user?.name ? `, ${user.name.split(' ')[0]}` : ''} 👋</h1>
            <p className="page-sub">Create a group, invite your people, and keep your Christmas gift exchange beautifully organised.</p>
          </div>
          <div className="page-header-actions">
            <Link to="/join" className="btn btn-secondary">Join with a code</Link>
            <button className="btn btn-primary" onClick={() => setShowCreate(true)} disabled={!isConfigured}>Create a group</button>
          </div>
        </div>

        {!isConfigured && (
          <div className="form-note">
            <strong>AWS setup needed.</strong> Add your Cognito and API values to <code>.env.local</code> to create and manage real groups. The UI is ready — see the README for exact setup steps.
          </div>
        )}

        {error && <div className="form-error">{error}</div>}

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Your groups</div>
            <div className="stat-value">{total}</div>
            <div className="stat-note">Groups you're part of</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Draw completed</div>
            <div className="stat-value green">{drawn}</div>
            <div className="stat-note">Matches are ready</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Waiting for draw</div>
            <div className="stat-value gold">{pending}</div>
            <div className="stat-note">Still being planned</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">The vibe</div>
            <div className="stat-value red" style={{ fontSize: '1.5rem' }}>Festive</div>
            <div className="stat-note">A little magic goes a long way</div>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2>Your gift exchange groups</h2>
              <p>Open a group to manage participants, wishlists, and the Secret Santa draw.</p>
            </div>
          </div>
          <div className="panel-body">
            {loading ? (
              <div className="page-loading"><div className="spinner" /><p>Loading your groups...</p></div>
            ) : groups.length === 0 ? (
              <div className="empty-state">
                <div className="empty-illo"><EmptyIllustration /></div>
                <h3>No groups yet</h3>
                <p>Start a new Secret Santa group for your friends or family, or join one with an invite code.</p>
                <div className="empty-actions">
                  <button className="btn btn-primary" onClick={() => setShowCreate(true)} disabled={!isConfigured}>Create a group</button>
                  <Link to="/join" className="btn btn-secondary">Join a group</Link>
                </div>
              </div>
            ) : (
              <div className="group-grid">
                {groups.map((g) => (
                  <Link to={`/groups/${g.groupId}`} key={g.groupId} className="group-card">
                    <div className="group-card-top">
                      <h3>{g.groupName}</h3>
                      <span className={`badge ${g.drawStatus === 'DRAWN' ? 'badge-green' : 'badge-gold'}`}>
                        {g.drawStatus === 'DRAWN' ? 'Draw done' : 'Planning'}
                      </span>
                    </div>
                    <div className="group-meta">
                      <div className="meta-row"><span className="meta-label">Budget</span><span className="meta-value">₹{Number(g.budget).toLocaleString('en-IN')}</span></div>
                      <div className="meta-row"><span className="meta-label">Exchange</span><span className="meta-value">{formatDate(g.exchangeDate)}</span></div>
                      <div className="meta-row"><span className="meta-label">People</span><span className="meta-value">{g.participantCount || 0} participant{Number(g.participantCount) === 1 ? '' : 's'}</span></div>
                      <div className="meta-row"><span className="meta-label">Your role</span><span className="meta-value">{g.role === 'organiser' ? 'Organiser' : 'Member'}</span></div>
                    </div>
                    <div className="group-card-actions">
                      <span className="btn btn-ghost btn-sm">Open group →</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showCreate && (
        <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && setShowCreate(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-label="Create a group">
            <div className="modal-header">
              <div>
                <h2>Create a Secret Santa group</h2>
                <p>Set the basics now. You can add participants and rules after creating it.</p>
              </div>
              <button className="modal-close" onClick={() => setShowCreate(false)} aria-label="Close">×</button>
            </div>
            <form onSubmit={createGroup}>
              <div className="modal-body">
                {createError && <div className="form-error">{createError}</div>}
                <div className="form-group">
                  <label className="form-label" htmlFor="groupName">Group name</label>
                  <input className="input" id="groupName" name="groupName" value={form.groupName} onChange={onChange} placeholder="e.g., Family Christmas 2026" required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" htmlFor="budget">Gift budget (INR)</label>
                    <input className="input" id="budget" name="budget" type="number" min="1" step="1" value={form.budget} onChange={onChange} placeholder="e.g., 1500" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="exchangeDate">Exchange date</label>
                    <input className="input" id="exchangeDate" name="exchangeDate" type="date" value={form.exchangeDate} onChange={onChange} required />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="description">A little note <span className="optional">(optional)</span></label>
                  <textarea className="textarea" id="description" name="description" value={form.description} onChange={onChange} placeholder="Add any details for your group, like when you'll meet or how to exchange gifts." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={creating}>{creating ? 'Creating...' : 'Create group'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
