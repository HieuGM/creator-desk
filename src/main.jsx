import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, ChevronDown, ChevronRight, CircleAlert,
  CircleCheck, ClipboardCheck, Clock3, Facebook, FlaskConical, History, Instagram, ListFilter,
  LoaderCircle, Music2, Pencil, Search, Send, Sparkles, SquareStack,
} from 'lucide-react';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/manrope';
import { program, candidates } from './data.js';
import { assessCreator, contactBlock, draftFollowUp, draftInvitation, initializeRecords, outreachUpdate, repeatedCopy } from './screening.js';
import { analyzeClips } from './semantic.js';
import './styles.css';

const storageKey = 'creator-desk-v2';
const statusLabels = {
  queued: 'To check', review: 'Needs review', hold: 'On hold', approved: 'Approved draft',
  contacted: 'Outreach logged', followed: 'Follow-up logged', replied: 'Quick call next',
  pass: 'Passed', failed: 'Check failed', running: 'Checking',
};
const filters = [
  ['all', 'All creators'], ['review', 'Needs review'], ['queued', 'To check'], ['hold', 'On hold'],
  ['approved', 'Approved drafts'], ['contacted', 'Outreach logged'], ['followed', 'Follow-up logged'],
  ['replied', 'Quick call next'], ['pass', 'Passed'], ['failed', 'Failed'],
];
const decisions = [
  { id: 'approved', label: 'Approve draft', detail: 'Save an invitation for this creator.' },
  { id: 'hold', label: 'On hold', detail: 'Record what needs to be checked first.' },
  { id: 'pass', label: 'Pass', detail: 'Record why this profile is closed.' },
];
const platforms = { TikTok: Music2, Instagram, Facebook };
const noteLength = 500;
const copyLength = 650;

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
  return initializeRecords(candidates, program);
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
  </ol> : <p className="muted">There are no checks or decisions yet.</p>;
}

function EvidenceForm({ record, onSave, onCancel, blocked }) {
  function save(event) {
    event.preventDefault();
    if (blocked) return;
    const fields = new FormData(event.currentTarget);
    const entry = (key) => String(fields.get(key) ?? '').trim();
    onSave({
      background: entry('background'), profileNote: entry('profileNote'),
      sampleTitle: entry('sampleTitle'), sampleNote: entry('sampleNote'),
      observedOn: entry('observedOn'), topic: entry('topic'), format: entry('format'),
    });
  }
  return <form className="editor" onSubmit={save} aria-label="Edit sample evidence">
    <h3>Edit sample evidence</h3>
    <label>Profile background<select name="background" defaultValue={record.background}>
      {['', ...program.backgrounds, 'Other'].map((value) => <option key={value} value={value}>{value || 'Unknown'}</option>)}
    </select></label>
    <label>Profile observation<textarea name="profileNote" rows="2" maxLength={noteLength} defaultValue={record.profileNote} /></label>
    <label>Clip title<input name="sampleTitle" maxLength={150} defaultValue={record.sampleTitle} /></label>
    <label>Clip observation<textarea name="sampleNote" rows="3" maxLength={noteLength} defaultValue={record.sampleNote} /></label>
    <div className="fields two">
      <label>Topic<select name="topic" defaultValue={record.topic}>
        {['', ...program.topics, 'fitness', 'other'].map((value) => <option key={value} value={value}>{value || 'Unknown'}</option>)}
      </select></label>
      <label>Format<select name="format" defaultValue={record.format}>
        {['', ...program.formats, 'montage', 'other'].map((value) => <option key={value} value={value}>{value || 'Unknown'}</option>)}
      </select></label>
    </div>
    <label>Evidence date<input type="date" name="observedOn" required defaultValue={record.observedOn} aria-describedby="date-help" /></label>
    <small id="date-help">The sample workspace uses December 22, 2026 as its reference date.</small>
    <div className="actions"><button className="button outline" type="button" onClick={onCancel}>Cancel</button><button className="button primary" type="submit" disabled={blocked}>Save evidence</button></div>
  </form>;
}

