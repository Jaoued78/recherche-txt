import fs from 'fs';
import path from 'path';

export default function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');

  const { q } = req.query;

  if (!q || q.trim() === '') {
    return res.status(400).json({ error: 'Paramètre de recherche manquant' });
  }

  const keyword = q.trim().toLowerCase();
  const dataDir = path.join(process.cwd(), 'data');
  const results = [];

  let files;
  try {
    files = fs.readdirSync(dataDir).filter(f => f.endsWith('.txt'));
  } catch {
    return res.status(500).json({ error: 'Dossier data introuvable' });
  }

  for (const file of files) {
    const filePath = path.join(dataDir, file);
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n');
    const matchingLines = [];

    lines.forEach((line, index) => {
      if (line.toLowerCase().includes(keyword)) {
        // Trouver toutes les positions du mot dans la ligne
        const highlighted = line.replace(
          new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'),
          match => `<mark>${match}</mark>`
        );
        matchingLines.push({
          lineNumber: index + 1,
          text: highlighted,
          raw: line.trim(),
        });
      }
    });

    if (matchingLines.length > 0) {
      results.push({
        file,
        matchCount: matchingLines.length,
        lines: matchingLines,
      });
    }
  }

  return res.status(200).json({
    keyword: q.trim(),
    totalFiles: files.length,
    totalMatches: results.reduce((sum, r) => sum + r.matchCount, 0),
    results,
  });
}
