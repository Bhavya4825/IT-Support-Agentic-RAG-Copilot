
const chat = document.getElementById('chat');
const form = document.getElementById('chatForm');
const question = document.getElementById('question');
const trace = document.getElementById('trace');
const sourceUsed = document.getElementById('sourceUsed');

// Convert different response formats into text
function toText(value = '') {
  if (typeof value === 'string') return value;

  if (value === null || value === undefined) return '';

  if (Array.isArray(value)) {
    return value.map(item => toText(item)).join('\n');
  }

  if (typeof value === 'object') {
    if (typeof value.text === 'string') return value.text;
    if (typeof value.content === 'string') return value.content;

    return JSON.stringify(value);
  }

  return String(value);
}

// Escape HTML safely
function escapeHtml(value = '') {
  const s = toText(value);

  return s.replace(/[&<>'"]/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;'
  }[c]));
}

function formatText(s = '') {
  return escapeHtml(s).replace(/\n/g, '<br>');
}

function addMessage(role, text, source = '', citations = []) {
  const wrap = document.createElement('div');
  wrap.className = `message ${role}`;

  const safeCitations = Array.isArray(citations) ? citations : [];

  const citeHtml = safeCitations.length
    ? `<div class="citations">
        <strong>Sources</strong><br>
        ${safeCitations.map(c => {
          const title = escapeHtml(c.title || 'Source');
          const url = toText(c.url);

          return url
            ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">${title}</a>`
            : title;
        }).join('<br>')}
       </div>`
    : '';

  wrap.innerHTML = `
    <div class="avatar">${role === 'user' ? 'You' : 'AI'}</div>
    <div class="bubble">
      ${formatText(text)}
      ${source ? `<div class="answer-source">Source: ${escapeHtml(source)}</div>` : ''}
      ${citeHtml}
    </div>
  `;

  chat.appendChild(wrap);
  chat.scrollTop = chat.scrollHeight;
}

function renderTrace(items = []) {
  const safeItems = Array.isArray(items) ? items : [];

  trace.innerHTML = safeItems.length
    ? safeItems.map(x =>
        `<div class="trace-item">${escapeHtml(x)}</div>`
      ).join('')
    : '<div class="empty">No trace.</div>';
}

async function askAgent(q) {
  addMessage('user', q);

  question.value = '';

  renderTrace(['Running LangGraph workflow...']);
  sourceUsed.textContent = 'Running';

  const btn = form.querySelector('button');
  btn.disabled = true;

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ question: q })
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.detail || 'Request failed');
    }

    addMessage(
      'assistant',
      data.answer,
      data.source_used,
      data.citations || []
    );

    renderTrace(data.trace || []);

    sourceUsed.textContent = toText(data.source_used) || 'Unknown';

  } catch (e) {
    addMessage('assistant', `Error: ${e.message}`);
    renderTrace(['Request failed']);
    sourceUsed.textContent = 'Error';

    console.error('Chat error:', e);

  } finally {
    btn.disabled = false;
  }
}

form.addEventListener('submit', e => {
  e.preventDefault();

  const q = question.value.trim();

  if (q) askAgent(q);
});

document.querySelectorAll('.example').forEach(b => {
  b.addEventListener('click', () => {
    askAgent(b.textContent.trim());
  });
});

const modal = document.getElementById('uploadModal');

document.getElementById('openUpload').onclick = () =>
  modal.classList.remove('hidden');

document.getElementById('closeUpload').onclick = () =>
  modal.classList.add('hidden');

document.getElementById('uploadBtn').onclick = async () => {
  const file = document.getElementById('fileInput').files[0];
  const key = document.getElementById('adminKey').value;
  const status = document.getElementById('uploadStatus');

  if (!file) {
    status.textContent = 'Choose a file first.';
    return;
  }

  status.textContent = 'Indexing document...';

  const fd = new FormData();
  fd.append('file', file);

  try {
    const r = await fetch('/api/ingest', {
      method: 'POST',
      headers: {
        'X-Admin-Key': key
      },
      body: fd
    });

    const d = await r.json();

    if (!r.ok) {
      throw new Error(d.detail || 'Upload failed');
    }

    status.textContent = `Indexed ${d.file}: ${d.chunks} chunks.`;

  } catch (e) {
    status.textContent = `Error: ${e.message}`;
  }
};
