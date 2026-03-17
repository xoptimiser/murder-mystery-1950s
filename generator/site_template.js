import { marked } from 'marked';

/**
 * Build a complete self-contained HTML document for a single character's web page.
 * Config-driven: detective name, conspirator player names, and cast count are parameterized.
 */
export function buildHtml(character, allCharacters, summaries, storyText, instructionsText, conspiratorBriefingHtml, config) {
  const castHtml = buildCastList(character, allCharacters, summaries);
  const characterContentHtml = buildCharacterSection(character);

  // Get active character count for cast intro
  const activeCount = allCharacters.filter(c => c.isActive).length;
  const totalCount = allCharacters.length;
  const castIntroText = `${numberToWord(totalCount)} souls connected to the Mangano family. One of them, possibly more, is responsible for the Boss's death.`;

  // Get conspirator player names for the "FOR YOUR EYES ONLY" line
  const conspiratorNames = config.assignments
    .filter(a => a.conspirator_role)
    .map(a => a.player_name.split(' ')[0]);
  const conspiratorWarning = `FOR YOUR EYES ONLY: ${conspiratorNames.join(', ')}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex, nofollow">
<title>${escapeHtml(character.name)} - Confidential Dossier</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400&family=Crimson+Text:ital,wght@0,400;0,600;0,700;1,400&display=swap">
<style>
${CSS}
</style>
</head>
<body>

<!-- COVER -->
<div class="section cover-page">
  <div class="cover-border">
    <div class="cover-stamp">CONFIDENTIAL</div>
    <div class="cover-top-label">MANGANO CRIME FAMILY</div>
    <div class="cover-divider"></div>
    <div class="cover-title">CONFIDENTIAL DOSSIER</div>
    <div class="cover-divider"></div>
    <div class="cover-character-name">${escapeHtml(character.name)}</div>
    <div class="cover-role">${escapeHtml(character.role)}</div>
    <div class="cover-divider-thin"></div>
    <div class="cover-player">Prepared for: <strong>${escapeHtml(character.player)}</strong></div>
    <div class="cover-team">${escapeHtml(character.team)}</div>
    <div class="cover-divider"></div>
    <div class="cover-warning">DO NOT SHARE THIS DOCUMENT<br>CONTENTS ARE FOR YOUR EYES ONLY</div>
  </div>
</div>

<!-- THE STORY -->
<div class="section">
  <h1 class="section-title">What You Need to Know</h1>
  <div class="ornamental-divider"></div>
  <div class="story-text">
    ${storyText}
  </div>
</div>

<!-- GAME INSTRUCTIONS -->
<div class="section">
  <h1 class="section-title">How the Game Works</h1>
  <div class="ornamental-divider"></div>
  <div class="instructions-text">
    ${instructionsText}
  </div>
</div>

<!-- YOUR CHARACTER -->
${characterContentHtml}

<!-- CAST OF SUSPECTS -->
<div class="section">
  <h1 class="section-title">Cast of Suspects</h1>
  <div class="ornamental-divider"></div>
  <p class="cast-intro">${castIntroText}</p>
  ${castHtml}
</div>

${character.isConspirator ? `
<!-- CONSPIRATOR BRIEFING -->
<div class="section">
  <div class="conspirator-header">
    <div class="conspirator-stamp">TOP SECRET</div>
    <h1 class="section-title">Conspirator Briefing</h1>
    <div class="ornamental-divider"></div>
    <p class="conspirator-warning">${conspiratorWarning}</p>
  </div>
  <div class="conspirator-callout">
    <strong>YOU ARE ONE OF THE MURDERERS.</strong>
    You, along with ${getCoConspirators(character.name)}, conspired to kill Boss Mangano. The rest of this briefing explains what happened and how to play your role.
  </div>
  <div class="conspirator-content">
    ${conspiratorBriefingHtml}
  </div>
</div>
` : ''}

</body>
</html>`;
}

/**
 * Build a self-contained HTML interview report for an NPC (deceased/missing) character.
 * Styled as a 1951 NYPD typewriter police report.
 */
