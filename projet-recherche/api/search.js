import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

// Emplacements possibles du dossier data selon la config Vercel
function candidateDirs() {
  const cwd = process.cwd();
  return [
    path.join(cwd, 'data'),
    path.join(HERE, '..', 'data'),
    path.join(HERE, 'data'),
    path.join(cwd, 'projet-recherche', 'data'),
    '/var/task/data',
  ];
}

function safeList(dir) {
  try { return fs.readdirSync(dir).slice(0, 30); } catch { return null; }
}

const EXTENSIONS = new Set(['.txt', '.sql', '.jsonl']);

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Lit un fichier en gérant BOM UTF-8 et UTF-16
function readText(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf[0] === 0xff && buf[1] === 0xfe) return buf.toString('utf16le').slice(1);
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) return buf.toString('utf-8').slice(1);
  return buf.toString('utf-8');
}

// Liste récursivement les .txt et .sql (insensible à la casse)
function listFiles(dir, base = '') {
  let out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = path.join(base, entry.name);
    if (entry.isDirectory()) {
      out = out.concat(listFiles(path.join(dir, entry.name), rel));
    } else if (EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      out.push(rel);
    }
  }
  return out;
}

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');
  // Pas de cache : les nouveaux fichiers doivent apparaître tout de suite
  res.setHeader('Cache-Control', 'no-store');

  const { q } = req.query;
  if (!q || q.trim() === '') {
    return res.status(400).json({ error: 'Paramètre de recherche manquant' });
  }

  const keyword = q.trim();
  const keywordLower = keyword.toLowerCase();
  const regex = new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  const results = [];

  let dataDir = null;
  let files = [];
  const tried = [];
  for (const dir of candidateDirs()) {
    try {
      files = listFiles(dir);
      dataDir = dir;
      break;
    } catch (e) {
      tried.push(`${dir} -> ${e.code || e.message}`);
    }
  }
  if (!dataDir) {
    return res.status(500).json({
      error: 'Dossier data introuvable',
      tried,
      cwd: process.cwd(),
      here: HERE,
      cwdContent: safeList(process.cwd()),
      hereContent: safeList(HERE),
      parentContent: safeList(path.join(HERE, '..')),
    });
  }

  for (const file of files) {
    let content;
    try {
      content = readText(path.join(dataDir, file));
    } catch {
      continue;
    }

    const matchingLines = [];
    let matchCount = 0;
    content.split(/\r?\n/).forEach((line, index) => {
      if (!line.toLowerCase().includes(keywordLower)) return;
      matchCount++;

      // Échappe le HTML, puis entoure chaque occurrence de <mark>
      let html = '';
      let last = 0;
      for (const m of line.matchAll(regex)) {
        html += escapeHtml(line.slice(last, m.index)) + `<mark>${escapeHtml(m[0])}</mark>`;
        last = m.index + m[0].length;
      }
      html += escapeHtml(line.slice(last));

      matchingLines.push({ lineNumber: index + 1, text: html, raw: line.trim() });
    });

    if (matchCount > 0) {
      results.push({
        file,
        type: path.extname(file).slice(1).toLowerCase(),
        matchCount,
        lines: matchingLines,
      });
    }
  }

  return res.status(200).json({
    keyword,
    totalFiles: files.length,
    totalMatches: results.reduce((sum, r) => sum + r.matchCount, 0),
    results,
  });
}
