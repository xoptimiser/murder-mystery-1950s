import { writeFile } from 'fs/promises';
import { resolve } from 'path';
import { parseAllCharacters, loadConfig } from './parse_characters.js';

const PROJECT_DIR = resolve(import.meta.dirname, '..');

function esc(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildNameBadges(characters) {
  const active = characters.filter(c => c.isActive);
  let badgesHtml = '';

  for (const char of active) {
    badgesHtml += `
    <div class="badge">
      <div class="badge-org">MANGANO CRIME FAMILY</div>
      <div class="badge-name">${esc(char.name)}</div>
      <div class="badge-role">${esc(char.role)}</div>
      <div class="badge-player">${esc(char.player)}</div>
      <div class="badge-team">${esc(char.team)}</div>
    </div>`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Name Badges</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700;900&family=Crimson+Text:ital,wght@0,400;0,600;1,400&display=swap');

  * { margin: 0; padding: 0; box-sizing: border-box; }

  body {
    font-family: 'Crimson Text', Georgia, serif;
    background: white;
  }

  .badges-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 0;
    max-width: 8.5in;
    margin: 0 auto;
  }

  .badge {
    width: 4.25in;
    height: 3in;
    border: 1px dashed #ccc;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 0.5in 0.3in;
    page-break-inside: avoid;
  }

  .badge-org {
    font-family: 'Playfair Display', serif;
    font-size: 0.5rem;
    letter-spacing: 4px;
    text-transform: uppercase;
    color: #666;
    margin-bottom: 0.3rem;
  }

  .badge-name {
    font-family: 'Playfair Display', serif;
    font-size: 1.4rem;
    font-weight: 900;
    color: #1a1a1a;
    margin-bottom: 0.2rem;
  }

  .badge-role {
    font-size: 0.75rem;
    font-style: italic;
    color: #555;
    margin-bottom: 0.3rem;
  }

  .badge-player {
    font-size: 0.85rem;
    color: #333;
    font-weight: 600;
    margin-bottom: 0.15rem;
  }

  .badge-team {
    font-size: 0.65rem;
    color: #888;
    letter-spacing: 1px;
  }

  @media print {
    body { background: white; }
    .badges-grid { max-width: none; }
    .badge { border: 1px dashed #ccc; }
  }
</style>
</head>
<body>
<div class="badges-grid">
${badgesHtml}
</div>
</body>
</html>`;
}

function buildPrintablePackets(characters) {
  const active = characters.filter(c => c.isActive);
  let packetsHtml = '';

  for (const char of active) {
    const backstoryHtml = esc(char.backstory).replace(/\n\n/g, '</p><p>');
    const alibiHtml = esc(char.alibi).replace(/\n\n/g, '</p><p>');
    const whatYouKnowHtml = esc(char.whatYouKnow)
      .split('\n')
      .filter(line => line.trim().startsWith('-'))
      .map(line => `<li>${line.replace(/^-\s*/, '')}</li>`)
      .join('');
    const secretHtml = esc(char.secret).replace(/\n\n/g, '</p><p>');

    const conspiratorLabel = char.isMurderer ? '<div class="conspirator-label">YOU ARE THE MURDERER</div>'
      : char.isConspirator ? '<div class="conspirator-label">YOU ARE AN ACCOMPLICE</div>'
      : '';

    packetsHtml += `
    <div class="packet-page page-front">
      <div class="packet-header">
        <div class="packet-org">MANGANO CRIME FAMILY - CONFIDENTIAL DOSSIER</div>
        <h2>${esc(char.name)}</h2>
        <div class="packet-role">${esc(char.role)}</div>
        <div class="packet-player">Player: ${esc(char.player)} | ${esc(char.team)}</div>
        ${conspiratorLabel}
      </div>
      <div class="packet-section">
        <h3>Your Backstory</h3>
        <p>${backstoryHtml}</p>
      </div>
      <div class="packet-section">
        <h3>Your Alibi</h3>
        <div class="alibi-box"><p>${alibiHtml}</p></div>
      </div>
      <div class="packet-section">
        <h3>What You Know</h3>
        <ul>${whatYouKnowHtml}</ul>
      </div>
      <div class="packet-section">
        <h3>Your Secret</h3>
        <div class="secret-box"><p>${secretHtml}</p></div>
      </div>
    </div>

    <div class="packet-page page-back">
      <div class="instructions-header">
        <h2>How the Game Works</h2>
      </div>
      <div class="step"><strong>Step 1: Team Meeting</strong> - Share everything with your team: alibi, what you know, and your secret. Full disclosure within the team.</div>
      <div class="step"><strong>Step 2: Crime Scene</strong> - Each team examines the crime scene with the detective. While waiting, mingle and trade information across teams.</div>
      <div class="step"><strong>Step 3: Card Game</strong> - Play Higher or Lower to earn interrogation tokens. Tokens force someone from another team to reveal their secret.</div>
      <div class="step"><strong>Step 4: Cross-Examination</strong> - Each team picks one person from another team to grill publicly. They must reveal everything.</div>
      <div class="step"><strong>Step 5: Final Accusation</strong> - Name the killer, accomplices, and explain how it was done.</div>
      <div class="rules">
        <h3>Ground Rules</h3>
        <ul>
          <li><strong>Tell the truth.</strong> When you share, it has to be the truth. You choose when and who, but no lying.</li>
          <li><strong>Secrets stay within your team</strong> unless revealed through tokens or cross-examination.</li>
          <li><strong>Be honest when forced.</strong> Interrogation tokens and cross-examination require truthful answers.</li>
          <li><strong>Stay in character.</strong> Use character names. It makes everything better.</li>
        </ul>
      </div>
    </div>`;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Printable Character Packets</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700;900&family=Crimson+Text:ital,wght@0,400;0,600;1,400&display=swap');

  * { margin: 0; padding: 0; box-sizing: border-box; }

  body {
    font-family: 'Crimson Text', Georgia, serif;
    font-size: 10pt;
    line-height: 1.4;
    color: #1a1a1a;
    background: white;
  }

  .packet-page {
    width: 8.5in;
    min-height: 11in;
    padding: 0.5in 0.6in;
    margin: 0 auto;
    page-break-after: always;
    position: relative;
  }

  .packet-header {
    text-align: center;
    margin-bottom: 0.3in;
    border-bottom: 2px solid #1a1a1a;
    padding-bottom: 0.15in;
  }

  .packet-org {
    font-size: 7pt;
    letter-spacing: 3px;
    text-transform: uppercase;
    color: #666;
    margin-bottom: 0.1in;
  }

  .packet-header h2 {
    font-family: 'Playfair Display', serif;
    font-size: 18pt;
    font-weight: 900;
  }

  .packet-role {
    font-style: italic;
    color: #555;
    font-size: 10pt;
  }

  .packet-player {
    font-size: 9pt;
    color: #333;
    margin-top: 0.05in;
  }

  .conspirator-label {
    font-family: 'Playfair Display', serif;
    font-size: 11pt;
    font-weight: 900;
    color: #8b0000;
    letter-spacing: 2px;
    margin-top: 0.1in;
  }

  .packet-section {
    margin-bottom: 0.15in;
  }

  .packet-section h3 {
    font-family: 'Playfair Display', serif;
    font-size: 11pt;
    font-weight: 700;
    border-bottom: 1px solid #ccc;
    padding-bottom: 2px;
    margin-bottom: 0.05in;
  }

  .packet-section p {
    margin-bottom: 0.05in;
  }

  .packet-section ul {
    margin-left: 0.2in;
    margin-bottom: 0.05in;
  }

  .packet-section li {
    margin-bottom: 2px;
  }

  .alibi-box {
    border-left: 3px solid #8b0000;
    padding: 0.05in 0.1in;
    font-style: italic;
    background: #f9f9f9;
  }

  .secret-box {
    border: 1px solid #ddd;
    padding: 0.05in 0.1in;
    background: #faf5f5;
  }

  /* Back page - instructions */
  .instructions-header {
    text-align: center;
    margin-bottom: 0.3in;
    border-bottom: 2px solid #1a1a1a;
    padding-bottom: 0.15in;
  }

  .instructions-header h2 {
    font-family: 'Playfair Display', serif;
    font-size: 16pt;
    font-weight: 900;
  }

  .step {
    margin-bottom: 0.15in;
    font-size: 10pt;
    line-height: 1.5;
  }

  .rules {
    margin-top: 0.25in;
    border-top: 1px solid #ccc;
    padding-top: 0.15in;
  }

  .rules h3 {
    font-family: 'Playfair Display', serif;
    font-size: 11pt;
    margin-bottom: 0.1in;
  }

  .rules ul {
    margin-left: 0.2in;
  }

  .rules li {
    margin-bottom: 0.05in;
    line-height: 1.5;
  }

  @media print {
    body { background: white; }
    .packet-page { margin: 0; padding: 0.5in; }
  }
</style>
</head>
<body>
${packetsHtml}
</body>
</html>`;
}

async function main() {
  console.log('Loading config...');
  const config = await loadConfig();

  console.log('Parsing characters...');
  const characters = await parseAllCharacters(config);

  // Generate name badges
  const badgesHtml = buildNameBadges(characters);
  const badgesPath = resolve(PROJECT_DIR, 'printables', 'name_badges.html');
  await writeFile(badgesPath, badgesHtml);
  console.log(`Generated printables/name_badges.html (${characters.filter(c => c.isActive).length} badges)`);

  // Generate printable packets
  const packetsHtml = buildPrintablePackets(characters);
  const packetsPath = resolve(PROJECT_DIR, 'printable_packets.html');
  await writeFile(packetsPath, packetsHtml);
  console.log(`Generated printable_packets.html (${characters.filter(c => c.isActive).length} packets)`);
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
