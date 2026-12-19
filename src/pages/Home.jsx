import { Link } from 'react-router-dom';
import { HeroIllustration, Garland } from '../components/Illustration.jsx';
import { useAuth } from '../lib/auth.jsx';

export default function Home() {
  const { user } = useAuth();

  return (
    <>
      <section className="hero">
        <Garland className="float-garland" />
        <div className="container hero-inner">
          <div className="hero-copy">
            <div className="hero-badge"><span className="dot" />Made for friends &amp; family, near or far</div>
            <h1>
              Secret Santa,<br />
              <span className="line-accent">sorted.</span>
            </h1>
            <p className="hero-tagline">A little surprise, a lot of Christmas magic!</p>
            <p className="lead">
              Planning a gift exchange across different cities? Secret Santa, Sorted makes it easy to bring everyone together, share wishlists privately, and let the magic of giving do the rest.
            </p>
            <div className="hero-actions">
              <Link to={user ? '/dashboard' : '/register'} className="btn btn-primary">Create a group</Link>
              <Link to="/join" className="btn btn-secondary">Join a group</Link>
            </div>
            <div className="hero-trust">
              <span><span className="check">✓</span>Private wishlists</span>
              <span><span className="check">✓</span>Fair, surprise draws</span>
              <span><span className="check">✓</span>Works across cities</span>
            </div>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <HeroIllustration className="main-illo" />
          </div>
        </div>
      </section>

      <div className="highlights">
        <div className="container">
          <div className="highlights-grid">
            <div className="highlight-card">
              <div className="highlight-icon red">🎁</div>
              <div>
                <h3>Thoughtful gifting</h3>
                <p>Wishlists help everyone give something that truly feels right.</p>
              </div>
            </div>
            <div className="highlight-card">
              <div className="highlight-icon green">🔒</div>
              <div>
                <h3>Private &amp; secure</h3>
                <p>Your match and wishlist stay between the right people only.</p>
              </div>
            </div>
            <div className="highlight-card">
              <div className="highlight-icon gold">✨</div>
              <div>
                <h3>Fair for everyone</h3>
                <p>Smart matching respects your rules and avoids awkward pairings.</p>
              </div>
            </div>
            <div className="highlight-card">
              <div className="highlight-icon red">🌍</div>
              <div>
                <h3>Distance-friendly</h3>
                <p>Perfect for families and friend groups spread across cities.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <section className="section how" id="how-it-works">
        <div className="container">
          <div className="centered">
            <p className="eyebrow">How it works</p>
            <h2 className="section-title">Four simple steps to a <span className="accent">magical</span> exchange</h2>
            <p className="section-lead">No spreadsheets, no awkward group chats. Just a warm, organised way to spread Christmas cheer.</p>
          </div>
          <div className="how-grid">
            <div className="how-step">
              <div className="step-num">1</div>
              <span className="step-icon">🎄</span>
              <h3>Create your group</h3>
              <p>Name your exchange, set a budget in INR, and pick the date everyone is excited about.</p>
            </div>
            <div className="how-step">
              <div className="step-num">2</div>
              <span className="step-icon">💌</span>
              <h3>Invite your people</h3>
              <p>Add friends and family by email, even if they're in different cities, and share the group code.</p>
            </div>
            <div className="how-step">
              <div className="step-num">3</div>
              <span className="step-icon">📝</span>
              <h3>Share wishlists</h3>
              <p>Everyone adds a few gift ideas privately, so their Secret Santa knows what will make them smile.</p>
            </div>
            <div className="how-step">
              <div className="step-num">4</div>
              <span className="step-icon">🎅</span>
              <h3>Draw &amp; surprise</h3>
              <p>We match everyone fairly and privately. Each person sees only who they're gifting.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section features" id="features">
        <div className="container">
          <div className="centered">
            <p className="eyebrow">Everything you need</p>
            <h2 className="section-title">Made for real-life <span className="accent">gift exchanges</span></h2>
            <p className="section-lead">The little details that keep your Secret Santa fun, fair, and stress-free.</p>
          </div>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon red">🎯</div>
              <h3>Smart, fair matching</h3>
              <p>Our draw makes sure no one gets themselves and every rule you set is respected. Fair, random, and truly a surprise.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon green">🙅</div>
              <h3>Restricted pairs</h3>
              <p>Partners, siblings, or roommates? Set pairs who shouldn't draw each other and we'll handle the rest.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon gold">💝</div>
              <h3>Private wishlists</h3>
              <p>Each person shares gift ideas that only their Secret Santa can see. Thoughtful gifts, zero guesswork.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon green">🔄</div>
              <h3>Handles last-minute dropouts</h3>
              <p>If someone can't make it after the draw, the organiser can fix it safely without spoiling everyone's surprise.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon red">🏙️</div>
              <h3>Built for different cities</h3>
              <p>Whether your group is in Mumbai, Delhi, or across the world, everyone can join and take part with ease.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon gold">🔐</div>
              <h3>Safe &amp; personal</h3>
              <p>Secure sign-in keeps your group private. Assignments are personal — no one sees the full list.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="story-band">
        <div className="container story-inner">
          <div>
            <p className="eyebrow">The spirit of giving</p>
            <h2 className="section-title">Keep the surprise.<br />Skip the confusion.</h2>
            <p className="section-lead">
              Christmas is about the people you love, not the logistics. Secret Santa, Sorted takes care of the organising so you can focus on the joy of giving.
            </p>
            <div className="story-points">
              <div className="story-point">
                <span className="sp-icon">🎁</span>
                <span><strong>No spoiled surprises.</strong> Each person only sees their own match — never the whole list.</span>
              </div>
              <div className="story-point">
                <span className="sp-icon">🤝</span>
                <span><strong>Fair for every group.</strong> Set your own rules and trust the draw to respect them.</span>
              </div>
              <div className="story-point">
                <span className="sp-icon">💌</span>
                <span><strong>Gifts that feel personal.</strong> Private wishlists make it easy to give something meaningful.</span>
              </div>
            </div>
          </div>
          <div className="story-card">
            <p className="quote">
              <span className="quote-mark">“</span>
              The best gifts aren't the biggest ones — they're the ones that say, <em>I thought of you.</em>
            </p>
            <p className="quote-sub">
              Whether your family is in the same home or spread across cities, a little Secret Santa magic brings everyone closer at Christmas.
            </p>
            <div className="story-stats">
              <div className="story-stat">
                <div className="num">100%</div>
                <div className="lbl">Private assignments</div>
              </div>
              <div className="story-stat">
                <div className="num">Fair</div>
                <div className="lbl">Rule-aware matching</div>
              </div>
              <div className="story-stat">
                <div className="num">Easy</div>
                <div className="lbl">For groups anywhere</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="container">
          <p className="eyebrow centered">Ready when you are</p>
          <h2 className="section-title centered">Make this Christmas a little more <span className="accent">special</span></h2>
          <p className="section-lead centered">Create your group in minutes, invite your favourite people, and let the surprises begin.</p>
          <div className="cta-actions">
            <Link to={user ? '/dashboard' : '/register'} className="btn btn-primary">Create a group</Link>
            <Link to="/join" className="btn btn-secondary">Join with a code</Link>
          </div>
          <p className="cta-note">Free to use. Made with care for the festive season.</p>
        </div>
      </section>
    </>
  );
}