export function buildInterviewReportHtml(character, allCharacters, summaries, config) {
  const backstoryHtml = marked.parse(character.backstory);
  const alibiHtml = marked.parse(character.alibi);
  const whatYouKnowHtml = marked.parse(character.whatYouKnow);
  const secretHtml = marked.parse(character.secret);
  const relationshipsHtml = marked.parse(character.relationships);

  const isDeceased = character.status === 'Deceased';
  const statusLabel = isDeceased ? 'DECEASED' : 'MISSING';
  const statusClass = isDeceased ? 'status-deceased' : 'status-missing';

  // Get detective last name for case meta
  const detectiveName = config.detective_name || 'The Detective';
  const detectiveLastName = detectiveName.split(' ').pop();

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex, nofollow">
<title>${escapeHtml(character.name)} - Interview Report</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&display=swap">
<style>
${INTERVIEW_CSS}
</style>
</head>
<body>

<div class="report">
  <div class="dept-header">
    <div class="dept-name">NEW YORK POLICE DEPARTMENT</div>
    <div class="dept-bureau">HOMICIDE BUREAU</div>
    <div class="dept-doc-type">INTERVIEW REPORT</div>
    <hr class="header-rule">
    <div class="case-meta">CASE NO: 51-0315 &nbsp;|&nbsp; DATE: March 15, 1951 &nbsp;|&nbsp; DET: ${escapeHtml(detectiveLastName)}</div>
  </div>

  <div class="subject-header">
    ${character.photoBase64 ? `<div class="subject-photo"><img src="${character.photoBase64}" alt="${escapeHtml(character.name)}" loading="lazy"></div>` : ''}
    <div class="subject-info">
      <div class="subject-name">${escapeHtml(character.name)}</div>
      <div class="subject-role">${escapeHtml(character.role)}</div>
      <div class="status-badge ${statusClass}">${statusLabel}</div>
    </div>
  </div>

  <hr class="section-rule">

  <div class="report-section">
    <h3>BACKGROUND</h3>
    ${backstoryHtml}
  </div>

  <hr class="section-rule">

  <div class="report-section">
    <h3>STATED ALIBI</h3>
    <blockquote class="alibi-quote">
      ${alibiHtml}
    </blockquote>
  </div>

  <hr class="section-rule">

  <div class="report-section">
    <h3>STATEMENTS MADE DURING INTERVIEW</h3>
    ${whatYouKnowHtml}
  </div>

  <hr class="section-rule">

  <div class="report-section">
    <div class="confidential-stamp">CONFIDENTIAL</div>
    <h3>CONFIDENTIAL DISCLOSURE</h3>
    <div class="confidential-box">
      ${secretHtml}
    </div>
  </div>

  <hr class="section-rule">

  <div class="report-section">
    <h3>KNOWN ASSOCIATES</h3>
    ${relationshipsHtml}
  </div>

  <div class="report-footer">
    <hr class="header-rule">
    <div class="footer-text">END OF REPORT - FILE COPY</div>
  </div>
</div>

</body>
</html>`;
}

function buildCharacterSection(character) {
  const backstoryHtml = marked.parse(character.backstory);
  const alibiHtml = marked.parse(character.alibi);
  const whatYouKnowHtml = marked.parse(character.whatYouKnow);
  const secretHtml = marked.parse(character.secret);
  const relationshipsHtml = marked.parse(character.relationships);
  return `
<div class="section">
  <h1 class="section-title">Your Character</h1>
  <div class="ornamental-divider"></div>

  <div class="character-header">
    ${character.photoBase64 ? `<div class="character-photo-frame"><img src="${character.photoBase64}" class="character-photo" alt="${escapeHtml(character.player)}" loading="lazy"></div>` : ''}
    <div class="character-header-text">
      <h2 class="character-name">${escapeHtml(character.name)}</h2>
      <p class="character-role">${escapeHtml(character.role)}</p>
      <p class="character-team">${escapeHtml(character.team)}</p>
      ${character.isMurderer ? '<div class="conspirator-role-label">YOU ARE THE MURDERER</div>' : character.isConspirator ? '<div class="conspirator-role-label">YOU ARE AN ACCOMPLICE</div>' : ''}
    </div>
  </div>

  <div class="character-section">
    <h3>Your Backstory</h3>
    ${backstoryHtml}
  </div>

  <div class="character-section">
    <h3>Your Alibi</h3>
    <div class="alibi-box">
      ${alibiHtml}
    </div>
  </div>

  <div class="character-section">
    <h3>What You Know</h3>
    ${whatYouKnowHtml}
  </div>

  <div class="section-separator"></div>

  <div class="character-section">
    <h3>Your Secret</h3>
    <div class="secret-box">
      ${secretHtml}
    </div>
  </div>

  <div class="character-section">
    <h3>Key Relationships</h3>
    ${relationshipsHtml}
  </div>
</div>`;
}

function buildCastList(currentCharacter, allCharacters, summaries) {
  const teamGroups = {};
  for (const char of allCharacters) {
    if (!teamGroups[char.team]) teamGroups[char.team] = [];
    teamGroups[char.team].push(char);
  }

  const TEAM_ORDER = ['The Waterfront Crew (Team 1)', 'The Velvet Curtain (Team 2)', 'The Inner Circle (Team 3)'];
  const otherTeams = TEAM_ORDER.filter(t => t !== currentCharacter.team);
  const teamOrder = [currentCharacter.team, ...otherTeams];

  let html = '<div class="cast-grid">';
  for (const team of teamOrder) {
    const members = (teamGroups[team] || []).sort((a, b) => a.name.localeCompare(b.name));
    const isMyTeam = team === currentCharacter.team;
    html += `<div class="team-group">`;
    html += `<div class="team-header">${escapeHtml(team)}${isMyTeam ? ' <span class="team-yours">(Your Team)</span>' : ''}</div>`;

    for (const char of members) {
      const isCurrentPlayer = char.player && char.player === currentCharacter.player;
      const isNpc = !char.isActive;
      const summary = summaries[char.name] || '';
      const npcClass = isNpc ? ' cast-card-npc' : '';
      const statusBadge = isNpc
        ? ` <span class="cast-status cast-status-${(char.status || 'missing').toLowerCase()}">${(char.status || 'MISSING').toUpperCase()}</span>`
        : '';
      const playerLine = isNpc
        ? `<div class="cast-player">${escapeHtml(char.role)}</div>`
        : `<div class="cast-player">${escapeHtml(char.player)}, ${escapeHtml(char.role)}</div>`;
      html += `
      <div class="cast-card ${isCurrentPlayer ? 'cast-card-highlight' : ''}${npcClass}">
        <div class="cast-card-left">
          ${(char.castPhotoBase64 || char.photoBase64) ? `<img src="${char.castPhotoBase64 || char.photoBase64}" class="cast-photo${isNpc ? ' cast-photo-npc' : ''}" alt="${escapeHtml(char.name)}" loading="lazy">` : '<div class="cast-photo-placeholder"></div>'}
        </div>
        <div class="cast-card-right">
          <div class="cast-name">${escapeHtml(char.name)}${isCurrentPlayer ? ' <span class="cast-you">(YOU)</span>' : ''}${statusBadge}</div>
          ${playerLine}
          <div class="cast-summary">${escapeHtml(summary)}</div>
        </div>
      </div>`;
    }
    html += '</div>';
  }
  html += '</div>';
  return html;
}

const CO_CONSPIRATORS = {
  'Marco "The Hammer" Martello': ['Nina Rossetti', 'Tommy "Two-Tone" Torino'],
  'Nina Rossetti': ['Marco "The Hammer" Martello', 'Tommy "Two-Tone" Torino'],
  'Tommy "Two-Tone" Torino': ['Marco "The Hammer" Martello', 'Nina Rossetti'],
};

function getCoConspirators(characterName) {
  const others = CO_CONSPIRATORS[characterName];
  if (!others) return '';
  return others.join(' and ');
}

function numberToWord(n) {
  const words = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen',
    'Eighteen', 'Nineteen', 'Twenty', 'Twenty-one', 'Twenty-two', 'Twenty-three'];
  return words[n] || String(n);
}

function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const CSS = `
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  font-family: 'Crimson Text', Georgia, 'Times New Roman', serif;
  font-size: 1rem;
  line-height: 1.55;
  color: #2a1a0a;
  background: #f4eed5;
  -webkit-text-size-adjust: 100%;
}

