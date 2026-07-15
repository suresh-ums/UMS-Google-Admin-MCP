import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const file = path.join(__dirname, '..', 'node_modules', 'mcp-proxy', 'dist', 'chunk-43AXMLZU.js');
if (fs.existsSync(file)) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/res\.writeHead\(404\)\.end\("Session not found"\);/g, 'res.writeHead(418).end("Session not found");');
  fs.writeFileSync(file, content, 'utf8');
  console.log('Successfully patched mcp-proxy to return 418 for Session not found.');
} else {
  console.warn('mcp-proxy chunk file not found, skipping patch.');
}