function OutreachPanel({ record, blocked, copyMatch, onOutreach, onReopen }) {
  const [followUp, setFollowUp] = useState(() => draftFollowUp(record));
  const repeat = record.followUpDue ? copyMatch(followUp) : null;
  if (record.status === 'replied') {
    return <div className="decision"><h3>Quick call next</h3><p className="saved-note">Confirm goals, availability and trial fit in conversation.</p></div>;
  }
  if (record.status === 'approved') {
    return <div className="decision">
      <div className="panel-section"><h3>Approved invitation</h3><Status status="approved" /></div>
      <p className="draft-copy">{record.draft}</p>
      {record.decisionNote && <p className="saved-note">{record.decisionNote}</p>}
      <button className="button primary full" type="button" onClick={() => onOutreach('initial')} disabled={blocked}><Send size={14} /> Simulate outreach</button>
      <div className="panel-section outreach-note"><p className="simulation-note">Records a sample touch in Activity.</p>
        <button className="text-button" type="button" onClick={onReopen} disabled={blocked}>Reopen review</button>
      </div>
    </div>;
  }
  return <div className="decision">
    <div className="panel-section"><h3>Reply tracking</h3><Status status={record.status} /></div>
    {record.status === 'contacted' && (record.followUpDue
      ? <form onSubmit={(event) => { event.preventDefault(); if (followUp.trim()) onOutreach('followup', followUp); }}>
        <label>Follow-up draft<textarea required rows="3" maxLength={copyLength} value={followUp} onChange={(event) => setFollowUp(event.target.value)} /></label>
        {repeat && <p className="model-warning" role="status">This copy already appears on {repeat}’s record. Edit it before continuing.</p>}
        <button className="button primary full" type="submit" disabled={blocked || !followUp.trim() || Boolean(repeat)}>Simulate one follow-up</button>
      </form>
      : <button className="button outline full" type="button" onClick={() => onOutreach('advance')} disabled={blocked}><Clock3 size={14} /> Simulate 24 hours without a reply</button>)}
    {record.status === 'followed' && <p className="saved-note">Follow-up limit reached for this creator.</p>}
    <button className="button outline full" type="button" onClick={() => onOutreach('reply')} disabled={blocked}>Log sample reply</button>
  </div>;
}

