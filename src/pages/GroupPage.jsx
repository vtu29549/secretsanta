import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { api } from '../lib/api.js';

export default function GroupPage() {
  const { groupId } = useParams();
  const { user, getToken } = useAuth();
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // forms
  const [participantEmail, setParticipantEmail] = useState('');
  const [participantName, setParticipantName] = useState('');
  const [rA, setRA] = useState('');
  const [rB, setRB] = useState('');
  const [wishlist, setWishlist] = useState({ giftIdeas: '', preferences: '', notes: '' });
  const [savingWishlist, setSavingWishlist] = useState(false);
  const [busy, setBusy] = useState('');
  const [assignment, setAssignment] = useState(null);
  const [reveal, setReveal] = useState(false);
  const [loadingAssignment, setLoadingAssignment] = useState(false);

  const isOrganiser = group?.role === 'organiser';
  const me = group?.me;

  const load = async (quiet = false) => {
    if (!quiet) setLoading(true);
    setError('');
    try {
      const token = await getToken();
      const data = await api.getGroup(token, groupId);
      setGroup(data.group);
      if (data.myWishlist) {
        setWishlist({
          giftIdeas: data.myWishlist.giftIdeas || '',
          preferences: data.myWishlist.preferences || '',
          notes: data.myWishlist.notes || ''
        });
      }
    } catch (err) {
      setError(err.message || 'Could not load this group.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [groupId]); // eslint-disable-line

  const run = async (label, fn, successMsg) => {
    setBusy(label); setError(''); setNotice('');
    try {
      const token = await getToken();
      await fn(token);
      if (successMsg) setNotice(successMsg);
      await load(true);
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setBusy('');
    }
  };

  const addParticipant = async (e) => {
    e.preventDefault();
    if (!participantEmail.trim()) return;
    await run('add', (t) => api.addParticipant(t, groupId, { email: participantEmail.trim(), name: participantName.trim() }), 'Participant added.');
    setParticipantEmail(''); setParticipantName('');
  };

  const addRestriction = async (e) => {
    e.preventDefault();
    if (!rA || !rB) return setError('Please select two participants.');
    if (rA === rB) return setError('Please choose two different people.');
    await run('restrict', (t) => api.addRestriction(t, groupId, { participantA: rA, participantB: rB }), 'Restricted pair added.');
    setRA(''); setRB('');
  };

  const saveWishlist = async (e) => {
    e.preventDefault();
    setSavingWishlist(true); setError(''); setNotice('');
    try {
      const token = await getToken();
      await api.saveWishlist(token, groupId, wishlist);
      setNotice('Your wishlist was saved privately.');
    } catch (err) {
      setError(err.message || 'Could not save your wishlist.');
    } finally {
      setSavingWishlist(false);
    }
  };

  const doDraw = async () => {
    if (!window.confirm('Run the Secret Santa draw now? Each participant will be assigned one person privately. Make sure your participant list and restrictions are ready.')) return;
    await run('draw', (t) => api.runDraw(t, groupId), 'The draw is complete! Everyone can now see their own match privately.');
    setAssignment(null);
    setReveal(false);
  };

  const withdraw = async (p) => {
    const msg = group.drawStatus === 'DRAWN'
      ? `Mark ${p.name || p.email} as withdrawn? We will recalculate only the affected assignments. Existing assignments will NOT be revealed.`
      : `Remove ${p.name || p.email} from this group?`;
    if (!window.confirm(msg)) return;
    if (group.drawStatus === 'DRAWN') {
      await run(`withdraw-${p.participantId}`, (t) => api.withdrawParticipant(t, groupId, p.participantId), 'Participant marked as withdrawn and affected assignments were safely updated.');
      setAssignment(null); setReveal(false);
    } else {
      await run(`remove-${p.participantId}`, (t) => api.removeParticipant(t, groupId, p.participantId), 'Participant removed.');
    }
  };

  const loadAssignment = async () => {
    setLoadingAssignment(true); setError('');
    try {
      const token = await getToken();
      const data = await api.getMyAssignment(token, groupId);
      setAssignment(data.assignment);
      setReveal(true);
    } catch (err) {
      setError(err.message || 'Could not load your assignment.');
    } finally {
      setLoadingAssignment(false);
    }
  };

  const activeParticipants = useMemo(() => (group?.participants || []).filter(p => p.status !== 'WITHDRAWN'), [group]);
  const participantMap = useMemo(() => {
    const m = {};
    (group?.participants || []).forEach(p => { m[p.participantId] = p; });
    return m;
  }, [group]);

  if (loading) return <div className="app-page"><div className="container"><div className="page-loading"><div className="spinner" /><p>Loading your group...</p></div></div></div>;
  if (error && !group) return <div className="app-page"><div className="container"><p className="form-error">{error}</p><Link to="/dashboard" className="btn btn-ghost">Back to dashboard</Link></div></div>;
  if (!group) return null;

  const drawDone = group.drawStatus === 'DRAWN';

  return (
    <div className="app-page">
      <div className="container">
        <Link to="/dashboard" className="back-link">← Back to my groups</Link>

        {error && <div className="form-error" style={{ marginBottom: 18 }}>{error}</div>}
        {notice && <div className="form-success" style={{ marginBottom: 18 }}>{notice}</div>}

        <div className="group-hero">
          <div>
            <p className="eyebrow">Gift exchange group</p>
            <h1>{group.groupName}</h1>
            <div className="group-hero-meta">
              <span>🎁 Budget: <strong>₹{Number(group.budget).toLocaleString('en-IN')}</strong></span>
              <span>📅 Exchange: <strong>{formatDate(group.exchangeDate)}</strong></span>
              <span>👥 {activeParticipants.length} active participant{activeParticipants.length === 1 ? '' : 's'}</span>
              <span className={`badge ${drawDone ? 'badge-green' : 'badge-gold'}`}>{drawDone ? 'Draw done' : 'Planning'}</span>
            </div>
            {group.description && <p className="muted small mt-8" style={{ maxWidth: 680 }}>{group.description}</p>}
          </div>
          <div className="group-hero-actions">
            {isOrganiser && !drawDone && (
              <button className="btn btn-primary" onClick={doDraw} disabled={busy === 'draw' || activeParticipants.length < 3}>
                {busy === 'draw' ? 'Running draw...' : 'Run Secret Santa draw'}
              </button>
            )}
            {isOrganiser && drawDone && (
              <button className="btn btn-secondary" onClick={doDraw} disabled={busy === 'draw'}>
                {busy === 'draw' ? 'Re-running...' : 'Re-run full draw'}
              </button>
            )}
          </div>
        </div>

        <div className="invite-box">
          <div>
            <div className="invite-label">Invite code</div>
            <div className="invite-code">{group.inviteCode}</div>
            <p>Share this code with friends or family so they can join this group.</p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => { navigator.clipboard?.writeText(group.inviteCode); setNotice('Invite code copied.'); }}>Copy code</button>
        </div>

        {isOrganiser && !drawDone && activeParticipants.length < 3 && (
          <div className="form-note">You need at least <strong>3 active participants</strong> to run a fair Secret Santa draw.</div>
        )}

        <div className="detail-grid">
          <div>
            {/* Participants */}
            <div className="panel">
              <div className="panel-header">
                <div>
                  <h2>Participants</h2>
                  <p>People in this exchange. Status shows who has joined.</p>
                </div>
              </div>
              <div className="panel-body">
                <div className="people-list">
                  {(group.participants || []).map((p) => (
                    <div className="person-row" key={p.participantId}>
                      <div className="person-info">
                        <div className={`avatar ${p.role === 'organiser' ? 'gold' : ''}`}>{(p.name || p.email || '?').charAt(0)}</div>
                        <div>
                          <div className="person-name">{p.name || 'Invited friend'} {p.userId === user?.userId ? <span className="muted small">(you)</span> : null}</div>
                          <div className="person-email">{p.email}</div>
                        </div>
                      </div>
                      <div className="person-meta">
                        {p.role === 'organiser' && <span className="tag tag-organiser">Organiser</span>}
                        <span className={`tag ${p.status === 'JOINED' ? 'tag-joined' : p.status === 'WITHDRAWN' ? 'tag-withdrawn' : 'tag-pending'}`}>
                          {p.status === 'JOINED' ? 'Joined' : p.status === 'WITHDRAWN' ? 'Withdrawn' : 'Invited'}
                        </span>
                        {isOrganiser && p.userId !== group.organiserId && p.status !== 'WITHDRAWN' && (
                          <button className="danger-link" disabled={busy === `withdraw-${p.participantId}` || busy === `remove-${p.participantId}`} onClick={() => withdraw(p)}>
                            {drawDone ? 'Mark withdrawn' : 'Remove'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {(!group.participants || group.participants.length === 0) && <p className="muted">No participants yet.</p>}
                </div>

                {isOrganiser && (
                  <>
                    <hr className="divider" />
                    <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: 12, color: '#2a1e1a' }}>Add a participant</h3>
                    <form onSubmit={addParticipant}>
                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label" htmlFor="pName">Name <span className="optional">(optional)</span></label>
                          <input className="input" id="pName" value={participantName} onChange={(e) => setParticipantName(e.target.value)} placeholder="Friend's name" />
                        </div>
                        <div className="form-group">
                          <label className="form-label" htmlFor="pEmail">Email address</label>
                          <input className="input" id="pEmail" type="email" value={participantEmail} onChange={(e) => setParticipantEmail(e.target.value)} placeholder="friend@example.com" required />
                        </div>
                      </div>
                      <button className="btn btn-secondary btn-sm" type="submit" disabled={busy === 'add'}>{busy === 'add' ? 'Adding...' : 'Add participant'}</button>
                    </form>
                  </>
                )}
              </div>
            </div>

            {/* Restrictions */}
            <div className="panel">
              <div className="panel-header">
                <div>
                  <h2>Restricted pairs</h2>
                  <p>People who should not be matched with each other (partners, siblings, etc.).</p>
                </div>
              </div>
              <div className="panel-body">
                {(group.restrictions || []).length === 0 ? (
                  <p className="muted small">No restrictions yet. Add one if some people shouldn't draw each other.</p>
                ) : (
                  <div className="list-stack">
                    {group.restrictions.map((r) => {
                      const a = participantMap[r.participantA];
                      const b = participantMap[r.participantB];
                      return (
                        <div className="list-item" key={r.restrictionId}>
                          <div>
                            <div className="list-item-title">{a?.name || a?.email || 'Participant'} ↔ {b?.name || b?.email || 'Participant'}</div>
                            <div className="list-item-sub">These two won't be matched together.</div>
                          </div>
                          {isOrganiser && !drawDone && (
                            <button className="danger-link" onClick={() => run(`delr-${r.restrictionId}`, (t) => api.removeRestriction(t, groupId, r.restrictionId), 'Restriction removed.')}>Remove</button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {isOrganiser && !drawDone && (
                  <>
                    <hr className="divider" />
                    <form onSubmit={addRestriction}>
                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label" htmlFor="rA">Person A</label>
                          <select className="select" id="rA" value={rA} onChange={(e) => setRA(e.target.value)}>
                            <option value="">Select a participant</option>
                            {activeParticipants.map(p => <option key={p.participantId} value={p.participantId}>{p.name || p.email}</option>)}
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label" htmlFor="rB">Person B</label>
                          <select className="select" id="rB" value={rB} onChange={(e) => setRB(e.target.value)}>
                            <option value="">Select a participant</option>
                            {activeParticipants.map(p => <option key={p.participantId} value={p.participantId}>{p.name || p.email}</option>)}
                          </select>
                        </div>
                      </div>
                      <button className="btn btn-secondary btn-sm" type="submit" disabled={busy === 'restrict'}>{busy === 'restrict' ? 'Adding...' : 'Add restriction'}</button>
                    </form>
                  </>
                )}
                {isOrganiser && drawDone && <p className="form-hint mt-16">Restrictions are locked after the draw to keep assignments consistent. You can re-run the full draw if you need to change rules.</p>}
              </div>
            </div>
          </div>

          <div>
            {/* My assignment */}
            <div className="panel">
              <div className="panel-header">
                <div>
                  <h2>Your Secret Santa match</h2>
                  <p>Only you can see this. Nobody else — not even the organiser — can see your match.</p>
                </div>
              </div>
              <div className="panel-body">
                {!drawDone ? (
                  <div className="reveal-cover">
                    <div className="reveal-gift">🎁</div>
                    <h3 style={{ fontFamily: 'Playfair Display, Georgia, serif', fontSize: '1.4rem', marginBottom: 8, color: '#2a1e1a' }}>The draw hasn't happened yet</h3>
                    <p>Once the organiser runs the draw, you'll be able to reveal who you're gifting here.</p>
                  </div>
                ) : !reveal ? (
                  <div className="reveal-card">
                    <div className="reveal-top">A little surprise awaits</div>
                    <div className="reveal-gift">🎄</div>
                    <h3>Your match is ready</h3>
                    <p className="muted small" style={{ maxWidth: 320, margin: '8px auto 20px', lineHeight: 1.7 }}>When you're ready, reveal the person you'll be gifting. Keep it a secret!</p>
                    <button className="btn btn-primary" onClick={loadAssignment} disabled={loadingAssignment}>
                      {loadingAssignment ? 'Revealing...' : 'Reveal my match'}
                    </button>
                  </div>
                ) : assignment ? (
                  <div className="reveal-card">
                    <div className="reveal-top">You're Secret Santa for</div>
                    <div className="reveal-gift">🎁</div>
                    <div className="reveal-name">{assignment.recipientName || 'Your match'}</div>
                    <p className="reveal-budget">Gift budget: <strong>₹{Number(group.budget).toLocaleString('en-IN')}</strong> · Exchange on {formatDate(group.exchangeDate)}</p>
                    <div className="wishlist-view">
                      <h4>Their wishlist</h4>
                      {assignment.wishlist?.giftIdeas || assignment.wishlist?.preferences || assignment.wishlist?.notes ? (
                        <div style={{ display: 'grid', gap: 12 }}>
                          {assignment.wishlist.giftIdeas && <div><strong style={{ fontSize: '.82rem', color: '#3a2e2a' }}>Gift ideas</strong><p style={{ marginTop: 4 }}>{assignment.wishlist.giftIdeas}</p></div>}
                          {assignment.wishlist.preferences && <div><strong style={{ fontSize: '.82rem', color: '#3a2e2a' }}>Likes &amp; interests</strong><p style={{ marginTop: 4 }}>{assignment.wishlist.preferences}</p></div>}
                          {assignment.wishlist.notes && <div><strong style={{ fontSize: '.82rem', color: '#3a2e2a' }}>Notes</strong><p style={{ marginTop: 4 }}>{assignment.wishlist.notes}</p></div>}
                        </div>
                      ) : (
                        <p className="wl-empty">They haven't added wishlist details yet. A thoughtful surprise still goes a long way!</p>
                      )}
                    </div>
                    <p className="small muted mt-16">Remember: keep it a surprise 🤫</p>
                  </div>
                ) : (
                  <p className="muted">No assignment found for you in this draw.</p>
                )}
              </div>
            </div>

            {/* My wishlist */}
            <div className="panel">
              <div className="panel-header">
                <div>
                  <h2>Your wishlist</h2>
                  <p>Only your Secret Santa can see this. The organiser can't see it.</p>
                </div>
              </div>
              <div className="panel-body">
                <form onSubmit={saveWishlist} className="wishlist-form">
                  <div className="form-group">
                    <label className="form-label" htmlFor="giftIdeas">Gift ideas</label>
                    <textarea className="textarea" id="giftIdeas" value={wishlist.giftIdeas} onChange={(e) => setWishlist({ ...wishlist, giftIdeas: e.target.value })} placeholder="e.g., a cosy mug, a paperback novel, a desk plant..." />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="preferences">Hobbies &amp; interests</label>
                    <textarea className="textarea" id="preferences" value={wishlist.preferences} onChange={(e) => setWishlist({ ...wishlist, preferences: e.target.value })} placeholder="e.g., I love coffee, reading, and gardening." style={{ minHeight: 90 }} />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="notes">Notes for your Santa <span className="optional">(optional)</span></label>
                    <textarea className="textarea" id="notes" value={wishlist.notes} onChange={(e) => setWishlist({ ...wishlist, notes: e.target.value })} placeholder="Sizes, favourite colours, or anything helpful..." style={{ minHeight: 90 }} />
                  </div>
                  <button className="btn btn-primary btn-sm" type="submit" disabled={savingWishlist}>{savingWishlist ? 'Saving...' : 'Save my wishlist'}</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