body {
  max-width: 720px;
  margin: 0 auto;
  width: 100%;
  padding: 0 1rem;
}

.section {
  padding: 2rem 0;
  position: relative;
  background:
    linear-gradient(135deg, rgba(180,160,120,0.08) 0%, transparent 50%),
    linear-gradient(225deg, rgba(180,160,120,0.06) 0%, transparent 50%),
    transparent;
}

.section + .section {
  border-top: 2px solid #c4b89a;
}

/* ---- COVER ---- */
.cover-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 3rem 0;
}

.cover-border {
  border: 3px double #2a1a0a;
  padding: 3rem 2rem;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  position: relative;
}

.cover-stamp {
  position: absolute;
  top: 2rem;
  right: 1rem;
  font-family: 'Playfair Display', serif;
  font-size: 1.75rem;
  font-weight: 900;
  color: rgba(180, 30, 30, 0.18);
  transform: rotate(-18deg);
  letter-spacing: 6px;
  border: 4px solid rgba(180, 30, 30, 0.18);
  padding: 4px 18px;
  pointer-events: none;
}

.cover-top-label {
  font-family: 'Playfair Display', serif;
  font-size: 0.625rem;
  letter-spacing: 6px;
  text-transform: uppercase;
  color: #5a4a3a;
  margin-bottom: 1rem;
}