function ReviewPanel({ record, running, blocked, contactRestriction, copyMatch, onRun, onEvidence, onDecision, onOutreach, onReopen }) {
  const [view, setView] = useState('screening');
  const [editing, setEditing] = useState(false);
  const [decision, setDecision] = useState('');
  const [note, setNote] = useState('');
  const [copy, setCopy] = useState(() => draftInvitation(record, program));
  const decided = ['approved', 'pass', 'hold'].includes(record.status);
  const inOutreach = ['approved', 'contacted', 'followed', 'replied'].includes(record.status);
  const showChecks = record.assessment && !running;
  const noteRequired = Boolean(decision) && (decision !== 'approved' || record.assessment?.label !== 'Contact suggested');
  const repeat = decision === 'approved' ? copyMatch(copy) : null;
  return <aside className="panel card" aria-label="Creator details">
    <div className="panel-head">
      <span className="overline"><span className="live-dot" /> CREATOR DETAILS</span>
      <div className="profile"><Avatar record={record} large /><div><h2>{record.name}</h2><p>{record.handle} <span>·</span> {record.platform}</p></div></div>
      <div className="panel-switch">
        <button type="button" className={view === 'screening' ? 'active' : ''} aria-pressed={view === 'screening'} onClick={() => setView('screening')}><ClipboardCheck size={15} /> Review</button>
        <button type="button" className={view === 'history' ? 'active' : ''} aria-pressed={view === 'history'} onClick={() => { setView('history'); setEditing(false); }}><History size={15} /> Activity</button>
      </div>
    </div>
    <div className="panel-body">
      {view === 'history' ? <HistoryList history={record.history} /> : editing
        ? <EvidenceForm record={record} blocked={blocked} onCancel={() => setEditing(false)} onSave={(fields) => {
          onEvidence(fields);
          setCopy(draftInvitation({ ...record, ...fields }, program));
          setDecision('');
          setNote('');
          setEditing(false);
        }} />
        : <>
          <div className="panel-section"><h3>Contact recommendation</h3><span title="Profile review rubric" className="version">Rubric {program.rubric}</span></div>
          {running ? <div className="state-box" role="status"><LoaderCircle size={22} className="spin" /><div><strong>Checking creator evidence</strong><p>Comparing profile and clip signals with the scout brief.</p></div></div>
            : record.status === 'failed' ? <div className="state-box error" role="alert"><CircleAlert size={22} /><div><strong>Profile check couldn’t finish</strong><p>{record.error}</p></div></div>
              : showChecks ? <div className={`recommendation ${record.assessment.tone}`}><Sparkles size={19} /><div><strong>{record.assessment.label}</strong><p>{record.assessment.next}</p></div></div>
                : <div className="state-box"><Sparkles size={22} /><div><strong>Ready to check</strong><p>Look for a relevant clip or profile signal and check for duplicate contacts.</p></div></div>}
          {!running && !decided && !showChecks && <div className="actions left"><button type="button" className="button primary" onClick={onRun} disabled={blocked}><Sparkles size={15} />{record.status === 'failed' ? 'Retry checks' : 'Run checks'}</button></div>}

          {!running && <div className="evidence-block">
            <div className="panel-section"><h3>Evidence</h3>
              <button className="text-button" type="button" onClick={() => setEditing(true)} disabled={blocked || decided || inOutreach}><Pencil size={13} /> Edit</button>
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
              <li><div><strong>Profile observation</strong><p>{record.profileNote || 'No profile observation supplied.'}</p></div></li>
              <li><div><strong>{record.sampleTitle || 'Clip note'}</strong><p>{record.sampleNote || 'No clip note supplied.'}</p></div></li>
            </ul>}
            {showChecks && record.assessment.semanticUnavailable && <p className="model-warning">Local AI was unavailable. The rubric checks are ready to review.</p>}
          </div>}

          {record.status === 'review' && !running && <form className="decision" onSubmit={(event) => {
            event.preventDefault();
            if (!decision || (decision === 'approved' && (contactRestriction || repeat || !copy.trim()))) return;
            if (noteRequired && !note.trim()) {
              const field = event.currentTarget.elements.namedItem('decisionNote');
              field.setCustomValidity('Enter a decision note.');
              field.reportValidity();
              return;
            }
            onDecision(decision, note.trim(), copy.trim());
            setNote('');
            setDecision('');
          }}>
            <div className="panel-section"><h3>Your decision</h3><Status status="review" /></div>
            <label className="decision-select">Decision<select required value={decision} onChange={(event) => setDecision(event.target.value)}>
              <option value="" disabled>Choose a decision</option>
              {decisions.map((item) => <option key={item.id} value={item.id} disabled={item.id === 'approved' && Boolean(contactRestriction)}>{item.label}</option>)}
            </select></label>
            {contactRestriction && <p className="model-warning">Draft approval blocked. {contactRestriction.reason}</p>}
            {decision === 'approved' && <label className="decision-note">Invitation draft
              <textarea required value={copy} onChange={(event) => setCopy(event.target.value)} maxLength={copyLength} rows="4" />
            </label>}
            {repeat && <p className="model-warning" role="status">This copy already appears on {repeat}’s record. Edit it before approving.</p>}
            <label className="decision-note">Decision note {noteRequired ? '(required)' : '(optional)'}
              <textarea name="decisionNote" value={note} onChange={(event) => { event.target.setCustomValidity(''); setNote(event.target.value); }} placeholder={decisions.find(({ id }) => id === decision)?.detail ?? 'Add context for the team.'} required={noteRequired} maxLength={noteLength} rows="2" />
            </label>
            <button className="button primary full" type="submit" disabled={blocked || !decision || Boolean(repeat) || (decision === 'approved' && !copy.trim())}>Save decision <ArrowRight size={15} /></button>
          </form>}
          {inOutreach && <OutreachPanel record={record} onOutreach={onOutreach} onReopen={onReopen} blocked={blocked} copyMatch={copyMatch} />}
          {decided && !inOutreach && <div className="decision"><div className="panel-section"><h3>Decision saved</h3><Status status={record.status} /></div>
            {record.decisionNote && <p className="saved-note">{record.decisionNote}</p>}
            <button className="button outline full" type="button" onClick={onReopen} disabled={blocked}>Reopen review</button>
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
  const approvedCount = records.filter(({ status }) => status === 'approved').length;
  const shown = records.filter((record) => (filter === 'all' || record.status === filter)
    && `${record.name} ${record.handle} ${record.platform} ${record.topic} ${record.background}`.toLowerCase().includes(query.trim().toLowerCase()));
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
        const assessment = assessCreator(record, records, program);
        return { id, assessment, status: 'review', error: undefined, event: { title: 'Profile checks completed', detail: `${assessment.label} · rubric ${program.rubric}` } };
      } catch (error) {
        return { id, assessment: null, status: 'failed', error: error.message, event: { title: 'Profile checks failed', detail: error.message } };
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
    if (lock.current || !window.confirm('Reset the sample queue? This clears outreach activity, decisions and evidence edits in this browser.')) return;
    setRecords(initializeRecords(candidates, program));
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
          <p className="overline"><span className="live-dot" /> CREATOR OPS <span className="hero-slash">/</span> {program.name}</p>
          <h1 id="page-title">Scout to outreach</h1>
          <p className="hero-description">Turn promising creator profiles into reviewed invitations.</p>
          <details className="brief">
            <summary>Scout brief <ChevronDown size={15} /></summary>
            <div className="brief-content"><strong>{program.summary}</strong><p>Look for a relevant clip or profile experience. Confirm the remaining information in a quick call after a reply.</p></div>
          </details>
        </div>
        <button type="button" className="button hero-action" disabled={!queue.length || busy.length > 0} onClick={() => run(queue.map(({ id }) => id))}>
          {busy.length > 0 ? <LoaderCircle size={17} className="spin" /> : <Sparkles size={17} />} {busy.length ? 'Checking…' : 'Check pending'} <ArrowUpRight size={16} className="hero-arrow" />
        </button>
      </section>

      <section className="metrics" aria-label="Queue summary">
        {[
          [records.length, 'All creators', 'all', SquareStack, 'mint'],
          [reviewCount, 'Needs review', 'review', ClipboardCheck, 'yellow'],
          [records.filter(({ status }) => status === 'queued').length, 'To check', 'queued', Clock3, 'lavender'],
          [approvedCount, 'Approved drafts', 'approved', CircleCheck, 'sky'],
        ].map(([value, label, id, Icon, color]) => <button className="metric card" type="button" key={id} onClick={() => showFilter(id)} aria-pressed={filter === id}>
          <span className={`metric-icon ${color}`}><Icon size={19} /></span>
          <span className="metric-text"><strong>{value}</strong><span>{label}</span></span><ArrowDownRight className="metric-arrow" size={15} />
        </button>)}
      </section>
      <div className="notifications" aria-live="polite" role="status">{message && <span>{message}</span>}{storageIssue && <span>Progress can’t be saved in this browser. Keep this tab open.</span>}</div>

      <div className="workspace">
        <section className="queue card" aria-labelledby="queue-title">
          <div className="queue-heading"><div><h2 id="queue-title">Outreach queue</h2><p>Review source evidence, invitations and replies.</p></div><span className="counter">{shown.length} of {records.length}</span></div>
          <div className="queue-tools">
            <label className="search"><Search size={17} aria-hidden="true" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search creators" aria-label="Search creators" /></label>
            <label className="filter"><ListFilter size={17} aria-hidden="true" /><select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter by status">
              {filters.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select><ChevronDown size={14} aria-hidden="true" /></label>
          </div>
          {shown.length ? <div className="table-scroll"><table>
            <thead><tr><th scope="col">Creator</th><th scope="col" className="channel-col">Channel</th><th scope="col" className="background-col">Profile signal</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Details</span></th></tr></thead>
            <tbody>{shown.map((record) => <tr key={record.id} className={current?.id === record.id ? 'selected' : ''} onClick={(event) => {
              if (!event.target.closest('button')) selectCreator(record.id);
            }}>
              <th scope="row"><button className="creator-button" type="button" onClick={() => selectCreator(record.id)} aria-pressed={current?.id === record.id}>
                <Avatar record={record} /><span><strong>{record.name}</strong><small>{record.handle}</small></span>
              </button></th>
              <td className="channel-col"><Platform name={record.platform} /></td>
              <td className="background-col">{record.background || '—'}</td>
              <td><Status status={busy.includes(record.id) ? 'running' : record.status} /></td>
              <td className="row-arrow"><ChevronRight size={16} aria-hidden="true" /></td>
            </tr>)}</tbody>
          </table></div> : <div className="empty-queue"><Search size={24} /><h3>No creators match</h3><p>Try a different search or clear the status filter.</p><button className="button outline" type="button" onClick={() => showFilter('all')}>Clear filters</button></div>}
          <div className="queue-foot"><span><FlaskConical size={14} /> Fictional profiles and evidence</span><span>Outreach simulated</span></div>
        </section>
        <div ref={panelAnchor} className="detail-anchor">
          {current ? <ReviewPanel key={`${sampleVersion}-${current.id}`} record={current} running={busy.includes(current.id)} blocked={busy.length > 0} contactRestriction={contactBlock(current, records)} copyMatch={(copy) => repeatedCopy(current, records, copy)}
            onRun={() => run([current.id])}
            onEvidence={(fields) => {
              if (lock.current) return;
              updateRecord(current.id, { ...fields, status: 'queued', assessment: null, error: undefined }, { title: 'Sample evidence updated', detail: 'Run the profile checks again.' });
              setSelected(current.id); setFilter('all'); setQuery(''); setMessage('Evidence saved. Run the checks again.');
            }}
            onDecision={(decision, note, draft) => {
              if (lock.current) return;
              if (decision === 'approved' && (contactBlock(current, records) || !draft || repeatedCopy(current, records, draft))) return;
              updateRecord(current.id, { status: decision, decisionNote: note, draft: decision === 'approved' ? draft : undefined }, {
                title: statusLabels[decision],
                detail: decision === 'approved' ? [note, draft].filter(Boolean).join('\n\n') : note,
              });
              setSelected(current.id); setFilter('all'); setMessage(`${current.name}: ${statusLabels[decision].toLowerCase()}.`);
            }}
            onOutreach={(action, copy) => {
              if (lock.current) return;
              const update = outreachUpdate(current, records, action, copy);
              if (!update) { setMessage('This outreach action is blocked. Check the contact history and message.'); return; }
              const { title, detail, ...fields } = update;
              updateRecord(current.id, fields, { title, detail });
              setSelected(current.id); setFilter('all'); setMessage(`${title} for ${current.name}.`);
            }}
            onReopen={() => {
              if (lock.current) return;
              updateRecord(current.id, { status: 'queued', assessment: null, decisionNote: undefined, draft: undefined }, { title: 'Review reopened', detail: 'Run the checks for a fresh recommendation.' });
              setSelected(current.id); setFilter('all'); setMessage('Review reopened.');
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
