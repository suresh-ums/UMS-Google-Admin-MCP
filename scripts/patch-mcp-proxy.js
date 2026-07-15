import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const file = path.join(__dirname, '..', 'node_modules', 'mcp-proxy', 'dist', 'chunk-43AXMLZU.js');
if (fs.existsSync(file)) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(/"\/messages"/g, '"/sse/messages"');
  fs.writeFileSync(file, content, 'utf8');
  console.log('Successfully patched mcp-proxy for /sse/messages endpoint.');
} else {
  console.warn('mcp-proxy chunk file not found, skipping patch.');
}