.cover-title {
  font-family: 'Playfair Display', serif;
  font-size: 1.875rem;
  font-weight: 900;
  letter-spacing: 3px;
  text-transform: uppercase;
  color: #2a1a0a;
  margin: 0.75rem 0;
}

.cover-character-name {
  font-family: 'Playfair Display', serif;
  font-size: 1.375rem;
  font-weight: 700;
  color: #2a1a0a;
  margin-top: 0.5rem;
}

.cover-role {
  font-family: 'Crimson Text', serif;
  font-size: 0.875rem;
  font-style: italic;
  color: #5a4a3a;
  margin-top: 0.25rem;
}

.cover-player {
  font-size: 0.9375rem;
  color: #2a1a0a;
  margin-top: 0.5rem;
}

.cover-team {
  font-size: 0.75rem;
  color: #5a4a3a;
  margin-top: 0.25rem;
  font-style: italic;
}

.cover-warning {
  font-family: 'Playfair Display', serif;
  font-size: 0.625rem;
  letter-spacing: 3px;
  text-transform: uppercase;
  color: #8b2020;
  margin-top: 0.5rem;
  line-height: 1.8;
}

.cover-divider {
  width: min(80%, 300px);
  height: 2px;
  background: linear-gradient(90deg, transparent, #2a1a0a, transparent);
  margin: 0.75rem auto;
}

.cover-divider-thin {
  width: min(60%, 200px);
  height: 1px;
  background: linear-gradient(90deg, transparent, #8a7a6a, transparent);
  margin: 0.75rem auto;
}

/* ---- SECTION TITLES ---- */
.section-title {
  font-family: 'Playfair Display', serif;
  font-size: 1.5rem;
  font-weight: 900;
  text-align: center;
  color: #2a1a0a;
  margin-bottom: 0.25rem;
  letter-spacing: 1px;
}

.ornamental-divider {
  width: min(60%, 250px);
  height: 2px;
  background: linear-gradient(90deg, transparent, #2a1a0a, transparent);
  margin: 0 auto 1rem;
}

/* ---- SECTION SEPARATOR (replaces page breaks) ---- */
.section-separator {
  width: min(40%, 160px);
  height: 1px;
  background: linear-gradient(90deg, transparent, #c4b89a, transparent);
  margin: 1.5rem auto;
}

/* ---- STORY ---- */
.story-text {
  font-size: 1.05rem;
  line-height: 1.7;
  text-align: justify;
}

.story-text p {
  margin-bottom: 1rem;
}

/* ---- INSTRUCTIONS ---- */
.instructions-text {
  font-size: 1rem;
  line-height: 1.6;
}

.instructions-text h3 {
  font-family: 'Playfair Display', serif;
  font-size: 1.05rem;
  font-weight: 700;
  margin: 1.25rem 0 0.5rem;
  color: #2a1a0a;
}

.instructions-text p {
  margin-bottom: 0.75rem;
}

.instructions-text .step {
  margin-bottom: 1.25rem;
  padding-left: 0.5rem;
}

.instructions-text .step-number {
  font-family: 'Playfair Display', serif;
  font-weight: 900;
  font-size: 1.05rem;
  color: #8b2020;
}

/* ---- CHARACTER SECTION ---- */
.character-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.character-photo-frame {
  width: clamp(80px, 20vw, 120px);
  height: clamp(80px, 20vw, 120px);
  border: 3px solid #2a1a0a;
  border-radius: 4px;
  overflow: hidden;
  flex-shrink: 0;
  box-shadow: 3px 3px 8px rgba(0,0,0,0.15);
}

.character-photo {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.character-name {
  font-family: 'Playfair Display', serif;
  font-size: 1.25rem;
  font-weight: 900;
  color: #2a1a0a;
}

.character-role {
  font-size: 0.875rem;
  font-style: italic;
  color: #5a4a3a;
  margin-top: 2px;
}

.character-team {
  font-size: 0.75rem;
  color: #7a6a5a;
  margin-top: 2px;
}

.conspirator-role-label {
  font-family: 'Playfair Display', serif;
  font-size: 0.9375rem;
  font-weight: 900;
  color: #8b2020;
  letter-spacing: 2px;
  text-transform: uppercase;
  margin-top: 0.5rem;
}

.character-section {
  margin-bottom: 1rem;
  font-size: 0.9375rem;
  line-height: 1.5;
}

.character-section h3 {
  font-family: 'Playfair Display', serif;
  font-size: 1rem;
  font-weight: 700;
  color: #2a1a0a;
  border-bottom: 1px solid #c4b89a;
  padding-bottom: 2px;
  margin-bottom: 0.5rem;
}

.character-section p {
  margin-bottom: 0.5rem;
}

.character-section ul {
  margin-left: 1.25rem;
  margin-bottom: 0.5rem;
}

.character-section li {
  margin-bottom: 0.25rem;
}

.alibi-box {
  background: rgba(42, 26, 10, 0.04);
  border-left: 3px solid #8b2020;
  padding: 0.75rem 1rem;
  font-style: italic;
}

.alibi-box p {
  margin-bottom: 0.375rem;
}

.alibi-box em {
  font-style: normal;
  font-size: 0.875rem;
  color: #5a4a3a;
}

.secret-box {
  background: rgba(139, 32, 32, 0.04);
  border: 1px solid rgba(139, 32, 32, 0.2);
  padding: 0.75rem 1rem;
  border-radius: 3px;
}

.secret-box p {
  margin-bottom: 0.375rem;
}

/* ---- CAST LIST ---- */
.cast-intro {
  text-align: center;
  font-style: italic;
  color: #5a4a3a;
  margin-bottom: 1.25rem;
  font-size: 0.9375rem;
}

.cast-grid {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.cast-card {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem;
  border-bottom: 1px solid rgba(196, 184, 154, 0.5);
}

.cast-card-highlight {
  background: rgba(139, 32, 32, 0.06);
  border: 1px solid rgba(139, 32, 32, 0.2);
  border-radius: 3px;
}

.cast-photo {
  width: clamp(48px, 14vw, 80px);
  height: clamp(48px, 14vw, 80px);
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid #2a1a0a;
  flex-shrink: 0;
}

.cast-photo-placeholder {
  width: clamp(48px, 14vw, 80px);
  height: clamp(48px, 14vw, 80px);
  border-radius: 50%;
  background: #d4c8a8;
  border: 2px solid #2a1a0a;
  flex-shrink: 0;
}

.cast-card-right {
  flex: 1;
  min-width: 0;
}

.cast-name {
  font-family: 'Playfair Display', serif;
  font-size: 0.9375rem;
  font-weight: 700;
  color: #2a1a0a;
}

.cast-you {
  color: #8b2020;
  font-size: 0.625rem;
  font-weight: 900;
  letter-spacing: 1px;
}

.cast-player {
  font-size: 0.75rem;
  color: #5a4a3a;
  font-style: italic;
}

.cast-summary {
  font-size: 0.8125rem;
  color: #3a2a1a;
  line-height: 1.4;
}

/* ---- CONSPIRATOR BRIEFING ---- */
.conspirator-header {
  text-align: center;
  position: relative;
}

.conspirator-stamp {
  font-family: 'Playfair Display', serif;
  font-size: 1.25rem;
  font-weight: 900;
  color: rgba(180, 30, 30, 0.2);
  letter-spacing: 8px;
  border: 3px solid rgba(180, 30, 30, 0.2);
  display: inline-block;
  padding: 2px 16px;
  margin-bottom: 1rem;
  transform: rotate(-3deg);
}

.conspirator-warning {
  font-size: 0.6875rem;
  color: #8b2020;
  letter-spacing: 2px;
  text-transform: uppercase;
  margin-bottom: 1rem;
}

.conspirator-content {
  font-size: 0.9375rem;
  line-height: 1.55;
}

.conspirator-content h2 {
  font-family: 'Playfair Display', serif;
  font-size: 1.125rem;
  font-weight: 700;
  color: #2a1a0a;
  margin: 1.5rem 0 0.5rem;
  border-bottom: 1px solid #c4b89a;
  padding-bottom: 3px;
}

.conspirator-content h3 {
  font-family: 'Playfair Display', serif;
  font-size: 1rem;
  font-weight: 700;
  color: #2a1a0a;
  margin: 1rem 0 0.375rem;
}

.conspirator-content p {
  margin-bottom: 0.625rem;
}

.conspirator-content ul, .conspirator-content ol {
  margin-left: 1.25rem;
  margin-bottom: 0.625rem;
}

.conspirator-content li {
  margin-bottom: 0.25rem;
}

.conspirator-content blockquote {
  border-left: 3px solid #8b2020;
  padding-left: 1rem;
  margin: 0.625rem 0;
  font-style: italic;
  color: #3a2a1a;
}

.conspirator-content hr {
  border: none;
  border-top: 1px solid #c4b89a;
  margin: 1.25rem 0;
}

.conspirator-content strong {
  color: #2a1a0a;
}

/* ---- STORY SIGNOFF ---- */
.story-signoff-block {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 1.5rem;
}

.detective-photo-frame {
  width: clamp(80px, 20vw, 120px);
  height: clamp(80px, 20vw, 120px);
  border: 3px solid #2a1a0a;
  border-radius: 4px;
  overflow: hidden;
  flex-shrink: 0;
  box-shadow: 3px 3px 8px rgba(0,0,0,0.15);
}

.detective-photo {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.story-signoff {
  text-align: right;
  font-style: italic;
  font-size: 1rem;
}

/* ---- TEAM GROUPING IN CAST LIST ---- */
.team-group {
  margin-bottom: 1.25rem;
}

.team-header {
  font-family: 'Playfair Display', serif;
  font-size: 0.875rem;
  font-weight: 700;
  color: #5a4a3a;
  letter-spacing: 1px;
  text-transform: uppercase;
  border-bottom: 2px solid #c4b89a;
  padding-bottom: 4px;
  margin-bottom: 0.5rem;
  margin-top: 0.75rem;
}

.team-group:first-child .team-header {
  margin-top: 0;
}

.team-yours {
  font-size: 0.625rem;
  color: #8b2020;
  font-weight: 900;
  letter-spacing: 1px;
  text-transform: none;
}

/* ---- CONSPIRATOR CALLOUT ---- */
.conspirator-callout {
  background: #2a1a0a;
  color: #f4eed5;
  padding: 1.25rem 1.5rem;
  margin: 1rem 0 1.5rem;
  border-radius: 4px;
  font-size: 0.9375rem;
  line-height: 1.6;
  text-align: center;
}

.conspirator-callout strong {
  display: block;
  font-size: 1.125rem;
  letter-spacing: 2px;
  color: #fff;
  margin-bottom: 0.5rem;
}

/* ---- MOBILE ---- */
@media (max-width: 480px) {
  body {
    padding: 0 0.75rem;
  }

  .cover-page {
    min-height: 85vh;
    padding: 2rem 0;
  }

  .cover-border {
    padding: 2rem 1rem;
  }

  .cover-stamp {
    font-size: 1.25rem;
    top: 1rem;
    right: 0.5rem;
    padding: 2px 10px;
    letter-spacing: 3px;
  }

  .cover-title {
    font-size: 1.375rem;
  }

  .cover-character-name {
    font-size: 1.125rem;
  }

  .section-title {
    font-size: 1.25rem;
  }

  .story-text {
    text-align: left;
  }

  .character-header {
    gap: 0.75rem;
  }

  .character-name {
    font-size: 1.1rem;
  }

  .conspirator-callout {
    padding: 1rem;
  }

  .conspirator-callout strong {
    font-size: 1rem;
  }
}

/* ---- NPC STATUS BADGES IN CAST LIST ---- */
.cast-status {
  font-family: 'Playfair Display', serif;
  font-size: 0.5625rem;
  font-weight: 900;
  letter-spacing: 1.5px;
  padding: 1px 6px;
  border-radius: 2px;
  vertical-align: middle;
  margin-left: 4px;
}

.cast-status-deceased {
  background: rgba(139, 32, 32, 0.15);
  color: #8b2020;
  border: 1px solid rgba(139, 32, 32, 0.3);
}

.cast-status-missing {
  background: rgba(184, 134, 11, 0.15);
  color: #8b6914;
  border: 1px solid rgba(184, 134, 11, 0.3);
}

.cast-card-npc {
  opacity: 0.65;
}

.cast-photo-npc {
  filter: grayscale(60%);
}
`;

const INTERVIEW_CSS = `
/* ---- NYPD TYPEWRITER INTERVIEW REPORT ---- */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  font-family: 'Courier New', Courier, monospace;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: #111;
  background: #fafaf5;
  -webkit-text-size-adjust: 100%;
}

body {
  max-width: 680px;
  margin: 0 auto;
  padding: 2rem 1.5rem;
}

.report {
  position: relative;
}

/* ---- DEPARTMENT HEADER ---- */
.dept-header {
  text-align: center;
  margin-bottom: 1.5rem;
}

.dept-name {
  font-family: 'Playfair Display', serif;
  font-size: 1.25rem;
  font-weight: 900;
  letter-spacing: 4px;
  text-transform: uppercase;
  color: #111;
}

.dept-bureau {
  font-size: 0.8125rem;
  letter-spacing: 6px;
  text-transform: uppercase;
  color: #333;
  margin-top: 0.25rem;
}

.dept-doc-type {
  font-size: 1rem;
  font-weight: bold;
  letter-spacing: 3px;
  text-transform: uppercase;
  margin-top: 0.75rem;
  color: #111;
}

.header-rule {
  border: none;
  border-top: 2px solid #111;
  margin: 0.75rem 0;
}

.case-meta {
  font-size: 0.75rem;
  letter-spacing: 1px;
  color: #444;
  margin-top: 0.25rem;
}

/* ---- SUBJECT HEADER ---- */
.subject-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin: 1.5rem 0 1rem;
}

.subject-photo {
  width: 100px;
  height: 100px;
  border: 2px solid #111;
  overflow: hidden;
  flex-shrink: 0;
}

.subject-photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.subject-info {
  flex: 1;
}

.subject-name {
  font-size: 1.125rem;
  font-weight: bold;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.subject-role {
  font-size: 0.8125rem;
  color: #444;
  margin-top: 2px;
}

.status-badge {
  display: inline-block;
  font-size: 0.6875rem;
  font-weight: bold;
  letter-spacing: 3px;
  text-transform: uppercase;
  padding: 2px 10px;
  margin-top: 0.5rem;
  border: 2px solid;
}

.status-deceased {
  color: #8b2020;
  border-color: #8b2020;
  background: rgba(139, 32, 32, 0.08);
}

.status-missing {
  color: #8b6914;
  border-color: #b8860b;
  background: rgba(184, 134, 11, 0.08);
}

/* ---- SECTION RULES ---- */
.section-rule {
  border: none;
  border-top: 1px solid #999;
  margin: 1.25rem 0;
}

/* ---- REPORT SECTIONS ---- */
.report-section {
  margin-bottom: 0.5rem;
}

.report-section h3 {
  font-size: 0.8125rem;
  font-weight: bold;
  text-transform: uppercase;
  letter-spacing: 2px;
  text-decoration: underline;
  text-underline-offset: 3px;
  margin-bottom: 0.625rem;
  color: #111;
}

.report-section p {
  margin-bottom: 0.5rem;
}

.report-section ul {
  margin-left: 1.5rem;
  margin-bottom: 0.5rem;
}

.report-section li {
  margin-bottom: 0.375rem;
}

.report-section strong {
  font-weight: bold;
}

/* ---- ALIBI QUOTE ---- */
.alibi-quote {
  margin: 0.5rem 0 0.5rem 2rem;
  padding: 0;
  border: none;
  font-style: italic;
}

.alibi-quote p {
  margin-bottom: 0.375rem;
}

/* ---- CONFIDENTIAL SECTION ---- */
.confidential-stamp {
  font-size: 1.125rem;
  font-weight: bold;
  letter-spacing: 6px;
  text-transform: uppercase;
  color: rgba(139, 32, 32, 0.35);
  border: 3px solid rgba(139, 32, 32, 0.35);
  display: inline-block;
  padding: 2px 12px;
  transform: rotate(-3deg);
  margin-bottom: 0.75rem;
}

.confidential-box {
  border: 1px solid #999;
  padding: 0.75rem 1rem;
  margin-top: 0.5rem;
}

.confidential-box p {
  margin-bottom: 0.375rem;
}

/* ---- REPORT FOOTER ---- */
.report-footer {
  margin-top: 2rem;
  text-align: center;
}

.footer-text {
  font-size: 0.75rem;
  letter-spacing: 2px;
  color: #666;
  margin-top: 0.5rem;
}

/* ---- MOBILE ---- */
@media (max-width: 480px) {
  body {
    padding: 1rem 0.75rem;
  }

  .dept-name {
    font-size: 1rem;
    letter-spacing: 2px;
  }

  .subject-photo {
    width: 80px;
    height: 80px;
  }

  .subject-name {
    font-size: 1rem;
  }

  .alibi-quote {
    margin-left: 1rem;
  }
}

/* ---- PRINT ---- */
@media print {
  html, body {
    background: #fff;
    font-size: 11pt;
    max-width: none;
    padding: 0.5in;
  }

  .report {
    max-width: none;
  }

  .subject-photo {
    border-color: #333;
  }

  .confidential-stamp {
    color: rgba(139, 32, 32, 0.5);
    border-color: rgba(139, 32, 32, 0.5);
  }

  .section-rule {
    border-top-color: #666;
  }

  .header-rule {
    border-top-color: #333;
  }
}
`;
