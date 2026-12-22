import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, ChevronDown, ChevronRight, CircleAlert,
  CircleCheck, ClipboardCheck, Clock3, FlaskConical, History, Instagram, ListFilter,
  LoaderCircle, Music2, Pencil, Search, Sparkles, SquareStack, Youtube,
} from 'lucide-react';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/manrope';
import { campaign, candidates } from './data.js';
import { assessCreator, initializeRecords } from './screening.js';
import { analyzeClips } from './semantic.js';
import './styles.css';

const storageKey = 'creator-desk-v1';
const statusLabels = {
  queued: 'To screen', review: 'Needs review', hold: 'On hold',
  shortlist: 'Shortlisted', pass: 'Passed', failed: 'Check failed', running: 'Checking',
};
const filters = [
  ['all', 'All creators'], ['review', 'Needs review'], ['queued', 'To screen'],
  ['hold', 'On hold'], ['shortlist', 'Shortlisted'], ['pass', 'Passed'], ['failed', 'Failed'],
];
const decisions = [
  { id: 'shortlist', label: 'Shortlist', detail: 'Move to the outreach shortlist.' },
  { id: 'hold', label: 'On hold', detail: 'Leave a question or ask for more evidence.' },
  { id: 'pass', label: 'Pass', detail: 'Close out this creator for the campaign.' },
];
const platforms = { TikTok: Music2, Instagram, YouTube: Youtube };
const countFormat = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const noteLength = 500;

function loadRecords() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const records = JSON.parse(raw);
      if (Array.isArray(records) && records.length === candidates.length && candidates.every((candidate) =>
        records.some((record) => record?.id === candidate.id && Array.isArray(record.history) && record.status in statusLabels))) {
        return records;
      }
    }
  } catch {
    // The sample queue can still run in memory if storage is unavailable.
  }
  return initializeRecords(candidates, campaign);
}

function Avatar({ record, large = false }) {
  return <span className={`avatar ${record.color}${large ? ' large' : ''}`} aria-hidden="true">
    {record.name.split(' ').slice(0, 2).map((part) => part[0]).join('')}
  </span>;
}

function Status({ status }) {
  return <span className={`status ${status}`}><i />{statusLabels[status]}</span>;
}

function Platform({ name }) {
  const Icon = platforms[name];
  return <span className="platform"><Icon size={14} aria-hidden="true" />{name}</span>;
}

