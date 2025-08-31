// index.js (ES Module)
import express from 'express';

const app = express();
app.use(express.json({ limit: '200kb' }));

const MANDATORY_DISCLAIMER = 'Disclaimer: "This is not medical advice. Please consult a doctor."';

const escapeHtml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const extractTripleQuoted = (input) => {
  const m = /"""([\s\S]*?)"""/.exec(input);
  return m ? m[1].trim() : input.trim();
};

const stripExistingDisclaimer = (s) =>
  s.replace(/^\s*Disclaimer:.*$/gmi, '').trim();

const countWords = (s) =>
  (s.trim().match(/\b[\p{L}\p{N}’'-]+\b/gu) || []).length;

const applyInlineFormatting = (s) => {
  let out = escapeHtml(s);
  out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*(.+?)\*/g, '<em>$1</em>');
  return out;
};

const italicizePrecautionsSegment = (s) =>
  s.replace(/(Precautions:\s*)(.*)/i, (_m, p1, p2) => `*${p1}${p2}*`);

const renderMarkdownSubsetToHTML = (md) => {
  const lines = md.replace(/\r\n/g, '\n').split('\n').map(l => l.trim());
  let html = '';
  let inList = false;

  const closeList = () => { if (inList) { html += '</ul>'; inList = false; } };

  for (let raw of lines) {
    if (!raw) { closeList(); continue; }

    const isBullet = /^-\s+/.test(raw);
    raw = italicizePrecautionsSegment(raw);

    if (isBullet) {
      if (!inList) { html += '<ul>'; inList = true; }
      const content = raw.replace(/^-+\s+/, '');
      html += `<li>${applyInlineFormatting(content)}</li>`;
    } else {
      closeList();
      html += `<p>${applyInlineFormatting(raw)}</p>`;
    }
  }
  closeList();
  return html;
};

const buildResponseHTML = (bodyHTML) => `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Rendered</title>
<style>
  body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;line-height:1.5;padding:16px;max-width:760px;margin:auto}
  ul{padding-left:1.25rem;margin:0.5rem 0} li{margin:0.4rem 0}
  p{margin:0.5rem 0}
  strong{font-weight:700}
  em{font-style:italic}
  .disclaimer{margin-top:0.75rem;font-size:0.95em;opacity:.85}
</style></head>
<body>
${bodyHTML}
<p class="disclaimer">${escapeHtml(MANDATORY_DISCLAIMER)}</p>
</body></html>`;

app.post('/render', (req, res) => {
  try {
    if (typeof req.body.text !== 'string') {
      return res.status(400).json({ error: 'Send { "text": """your text""" }' });
    }

    let md = extractTripleQuoted(req.body.text);
    md = stripExistingDisclaimer(md);

    const disclaimerWords = countWords(MANDATORY_DISCLAIMER);
    const contentWords = countWords(md);
    const maxContentWords = Math.max(0, 200 - disclaimerWords);

    if (contentWords > maxContentWords) {
      return res.status(400).json({
        error: `Content too long. Max ${maxContentWords} words.`,
        got: contentWords
      });
    }

    const bodyHTML = renderMarkdownSubsetToHTML(md);
    res.type('html').send(buildResponseHTML(bodyHTML));
  } catch (e) {
    res.status(500).json({ error: 'Failed to render text', detail: String(e) });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
