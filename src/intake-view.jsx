import React, { useEffect, useRef, useState } from 'react';
import { Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import { fileLimit, intakeTemplate, parseIntake } from './intake.js';

export function downloadFile(filename, content, type) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(new Blob([content], { type }));
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCsv(filename, csv) {
  downloadFile(filename, `\ufeff${csv}`, 'text/csv;charset=utf-8');
}

export default function IntakeDialog({ records, onClose, onImport }) {
  const dialog = useRef(null);
  const request = useRef(0);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [filename, setFilename] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { dialog.current.showModal(); }, []);

  async function read(file) {
    if (!file) return;
    const version = ++request.current;
    setPreview(null);
    setError('');
    setFilename(file.name);
    setLoading(true);
    try {
      if (file.size > fileLimit) throw new Error('Choose a CSV smaller than 512 KB.');
      const csv = await file.text();
      if (version === request.current) setPreview(parseIntake(csv, records));
    } catch (problem) {
      if (version === request.current) setError(problem.message);
    } finally {
      if (version === request.current) setLoading(false);
    }
  }

  return <dialog className="intake-dialog" ref={dialog} aria-labelledby="intake-title" onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <div className="intake-content">
      <div className="intake-heading">
        <div className="metric-icon mint"><FileSpreadsheet size={19} /></div>
        <div><h2 id="intake-title">Import creator profiles</h2><p>Upload a CSV from a scout list or Google Sheets.</p></div>
        <button className="icon-button" type="button" aria-label="Close import" onClick={onClose}><X size={19} /></button>
      </div>
      <p className="muted">Name, platform and handle are required. Add clip observations, capture dates and source links for evidence-based review.</p>
      <div className="intake-actions">
        <label className="button primary input-file"><Upload size={15} /> Choose CSV
          <input type="file" accept=".csv,text/csv" aria-label="Choose CSV" onChange={(event) => read(event.target.files[0])} />
        </label>
        <button className="button outline" type="button" onClick={() => downloadCsv('creator-desk-import-template.csv', intakeTemplate())}><Download size={15} /> Download template</button>
      </div>
      {loading && <p className="muted" role="status">Checking {filename}…</p>}
      {error && <div className="state-box error" role="alert">{error}</div>}
      {preview && <>
        <div className="intake-preview" aria-live="polite">
          <strong>{filename}</strong>
          <p>{preview.records.length} new · {preview.duplicates.length} duplicate · {preview.rejected.length} invalid</p>
          {preview.suppress.length > 0 && <p>{preview.suppress.length} matching account records will be opted out.</p>}
          {preview.records.length > 0 && <p>{preview.records.slice(0, 4).map(({ name }) => name).join(', ')}{preview.records.length > 4 ? ', …' : ''}</p>}
          {preview.rejected.length > 0 && <ul>{preview.rejected.slice(0, 4).map(({ row, reason }) => <li key={row}>Row {row}. {reason}</li>)}</ul>}
        </div>
        <button className="button primary" type="button" disabled={!preview.records.length && !preview.suppress.length}
          onClick={() => onImport(preview)}>Apply import</button>
      </>}
    </div>
  </dialog>;
}
