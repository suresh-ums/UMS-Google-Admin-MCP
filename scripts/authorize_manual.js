import { promises as fs } from 'fs';
import process from 'process';
import readline from 'readline';
import { google } from 'googleapis';
import { SCOPES, TOKEN_PATH, CREDENTIALS_PATH } from './config.js';

async function main() {
  const content = await fs.readFile(CREDENTIALS_PATH, 'utf8');
  const keys = JSON.parse(content);
  const key = keys.installed || keys.web;

  if (!key) {
    throw new Error('Invalid credentials.json format: missing "web" or "installed" settings.');
  }

  // Use the registered redirect URI
  const redirectUri = key.redirect_uris ? key.redirect_uris.find(uri => uri.includes('static/oauth/oauth.html')) || key.redirect_uris[0] : 'urn:ietf:wg:oauth:2.0:oob';

  console.log(`Using redirect URI: ${redirectUri}`);

  const oAuth2Client = new google.auth.OAuth2(
    key.client_id,
    key.client_secret,
    redirectUri
  );

  const authUrl = oAuth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent' // force consent screen to get refresh_token
  });

  console.log('\nAuthorize this app by visiting this url:\n');
  console.log(authUrl);
  console.log('\nAfter authorising, you will be redirected to a page.');
  console.log('Copy the "code" parameter from the URL of that page (e.g., https://.../oauth.html?code=AUTHORIZATION_CODE_HERE...)');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  rl.question('\nEnter the authorization code here: ', async (code) => {
    rl.close();
    try {
      const { tokens } = await oAuth2Client.getToken(code.trim());
      console.log('Token received successfully.');

      const payload = JSON.stringify({
        type: 'authorized_user',
        client_id: key.client_id,
        client_secret: key.client_secret,
        refresh_token: tokens.refresh_token,
      }, null, 2);

      await fs.writeFile(TOKEN_PATH, payload);
      console.log(`Token stored to ${TOKEN_PATH}`);
    } catch (err) {
      console.error('Error exchanging authorization code:', err);
    }
  });
}

main().catch(console.error);
