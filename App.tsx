import { useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowRight, Check, MessageCircle, Send, Sparkles } from "lucide-react";

type Counts = { interestCount: number; suggestionCount: number };
const emptyCounts: Counts = { interestCount: 0, suggestionCount: 0 };

export default function App() {
  const [counts, setCounts] = useState<Counts>(emptyCounts);
  const [email, setEmail] = useState("");
  const [suggestionEmail, setSuggestionEmail] = useState("");
  const [suggestion, setSuggestion] = useState("");
  const [interestSubmitted, setInterestSubmitted] = useState(false);
  const [suggestionSubmitted, setSuggestionSubmitted] = useState(false);
  const [interestError, setInterestError] = useState("");
  const [suggestionError, setSuggestionError] = useState("");
  const [busy, setBusy] = useState(false);

  async function refreshCounts() {
    try {
      const response = await fetch("/api/feedback", { cache: "no-store" });
      if (response.ok) setCounts(await response.json() as Counts);
    } catch {
      // The page remains usable while the API is not configured.
    }
  }
  useEffect(() => { void refreshCounts(); }, []);

  async function submit(kind: "interest" | "suggestion", event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const setError = kind === "interest" ? setInterestError : setSuggestionError;
    setError("");
    const contact = (kind === "interest" ? email : suggestionEmail).trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
      setError("Enter a valid email address.");
      return;
    }
    if (kind === "suggestion" && !suggestion.trim()) {
      setError("Please write your suggestion first.");
      return;
    }
    const form = event.currentTarget;
    const consent = Boolean(new FormData(form).get("consent"));
    if (!consent) {
      setError("Please confirm the data-use notice before submitting.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, email: contact, message: suggestion, consent }),
      });
      let result: { error?: string } = {};
      try { result = await response.json() as { error?: string }; } catch { /* API may not be available in local preview */ }
      if (!response.ok) throw new Error(result.error || "The storage backend is not connected yet. Please try again later.");
      if (kind === "interest") { setInterestSubmitted(true); setEmail(""); }
      else { setSuggestionSubmitted(true); setSuggestionEmail(""); setSuggestion(""); }
      await refreshCounts();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save your response. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page-shell">
      <div className="grain" aria-hidden="true" />
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Keepsake home"><span className="brand-mark"><MessageCircle size={17} /></span> keepsake<span className="brand-dot">.</span></a>
        <a className="top-link" href="#waitlist">Get early access <ArrowRight size={15} /></a>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <div className="eyebrow"><span className="live-dot" /> A little idea, taking shape</div>
          <h1>First of all,<br />let me tell you<br /><em>my idea.</em></h1>
          <p className="intro">A cloud storage idea with one big promise at its heart: infinite space for everything you want to keep.</p>
          <a className="scroll-link" href="#the-idea"><span><ArrowDown size={15} /></span> Discover the idea</a>
        </div>
        <div className="visual" aria-label="Illustration of a personal cloud storage library">
          <div className="visual-glow" />
          <div className="floating-note note-one"><span className="note-icon lilac">✳</span><span><b>A thought worth keeping</b><small>Just now · added to your library</small></span><span className="tiny-check">✓</span></div>
          <div className="archive-card">
            <div className="archive-top"><span className="discord-mark">☁</span><span>YOUR CLOUD LIBRARY</span><span className="online">● YOUR PRIVATE SPACE</span></div>
            <div className="archive-body">
              <div className="channel-label">YOUR FILES</div>
              <div className="channel active"><span className="hash">▧</span><span><b>My videos</b><small>MP4 · 3 files</small></span><span className="channel-count">12</span></div>
              <div className="channel"><span className="hash">▧</span><span><b>Project files</b><small>Documents · 8 files</small></span><span className="channel-count">08</span></div>
              <div className="channel"><span className="hash">▧</span><span><b>Snapshots</b><small>Photos · 24 files</small></span><span className="channel-count">03</span></div>
              <div className="message-preview"><div className="avatar">▶</div><div><b>summer-film.mp4</b><p>Video · 1.8 GB <span className="file-ready">Ready to download</span></p><span className="timestamp">SAVED JUST NOW</span></div></div>
            </div>
          </div>
          <div className="floating-note note-two"><span className="note-icon mint">↗</span><span><b>Easy to find later</b><small>Organized in your own space</small></span></div>
          <div className="sparkle sparkle-a">✳</div><div className="sparkle sparkle-b">✦</div>
        </div>
      </section>

      <section className="idea-section" id="the-idea">
        <div className="section-kicker">THE IDEA, IN A NUTSHELL <span>INFINITE SPACE · YOUR FILES</span></div>
        <div className="idea-grid">
          <h2>Infinite space.<br /><em>Nothing left behind.</em></h2>
          <div className="idea-text"><p>We’re imagining a cloud storage platform where you can sign in and keep as much as you want—videos, photos, documents, all together, without running out of room.</p><p>And whenever you need something back, just find it in your library and download it. A roomy home for every file you want to keep.</p></div>
        </div>
        <div className="steps">
          <article><span className="step-num">01</span><span className="step-icon"><Send size={18} /></span><h3>Upload your files</h3><p>Add videos, photos, or documents to your account.</p></article>
          <article><span className="step-num">02</span><span className="step-icon"><Sparkles size={18} /></span><h3>Keep them together</h3><p>Your files stay organized in your personal library.</p></article>
          <article><span className="step-num">03</span><span className="step-icon"><MessageCircle size={18} /></span><h3>Download anytime</h3><p>Sign in and get your files back when you need them.</p></article>
        </div>
      </section>

      <section className="waitlist-section" id="waitlist">
        <div className="waitlist-copy"><div className="section-kicker light">HELP SHAPE WHAT COMES NEXT</div><h2>Would you use<br /><em>something like this?</em></h2><p>Join the early-interest list. It helps us see if this idea is worth building.</p><div className="interest-count"><span className="count-icon"><Sparkles size={16} /></span><span><b>{counts.interestCount}</b><small>people registered their interest</small></span></div></div>
        <div className="form-card">
          {interestSubmitted ? <div className="success-state"><span className="success-icon"><Check size={21} /></span><h3>You’re on the list.</h3><p>Thanks for helping us understand the interest in this idea.</p><button onClick={() => setInterestSubmitted(false)} className="text-button">Done <ArrowRight size={14} /></button></div> : <><div className="form-top"><span className="form-spark">✳</span><span>EARLY INTEREST</span></div><h3>Count me in</h3><p className="form-description">Leave your email to register interest. This is an early concept, not a finished service.</p><form onSubmit={(event) => void submit("interest", event)} noValidate><label htmlFor="email">Gmail or email address</label><div className="input-wrap"><input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} /><button disabled={busy} type="submit" aria-label="Register interest"><ArrowRight size={18} /></button></div><label className="consent-line"><input type="checkbox" name="consent" /> I agree my email can be stored to measure interest and contact me about this idea.</label>{interestError && <p className="form-error" role="alert">{interestError}</p>}<p className="privacy-note">Your email is stored privately and used only for interest tracking and updates about this concept.</p></form></>}
        </div>
      </section>
      <section className="suggestion-section" id="suggestions">
        <div className="suggestion-heading"><div className="section-kicker">HAVE AN IDEA?</div><h2>Help us make it<br /><em>better from the start.</em></h2><p>Tell us what you’d want from a cloud storage platform with infinite space.</p><div className="suggestion-total"><Sparkles size={15} /> {counts.suggestionCount} suggestion{counts.suggestionCount === 1 ? "" : "s"} shared</div></div>
        <div className="suggestion-card">
          {suggestionSubmitted ? <div className="success-state"><span className="success-icon"><Check size={21} /></span><h3>Thanks for the idea.</h3><p>Your suggestion has been saved for the team.</p><button onClick={() => setSuggestionSubmitted(false)} className="text-button">Send another <ArrowRight size={14} /></button></div> : <><div className="form-top"><span className="form-spark">✳</span><span>THE SUGGESTION BOX</span></div><h3>What should we build?</h3><form onSubmit={(event) => void submit("suggestion", event)} noValidate><label htmlFor="suggestion-email">Gmail or email address</label><input className="suggestion-email" id="suggestion-email" type="email" autoComplete="email" placeholder="you@example.com" value={suggestionEmail} onChange={(event) => setSuggestionEmail(event.target.value)} /><label htmlFor="suggestion-message">Your suggestion</label><textarea id="suggestion-message" maxLength={4000} rows={4} placeholder="A feature I’d love is…" value={suggestion} onChange={(event) => setSuggestion(event.target.value)} /><label className="consent-line"><input type="checkbox" name="consent" /> I agree my email and suggestion can be stored so the team can review it and follow up.</label>{suggestionError && <p className="form-error" role="alert">{suggestionError}</p>}<button className="suggestion-submit" type="submit" disabled={busy}>{busy ? "Sending…" : "Send suggestion"}<ArrowRight size={15} /></button><p className="privacy-note">Your email and message are stored privately for review and follow-up.</p></form></>}
        </div>
      </section>
      <footer className="footer"><a className="brand footer-brand" href="#top"><span className="brand-mark"><MessageCircle size={16} /></span> keepsake<span className="brand-dot">.</span></a><span>A small idea about keeping things close.</span><a href="#the-idea">The idea <ArrowRight size={13} /></a></footer>
    </main>
  );
}
