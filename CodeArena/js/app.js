'use strict';

const titleField = byId('title');
const tabs = document.querySelectorAll('[data-view]');
const writers = {};
let current = 'html';

function setSaveStatus(saved, detail) {
  document.body.classList.toggle('saved', saved);
  byId('state').textContent = saved ? 'Saved' : 'Unsaved';
  byId('local').textContent = detail || (saved ? 'Saved locally' : 'Not saved');
}

function activate(id) {
  current = id;
  const stats = editorStats(byId(id));
  byId('language').textContent = languages[id];
  byId('language').style.color = 'var(--' + id + ')';
  byId('position').textContent = 'Ln ' + stats.line + ', Col ' + stats.column;
  byId('count').textContent = stats.count + (stats.count === 1 ? ' char' : ' chars');
  for (const key of Object.keys(languages)) {
    byId(key + '-panel').classList.toggle('active', key === id);
  }
}

function switchPanel(id) {
  for (const tab of tabs) {
    const match = tab.dataset.view === id;
    tab.setAttribute('aria-pressed', match);
    byId(tab.dataset.view + '-panel').classList.toggle('visible', match);
  }
  if (id !== 'output') activate(id);
}

for (const tab of tabs) {
  tab.onclick = () => switchPanel(tab.dataset.view);
}
for (const key of Object.keys(languages)) {
  writers[key] = bindEditor(key, activate, () => setSaveStatus(false));
}

function snapshot() {
  return {
    title: titleField.value.trim() || 'Untitled playground',
    html: byId('html').value,
    css: byId('css').value,
    js: byId('js').value
  };
}

function populate(data) {
  titleField.value = data.title;
  for (const key of Object.keys(writers)) writers[key](data[key]);
  switchPanel('html');
}

titleField.oninput = () => setSaveStatus(false);
titleField.onblur = () => { titleField.value = titleField.value.trim() || 'Untitled playground'; };

byId('save').onclick = () => {
  try {
    savePlayground(snapshot());
    setSaveStatus(true);
  } catch {
    setSaveStatus(false, 'Save failed');
    showDialog('Save failed', 'Your code is still in the editors. Check storage permission and available space before retrying.');
  }
};

byId('export').onclick = () => {
  try {
    const data = snapshot();
    const file = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    const safeName = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'playground';
    link.href = url;
    link.download = safeName + '.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSaveStatus(document.body.classList.contains('saved'), 'Exported JSON file');
  } catch {
    showDialog('Export failed', 'The playground could not be exported. Please try again in a supported browser.');
  }
};

byId('import').onclick = () => byId('import-file').click();
byId('import-file').onchange = async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  if (file.size > 1024 * 1024) {
    showDialog('Import failed', 'Choose a JSON file smaller than 1 MB.');
    return;
  }
  try {
    const data = parsePlayground(await file.text());
    populate(data);
    setSaveStatus(false, 'Imported — review, then Save');
  } catch {
    showDialog('Import failed', 'This file is not a valid CodeArena playground. It must contain a non-empty title (up to 64 characters) and string values for HTML, CSS and JavaScript. Your current code was not changed.');
  }
};

function runCode() {
  renderPreview(snapshot());
  switchPanel('output');
}
byId('run').onclick = runCode;
byId('refresh').onclick = runCode;
byId('reset').onclick = () => {
  showDialog('Reset playground?', 'Replace the title and all three editors with the starter example? The saved copy stays intact until you press Save.', () => {
    populate(starter);
    renderPreview(starter);
    setSaveStatus(false);
  });
};
byId('about').onclick = () => showDialog('CodeArena',
  'JIT ACM 15 Days Dev Challenge 2026 · Edit the three files and press Run. Save keeps one local playground. Import and Export transfer a JSON snapshot. Tab inserts two spaces. Ctrl/Cmd + Enter runs the code; Ctrl/Cmd + S saves it. Escape then Tab moves forward. Only run code you trust.');

// Keep common editor actions available without leaving the keyboard.
document.addEventListener('keydown', event => {
  if (event.isComposing || byId('dialog').open ||
      !(event.ctrlKey || event.metaKey) || event.altKey) return;
  const key = event.key.toLowerCase();
  if (key === 's') {
    event.preventDefault();
    byId('save').click();
  } else if (key === 'enter') {
    event.preventDefault();
    runCode();
  }
});

// When a desktop workspace narrows, retain the active editor or the output.
matchMedia('(max-width: 1024px)').addEventListener('change', event => {
  if (event.matches) switchPanel(document.activeElement === byId('preview') ? 'output' : current);
});

function start() {
  let saved = null;
  let error = false;
  try {
    saved = restorePlayground();
  } catch {
    error = true;
  }
  populate(saved || starter);
  setSaveStatus(Boolean(saved), error ? 'Restore failed' : '');
  // Review restored code before running it. Only the bundled example runs on load.
  if (saved) {
    renderPreview({
      html: '<p>Playground restored. Press Run to see your output.</p>',
      css: 'p {font: 16px system-ui; color: #475569; text-align: center; margin: 12vh auto}',
      js: ''
    });
  } else {
    renderPreview(starter);
  }
  if (error) showDialog('Could not restore', 'The saved data is unavailable or invalid. Saving the starter will replace the stored copy.');
}
start();