function HistoryList({ history }) {
  return history.length ? <ol className="history-list">
    {[...history].reverse().map((event, index) => <li key={index}>
      <strong>{event.title}</strong><span>{event.detail}</span>
      {event.time && <time dateTime={event.time}>{new Date(event.time).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</time>}
    </li>)}
  </ol> : <p className="muted">There are no screening runs or decisions yet.</p>;
}

function EvidenceForm({ record, onSave, onCancel, blocked }) {
  function save(event) {
    event.preventDefault();
    if (blocked) return;
    const fields = new FormData(event.currentTarget);
    const entry = (key) => String(fields.get(key) ?? '').trim();
    onSave({
      views: entry('views') ? Number(entry('views')) : null,
      markets: [...new Set(entry('markets').toUpperCase().split(',').map((market) => market.trim()).filter(Boolean))],
      audienceNote: entry('audienceNote'), sampleTitle: entry('sampleTitle'), sampleNote: entry('sampleNote'),
      observedOn: entry('observedOn'), topic: entry('topic'), format: entry('format'),
    });
  }
  return <form className="editor" onSubmit={save} aria-label="Edit sample evidence">
    <h3>Edit sample evidence</h3>
    <div className="fields two">
      <label>Audience markets<input name="markets" defaultValue={record.markets.join(', ')} placeholder="US, UK, CA" maxLength={60} /></label>
      <label>Average views<input name="views" type="number" min="0" step="1" max="10000000000" defaultValue={record.views ?? ''} /></label>
    </div>
    <label>Audience source note<textarea name="audienceNote" rows="2" maxLength={noteLength} defaultValue={record.audienceNote} /></label>
    <label>Clip title<input name="sampleTitle" maxLength={150} defaultValue={record.sampleTitle} /></label>
    <label>Clip observation<textarea name="sampleNote" rows="3" maxLength={noteLength} defaultValue={record.sampleNote} /></label>
    <div className="fields two">
      <label>Topic<select name="topic" defaultValue={record.topic}>
        {['', ...campaign.topics, 'fitness', 'other'].map((value) => <option key={value} value={value}>{value || 'Unknown'}</option>)}
      </select></label>
      <label>Format<select name="format" defaultValue={record.format}>
        {['', ...campaign.formats, 'montage', 'other'].map((value) => <option key={value} value={value}>{value || 'Unknown'}</option>)}
      </select></label>
    </div>
    <label>Evidence date<input type="date" name="observedOn" required defaultValue={record.observedOn} aria-describedby="date-help" /></label>
    <small id="date-help">The sample campaign uses December 22, 2026 as its reference date.</small>
    <div className="actions"><button className="button outline" type="button" onClick={onCancel}>Cancel</button><button className="button primary" type="submit" disabled={blocked}>Save evidence</button></div>
  </form>;
}

function ReviewPanel({ record, running, blocked, onRun, onEvidence, onDecision, onReopen }) {
  const [view, setView] = useState('screening');
  const [editing, setEditing] = useState(false);
  const [decision, setDecision] = useState('');
  const [note, setNote] = useState('');
  const decided = ['shortlist', 'pass', 'hold'].includes(record.status);
  const showChecks = record.assessment && !running;
  const noteRequired = Boolean(decision) && (decision !== 'shortlist' || record.assessment?.label !== 'Shortlist suggested');
  return <aside className="panel card" aria-label="Creator details">
    <div className="panel-head">
      <span className="overline"><span className="live-dot" /> CREATOR DETAILS</span>
      <div className="profile"><Avatar record={record} large /><div><h2>{record.name}</h2><p>{record.handle} <span>·</span> {record.platform}</p></div></div>
      <div className="panel-switch">
        <button type="button" className={view === 'screening' ? 'active' : ''} aria-pressed={view === 'screening'} onClick={() => setView('screening')}><ClipboardCheck size={15} /> Screening</button>
        <button type="button" className={view === 'history' ? 'active' : ''} aria-pressed={view === 'history'} onClick={() => { setView('history'); setEditing(false); }}><History size={15} /> Activity</button>
      </div>
    </div>
    <div className="panel-body">
      {view === 'history' ? <HistoryList history={record.history} /> : editing
        ? <EvidenceForm record={record} blocked={blocked} onCancel={() => setEditing(false)} onSave={(fields) => { onEvidence(fields); setEditing(false); }} />
        : <>
          <div className="panel-section"><h3>Screening recommendation</h3><span title="Campaign screening rubric" className="version">Rubric {campaign.rubric}</span></div>
          {running ? <div className="state-box" role="status"><LoaderCircle size={22} className="spin" /><div><strong>Checking creator evidence</strong><p>Comparing the profile with the campaign brief.</p></div></div>
            : record.status === 'failed' ? <div className="state-box error" role="alert"><CircleAlert size={22} /><div><strong>Screening couldn’t finish</strong><p>{record.error}</p></div></div>
              : showChecks ? <div className={`recommendation ${record.assessment.tone}`}><Sparkles size={19} /><div><strong>{record.assessment.label}</strong><p>{record.assessment.next}</p></div></div>
                : <div className="state-box"><Sparkles size={22} /><div><strong>Ready to screen</strong><p>Run checks for audience, content fit and duplicate records.</p></div></div>}
          {!running && !decided && !showChecks && <div className="actions left"><button type="button" className="button primary" onClick={onRun} disabled={blocked}><Sparkles size={15} />{record.status === 'failed' ? 'Retry checks' : 'Run checks'}</button></div>}

          {!running && <div className="evidence-block">
            <div className="panel-section"><h3>Evidence</h3>
              <button className="text-button" type="button" onClick={() => setEditing(true)} disabled={blocked || decided}><Pencil size={13} /> Edit</button>
            </div>
            {showChecks ? <ul className="checks">
              {record.assessment.checks.map((item) => <li key={item.label}>
                {item.tone === 'good' ? <CircleCheck className="good-icon" size={17} /> : <CircleAlert className={`${item.tone}-icon`} size={17} />}
                <div><strong>{item.label}</strong><p>{item.description}</p></div>
              </li>)}
              {record.assessment.semantic !== undefined && <li>
                <Sparkles className="good-icon" size={17} />
                <div><strong>Clip meaning · local AI</strong><p>{record.assessment.semantic
                  ? `Closest example: ${record.assessment.semantic}. Compare this with the clip note before deciding.`
                  : 'The clip note did not clearly match an example.'}</p></div>
              </li>}
            </ul> : <ul className="checks raw">
              <li><div><strong>Audience note</strong><p>{record.audienceNote || 'No audience note supplied.'}</p></div></li>
              <li><div><strong>{record.sampleTitle || 'Clip note'}</strong><p>{record.sampleNote || 'No clip note supplied.'}</p></div></li>
            </ul>}
            {showChecks && record.assessment.semanticUnavailable && <p className="model-warning">Local AI was unavailable. The rubric checks are ready to review.</p>}
          </div>}

          {record.status === 'review' && !running && <form className="decision" onSubmit={(event) => {
            event.preventDefault();
            if (!decision) return;
            if (noteRequired && !note.trim()) {
              const field = event.currentTarget.elements.namedItem('decisionNote');
              field.setCustomValidity('Enter a decision note.');
              field.reportValidity();
              return;
            }
            onDecision(decision, note.trim());
            setNote('');
            setDecision('');
          }}>
            <div className="panel-section"><h3>Your decision</h3><Status status="review" /></div>
            <label className="decision-select">Decision<select required value={decision} onChange={(event) => setDecision(event.target.value)}>
              <option value="" disabled>Choose a decision</option>
              {decisions.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select></label>
            <label className="decision-note">Decision note {noteRequired ? '(required)' : '(optional)'}
              <textarea name="decisionNote" value={note} onChange={(event) => { event.target.setCustomValidity(''); setNote(event.target.value); }} placeholder={decisions.find(({ id }) => id === decision)?.detail ?? 'Add context for the team.'} required={noteRequired} maxLength={noteLength} rows="2" />
            </label>
            <button className="button primary full" type="submit" disabled={blocked || !decision}>Save decision <ArrowRight size={15} /></button>
          </form>}
          {decided && <div className="decision"><div className="panel-section"><h3>Decision saved</h3><Status status={record.status} /></div>
            {record.decisionNote && <p className="saved-note">{record.decisionNote}</p>}
            <button className="button outline full" type="button" onClick={onReopen} disabled={blocked}>Reopen screening</button>
          </div>}
        </>}
    </div>
  </aside>;
}

function App() {
  const [records, setRecords] = useState(loadRecords);
  const [selected, setSelected] = useState(candidates[0].id);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState([]);
  const [message, setMessage] = useState('');
  const [storageIssue, setStorageIssue] = useState(false);
  const [sampleVersion, setSampleVersion] = useState(0);
  const lock = useRef(false);
  const panelAnchor = useRef(null);
  const reviewCount = records.filter(({ status }) => status === 'review').length;
  const queue = records.filter(({ status }) => status === 'queued' || status === 'failed');
  const shortlistCount = records.filter(({ status }) => status === 'shortlist').length;
  const shown = records.filter((record) => (filter === 'all' || record.status === filter)
    && `${record.name} ${record.handle} ${record.platform} ${record.topic}`.toLowerCase().includes(query.trim().toLowerCase()));
  const current = shown.find(({ id }) => id === selected) ?? shown[0];

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(records));
    } catch {
      setStorageIssue(true);
    }
  }, [records]);

  function updateRecord(id, fields, event) {
    setRecords((prior) => prior.map((record) => (record.id === id ? {
      ...record, ...fields, history: [...record.history, { ...event, time: new Date().toISOString() }],
    } : record)));
  }

  async function run(ids) {
    if (lock.current || !ids.length) return;
    lock.current = true;
    setMessage('');
    setBusy(ids);
    const outcomes = ids.map((id) => {
      const record = records.find((item) => item.id === id);
      try {
        const assessment = assessCreator(record, records, campaign);
        return { id, assessment, status: 'review', error: undefined, event: { title: 'Screening checks completed', detail: `${assessment.label} · rubric ${campaign.rubric}` } };
      } catch (error) {
        return { id, assessment: null, status: 'failed', error: error.message, event: { title: 'Screening checks failed', detail: error.message } };
      }
    });
    const passedChecks = outcomes.filter(({ status }) => status === 'review');
    if (passedChecks.length) {
      const insights = await analyzeClips(records.filter(({ id }) => passedChecks.some((outcome) => outcome.id === id)));
      for (const outcome of passedChecks) {
        if (insights === null) outcome.assessment.semanticUnavailable = true;
        else if (Object.hasOwn(insights, outcome.id)) outcome.assessment.semantic = insights[outcome.id];
      }
    }
    for (const { id, event, ...fields } of outcomes) updateRecord(id, fields, event);
    const failed = outcomes.filter(({ status }) => status === 'failed').length;
    const ready = outcomes.length - failed;
    setMessage([ready && `${ready} ready for review.`, failed && `${failed} failed. Check the evidence and retry.`].filter(Boolean).join(' '));
    if (ids.length === 1 && filter !== 'all') {
      setFilter(outcomes[0].status);
      setSelected(ids[0]);
    }
    setBusy([]);
    lock.current = false;
  }

  function showFilter(value) {
    setFilter(value);
    setQuery('');
  }

  function selectCreator(id) {
    setSelected(id);
    if (window.matchMedia('(max-width: 1040px)').matches) {
      panelAnchor.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  function resetSample() {
    if (lock.current || !window.confirm('Reset the sample queue? This clears decisions and evidence edits in this browser.')) return;
    setRecords(initializeRecords(candidates, campaign));
    setSelected(candidates[0].id);
    setSampleVersion((version) => version + 1);
    showFilter('all');
    setMessage('Sample queue reset.');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  return <div className="shell">
    <a href="#main" className="skip">Skip to content</a>
    <header className="topbar">
      <div className="brand"><span className="brand-symbol"><SquareStack size={18} /></span><span>Creator Desk</span></div>
      <div className="top-path"><span>Growth</span><ChevronRight size={14} /><span>Creator Ops</span></div>
      <span className="demo"><FlaskConical size={14} /> Sample workspace</span>
    </header>
    <main id="main">
      <section className="hero" aria-labelledby="page-title">
        <div className="hero-pattern" aria-hidden="true" />
        <div className="hero-content">
          <p className="overline"><span className="live-dot" /> UGC CAMPAIGN <span className="hero-slash">/</span> {campaign.name}</p>
          <h1 id="page-title">Creator screening</h1>
          <p className="hero-description">Find the right voices for Study Sprint.</p>
          <details className="brief">
            <summary>Campaign brief <ChevronDown size={15} /></summary>
            <div className="brief-content"><strong>{campaign.summary}</strong><p>{campaign.audience}. Look for a direct-to-camera clip or a narrated demo. Avoid claims about guaranteed grades.</p></div>
          </details>
        </div>
        <button type="button" className="button hero-action" disabled={!queue.length || busy.length > 0} onClick={() => run(queue.map(({ id }) => id))}>
          {busy.length > 0 ? <LoaderCircle size={17} className="spin" /> : <Sparkles size={17} />} {busy.length ? 'Screening…' : 'Screen pending'} <ArrowUpRight size={16} className="hero-arrow" />
        </button>
      </section>

      <section className="metrics" aria-label="Queue summary">
        {[
          [records.length, 'All creators', 'all', SquareStack, 'mint'],
          [reviewCount, 'Needs review', 'review', ClipboardCheck, 'yellow'],
          [records.filter(({ status }) => status === 'queued').length, 'To screen', 'queued', Clock3, 'lavender'],
          [shortlistCount, 'Shortlisted', 'shortlist', CircleCheck, 'sky'],
        ].map(([value, label, id, Icon, color]) => <button className="metric card" type="button" key={id} onClick={() => showFilter(id)} aria-pressed={filter === id}>
          <span className={`metric-icon ${color}`}><Icon size={19} /></span>
          <span className="metric-text"><strong>{value}</strong><span>{label}</span></span><ArrowDownRight className="metric-arrow" size={15} />
        </button>)}
      </section>
      <div className="notifications" aria-live="polite" role="status">{message && <span>{message}</span>}{storageIssue && <span>Progress can’t be saved in this browser. Keep this tab open.</span>}</div>

      <div className="workspace">
        <section className="queue card" aria-labelledby="queue-title">
          <div className="queue-heading"><div><h2 id="queue-title">Screening queue</h2><p>Review creator fit before outreach.</p></div><span className="counter">{shown.length} of {records.length}</span></div>
          <div className="queue-tools">
            <label className="search"><Search size={17} aria-hidden="true" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search creators" aria-label="Search creators" /></label>
            <label className="filter"><ListFilter size={17} aria-hidden="true" /><select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter by status">
              {filters.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select><ChevronDown size={14} aria-hidden="true" /></label>
          </div>
          {shown.length ? <div className="table-scroll"><table>
            <thead><tr><th scope="col">Creator</th><th scope="col" className="channel-col">Channel</th><th scope="col" className="views-col">Avg. views</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Details</span></th></tr></thead>
            <tbody>{shown.map((record) => <tr key={record.id} className={current?.id === record.id ? 'selected' : ''} onClick={(event) => {
              if (!event.target.closest('button')) selectCreator(record.id);
            }}>
              <th scope="row"><button className="creator-button" type="button" onClick={() => selectCreator(record.id)} aria-pressed={current?.id === record.id}>
                <Avatar record={record} /><span><strong>{record.name}</strong><small>{record.handle}</small></span>
              </button></th>
              <td className="channel-col"><Platform name={record.platform} /></td>
              <td className="views-col">{record.views === null ? '—' : countFormat.format(record.views)}</td>
              <td><Status status={busy.includes(record.id) ? 'running' : record.status} /></td>
              <td className="row-arrow"><ChevronRight size={16} aria-hidden="true" /></td>
            </tr>)}</tbody>
          </table></div> : <div className="empty-queue"><Search size={24} /><h3>No creators match</h3><p>Try a different search or clear the status filter.</p><button className="button outline" type="button" onClick={() => showFilter('all')}>Clear filters</button></div>}
          <div className="queue-foot"><span><FlaskConical size={14} /> Fictional profiles and evidence</span><span>Screening only · No messages sent</span></div>
        </section>
        <div ref={panelAnchor} className="detail-anchor">
          {current ? <ReviewPanel key={`${sampleVersion}-${current.id}`} record={current} running={busy.includes(current.id)} blocked={busy.length > 0}
            onRun={() => run([current.id])}
            onEvidence={(fields) => {
              if (lock.current) return;
              updateRecord(current.id, { ...fields, status: 'queued', assessment: null, error: undefined }, { title: 'Sample evidence updated', detail: 'Screening needs a new run.' });
              setSelected(current.id); setFilter('all'); setQuery(''); setMessage('Evidence saved. Run the checks again.');
            }}
            onDecision={(decision, note) => {
              if (lock.current) return;
              updateRecord(current.id, { status: decision, decisionNote: note }, { title: statusLabels[decision], detail: note || 'Decision saved by reviewer.' });
              setSelected(current.id); setFilter('all'); setMessage(`${current.name}: ${statusLabels[decision].toLowerCase()}.`);
            }}
            onReopen={() => {
              if (lock.current) return;
              updateRecord(current.id, { status: 'queued', assessment: null, decisionNote: undefined }, { title: 'Screening reopened', detail: 'Run screening again for a fresh recommendation.' });
              setSelected(current.id); setFilter('all'); setMessage('Screening reopened.');
            }} /> : <aside className="card empty-detail"><ClipboardCheck size={23} /><h2>Creator details</h2><p>Select a creator to see their evidence and make a decision.</p></aside>}
        </div>
      </div>
      <footer>Creator Desk <span>·</span> EveryLab take-home prototype <span>·</span>
        <button className="text-button reset" type="button" onClick={resetSample} disabled={busy.length > 0}>Reset sample</button>
      </footer>
    </main>
  </div>;
}

createRoot(document.getElementById('root')).render(<App />);
