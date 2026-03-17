import { readFile, writeFile } from 'fs/promises';
import { resolve } from 'path';
import { loadConfig } from './parse_characters.js';
import CHAR_CARDS from './host_guide_data.js';

const PROJECT_DIR = resolve(import.meta.dirname, '..');

function esc(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Build the character cards section for a given team.
 */
function buildTeamSection(teamNum, teamName, characters, config) {
  const teamClass = `team-${teamNum}`;

  // Find the conspirator on this team
  const conspirator = characters.find(c => c.conspirator_role);
  const conspNote = conspirator
    ? `<span class="conspirator-note">Conspirator: ${esc(conspirator.character_name.split('"')[0].trim())} (${esc(conspirator.player_name)})</span>`
    : '';

  let cardsHtml = '';
  // Sort: conspirators last, then alphabetical by character name
  const sorted = [...characters].sort((a, b) => {
    if (a.conspirator_role && !b.conspirator_role) return 1;
    if (!a.conspirator_role && b.conspirator_role) return -1;
    return a.character_name.localeCompare(b.character_name);
  });

  for (const char of sorted) {
    const card = CHAR_CARDS[char.character_name];
    if (!card) continue;

    const isActive = char.active;
    const cardClass = char.conspirator_role === 'murderer' ? 'murderer'
      : char.conspirator_role === 'accomplice' ? 'conspirator'
      : '';

    let badge = '';
    if (char.conspirator_role === 'murderer') {
      badge = '<span class="badge badge-murderer">Murderer</span>';
    } else if (char.conspirator_role === 'accomplice') {
      badge = '<span class="badge badge-accomplice">Accomplice</span>';
    } else if (!isActive) {
      badge = '<span class="badge badge-noncritical">NPC</span>';
    } else {
      // Determine critical/non-critical from character_priority.json data
      const isCritical = !card.npc; // Non-NPC-priority characters are generally critical
      badge = isCritical
        ? '<span class="badge badge-critical">Critical</span>'
        : '<span class="badge badge-noncritical">Non-Critical</span>';
    }

    const playerLine = isActive && char.player_name
      ? `<div class="char-player">${esc(char.player_name)}</div>`
      : `<div class="char-player" style="color:#666;">NPC - ${char.npc_status || 'Missing'}</div>`;

    // Build clues list
    let cluesHtml = '';
    if (card.clues && card.clues.length) {
      cluesHtml = '<ul>';
      for (const clue of card.clues) {
        const tagHtml = clue.tag ? `<span class="clue-tag ${clue.tag}">${clue.label || clue.tag}</span> ` : '';
        cluesHtml += `<li>${tagHtml}${esc(clue.text)}</li>`;
      }
      cluesHtml += '</ul>';
    }

    // Build secret
    let secretHtml = '';
    if (card.secret) {
      const tagHtml = card.secret.tag ? `<span class="clue-tag ${card.secret.tag}">${card.secret.label || 'Red Herring'}</span> ` : '';
      if (card.conspirator) {
        secretHtml = `<div class="secret-box">${esc(card.secret.text)}</div>`;
      } else {
        secretHtml = `<p>${tagHtml}${esc(card.secret.text)}</p>`;
      }
    }

    const secretLabel = card.conspirator ? 'Their Secret (Cover)' : 'Their Secret';

    cardsHtml += `
      <div class="char-card ${cardClass}">
        <div class="char-card-top">
          <div>
            <div class="char-name">${esc(char.character_name)}</div>
            <div class="char-role">${esc(char.role || '')}</div>
            ${playerLine}
          </div>
          <div class="char-badges">${badge}</div>
        </div>
        <div class="char-details">
          <div class="char-section">
            <div class="char-section-label">Backstory</div>
            <p>${esc(card.backstory)}</p>
          </div>
          <div class="char-section">
            <div class="char-section-label">Alibi</div>
            <div class="alibi-box">${esc(card.alibi)}</div>
          </div>
          <div class="char-section">
            <div class="char-section-label">What They Know</div>
            ${cluesHtml}
          </div>
          <div class="char-section">
            <div class="char-section-label${card.conspirator ? '' : card.secret?.tag === 'herring' ? ' secret-label' : ' secret-label'}">${secretLabel}</div>
            ${secretHtml}
          </div>
        </div>
      </div>`;
  }

  return `
  <div class="team-section">
    <div class="team-header ${teamClass}">
      <span class="team-badge">Team ${teamNum}</span>
      <h3>${esc(teamName)}</h3>
      ${conspNote}
    </div>
    <div class="characters-grid">
      ${cardsHtml}
    </div>
  </div>`;
}

async function main() {
  console.log('Loading config...');
  const config = await loadConfig();

  // Also load character_priority.json for role info
  const priority = JSON.parse(await readFile(resolve(PROJECT_DIR, 'config', 'character_priority.json'), 'utf-8'));
  const charMeta = {};
  for (const c of priority.characters) {
    charMeta[c.name] = c;
  }

  // Enrich assignments with role info
  for (const a of config.assignments) {
    const meta = charMeta[a.character_name];
    if (meta) {
      a.role = meta.role;
    }
  }

  const detectiveName = config.detective_name || 'The Detective';
  const detectiveShort = detectiveName.split("'")[0].trim() || detectiveName.split(' ')[0];

  // Get conspirator info
  const murderer = config.assignments.find(a => a.conspirator_role === 'murderer');
  const accomplices = config.assignments.filter(a => a.conspirator_role === 'accomplice');
  const conspiratorNames = [murderer, ...accomplices].filter(Boolean).map(a => a.player_name.split(' ')[0]);

  // Group by team
  const teams = {
    'The Waterfront Crew (Team 1)': [],
    'The Velvet Curtain (Team 2)': [],
    'The Inner Circle (Team 3)': [],
  };
  for (const a of config.assignments) {
    if (teams[a.team]) {
      teams[a.team].push(a);
    }
  }

  const activeCount = config.assignments.filter(a => a.active).length;
  const npcCount = config.assignments.filter(a => !a.active).length;
  const totalCount = config.assignments.length;

  // Build team sections
  const team1Html = buildTeamSection(1, 'The Waterfront Crew', teams['The Waterfront Crew (Team 1)'], config);
  const team2Html = buildTeamSection(2, 'The Velvet Curtain', teams['The Velvet Curtain (Team 2)'], config);
  const team3Html = buildTeamSection(3, 'The Inner Circle', teams['The Inner Circle (Team 3)'], config);

  // Team size display
  const t1 = teams['The Waterfront Crew (Team 1)'].filter(a => a.active).length;
  const t2 = teams['The Velvet Curtain (Team 2)'].filter(a => a.active).length;
  const t3 = teams['The Inner Circle (Team 3)'].filter(a => a.active).length;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>The Disappearance of Boss Mangano - Game Breakdown</title>
<style>
${CSS}
</style>
</head>
<body>

<nav>
  <div class="nav-inner">
    <a href="#quickref">Quick Ref</a>
    <a href="#beforeparty">Before Party</a>
    <a href="#murder">The Murder</a>
    <a href="#timeline">Timeline</a>
    <a href="#characters">Characters</a>
    <a href="#clues">Clues</a>
    <a href="#solution">Solution</a>
    <a href="#gameflow">Game Flow</a>
    <a href="#cardgame">Card Game</a>
    <a href="#interrogation">Interrogation</a>
    <a href="#emergency">Emergency</a>
    <a href="#hints">Hints</a>
    <a href="#relationships">Relationships</a>
  </div>
</nav>

<!-- HERO -->
<div class="hero">
  <div class="hero-label">Complete Host Guide & Game Reference</div>
  <h1>The Disappearance of<br>Boss <span>Mangano</span></h1>
  <div class="subtitle">A 1950s Mafia Murder Mystery</div>
  <div class="hero-stats">
    <div class="hero-stat"><div class="num">${totalCount}</div><div class="label">Suspects</div></div>
    <div class="hero-stat"><div class="num">3</div><div class="label">Conspirators</div></div>
    <div class="hero-stat"><div class="num">3</div><div class="label">Teams</div></div>
    <div class="hero-stat"><div class="num">10</div><div class="label">Physical Clues</div></div>
    <div class="hero-stat"><div class="num">75</div><div class="label">Minutes</div></div>
  </div>
</div>

<hr class="divider">

<!-- QUICK REFERENCE -->
<section id="quickref">
  <div class="section-header">
    <div class="eyebrow">At a Glance</div>
    <h2>Quick Reference</h2>
  </div>

  <div class="murder-grid">
    <div class="murder-card">
      <h3>Game Duration</h3>
      <p>~75 minutes gameplay + 15 min arrival buffer. 7 phases total.</p>
    </div>
    <div class="murder-card">
      <h3>Your Role</h3>
      <p>Detective ${esc(detectiveName)}. You called everyone back to the scene. You run the game, moderate cross-examination, and deliver the reveal.</p>
    </div>
    <div class="murder-card">
      <h3>The Conspirators</h3>
      <p><strong style="color:var(--blood);">Murderer:</strong> ${esc(murderer?.player_name || '')} (Marco "The Hammer" Martello)<br>
      <strong style="color:var(--gold);">Accomplice:</strong> ${esc(accomplices[0]?.player_name || '')} (Nina Rossetti)<br>
      <strong style="color:var(--gold);">Accomplice:</strong> ${esc(accomplices[1]?.player_name || '')} (Tommy "Two-Tone" Torino)</p>
    </div>
    <div class="murder-card">
      <h3>Teams</h3>
      <p>3 teams of ${t1}/${t2}/${t3}. Each team has one conspirator embedded. One conspirator per team forces cross-team investigation.${npcCount > 0 ? ` ${npcCount} NPC suspect${npcCount > 1 ? 's' : ''} (interview reports at the crime scene). Team 3 receives Maxie's NPC transcript during Team Meeting.` : ''}</p>
    </div>
    <div class="murder-card">
      <h3>Win Condition</h3>
      <p>Name all 3 conspirators and explain their roles. Partial credit for naming the murderer only.</p>
    </div>
    <div class="murder-card">
      <h3>Key Mechanic</h3>
      <p>Higher or Lower card game earns interrogation tokens. Tokens force secret reveals from other teams. Cross-examination connects the dots.</p>
    </div>
  </div>
</section>

<hr class="divider">

<!-- BEFORE THE PARTY -->
<section id="beforeparty">
  <div class="section-header">
    <div class="eyebrow">Preparation</div>
    <h2>Before the Party</h2>
    <p>Everything you need to do before guests arrive.</p>
  </div>

  <div class="murder-grid">
    <div class="murder-card">
      <h3>2-3 Days Before</h3>
      <ul style="list-style:none; padding:0; margin:0;">
        <li style="padding:0.4rem 0; color:var(--ash); font-size:0.9rem; border-bottom:1px solid rgba(255,255,255,0.04);">Send character dossier URLs to all guests (see <code>site/_links.md</code>)</li>
        <li style="padding:0.4rem 0; color:var(--ash); font-size:0.9rem; border-bottom:1px solid rgba(255,255,255,0.04);">Send conspirator briefing separately to ${conspiratorNames.join(', ')} (see <code>conspirator_briefing.md</code>)</li>
        <li style="padding:0.4rem 0; color:var(--ash); font-size:0.9rem;">Tell conspirators to coordinate among themselves before the party</li>
      </ul>
    </div>
    <div class="murder-card">
      <h3>Day Of</h3>
      <ul style="list-style:none; padding:0; margin:0;">
        <li style="padding:0.4rem 0; color:var(--ash); font-size:0.9rem; border-bottom:1px solid rgba(255,255,255,0.04);">Set up the crime scene (see <code>crime_scene_setup.md</code>)</li>
        <li style="padding:0.4rem 0; color:var(--ash); font-size:0.9rem; border-bottom:1px solid rgba(255,255,255,0.04);">Print name badges for all characters</li>
        <li style="padding:0.4rem 0; color:var(--ash); font-size:0.9rem; border-bottom:1px solid rgba(255,255,255,0.04);">Print crime report worksheets, one per team (see <code>worksheet.html</code>)</li>
        <li style="padding:0.4rem 0; color:var(--ash); font-size:0.9rem; border-bottom:1px solid rgba(255,255,255,0.04);">Get a standard deck of playing cards, shuffled</li>
        <li style="padding:0.4rem 0; color:var(--ash); font-size:0.9rem; border-bottom:1px solid rgba(255,255,255,0.04);">Queue up 1950s jazz/swing playlist for background music</li>
        <li style="padding:0.4rem 0; color:var(--ash); font-size:0.9rem; border-bottom:1px solid rgba(255,255,255,0.04);">Have a timer ready on your phone</li>
        <li style="padding:0.4rem 0; color:var(--ash); font-size:0.9rem; border-bottom:1px solid rgba(255,255,255,0.04);">Print a copy of this guide for yourself</li>
        <li style="padding:0.4rem 0; color:var(--ash); font-size:0.9rem;">Designate three corners of the room for the three teams</li>
      </ul>
    </div>
  </div>
</section>

<hr class="divider">

${MURDER_SECTION}

<hr class="divider">

${TIMELINE_SECTION}

<hr class="divider">

<!-- ALL CHARACTERS -->
<section id="characters">
  <div class="section-header">
    <div class="eyebrow">${totalCount} Suspects</div>
    <h2>All Characters</h2>
    <p>Every character's backstory, alibi, secrets, and what they know. Organized by team.</p>
  </div>

  ${team1Html}
  ${team2Html}
  ${team3Html}
</section>

<hr class="divider">

${CLUES_SECTION}

<hr class="divider">

${SOLUTION_SECTION}

<hr class="divider">

${buildGameFlowSection(detectiveName)}

<hr class="divider">

${CARD_GAME_SECTION}

<hr class="divider">

${INTERROGATION_SECTION}

<hr class="divider">

${EMERGENCY_SECTION}

<hr class="divider">

${HINTS_SECTION}

<hr class="divider">

${RELATIONSHIPS_SECTION}

<hr class="divider">

<footer>
  <p>The Disappearance of Boss Mangano - Host Reference Document</p>
  <p style="margin-top:0.5rem;">For the host's eyes only. Do not share with guests.</p>
</footer>

<script>
  document.querySelectorAll('nav a').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const target = document.querySelector(link.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('nav a');

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(l => l.classList.remove('active'));
        const active = document.querySelector(\`nav a[href="#\${entry.target.id}"]\`);
        if (active) active.classList.add('active');
      }
    });
  }, { rootMargin: '-40% 0px -55% 0px' });

  sections.forEach(s => observer.observe(s));
</script>

</body>
</html>`;

  await writeFile(resolve(PROJECT_DIR, 'game_breakdown.html'), html);
  console.log('Generated game_breakdown.html');
}

function buildGameFlowSection(detectiveName) {
  return `
<section id="gameflow">
  <div class="section-header">
    <div class="eyebrow">Running the Game</div>
    <h2>Game Flow</h2>
    <p>7 phases, ~75 minutes gameplay (+ 15 min arrival). Structured rotation forces cross-team interaction.</p>
  </div>

  <div class="phase-card">
    <div class="phase-meta">
      <div class="phase-number">0</div>
      <div class="phase-time">~15 min</div>
    </div>
    <div class="phase-content">
      <h3>Arrival</h3>
      <p>Guests arrive in costume, get name badges. Mingle in character. 1950s jazz playing. Don't rush this; start when most people are present. Non-critical guests can join mid-game.</p>
      <ul>
        <li><strong>Announce early:</strong> "One rule before we begin: do not share your character packet or discuss game details with your real-life partner. You're on different teams. Treat this like a competition."</li>
        <li><strong>Late arrivals:</strong> Hand them their name badge and point them to their team corner. They can catch up through their teammates.</li>
      </ul>
    </div>
  </div>

  <div class="phase-card">
    <div class="phase-meta">
      <div class="phase-number">1</div>
      <div class="phase-time">5 min</div>
    </div>
    <div class="phase-content">
      <h3>The Detective's Opening</h3>
      <p>Silence the room. Deliver the opening monologue. Explain the full game structure: teams, worksheets, rotation, card game, interrogation tokens, cross-examination, and simultaneous accusations. Hand worksheets to each team captain.</p>
      <details>
        <summary>Opening Monologue (click to expand)</summary>
        <div class="detail-content">
          <p><em>Ladies and gentlemen. My name is Detective ${esc(detectiveName)}. Thank you for coming. I wish the circumstances were different.</em></p>
          <p style="margin-top:0.5rem;"><em>Last night, Boss Vincent "The Executioner" Mangano was found dead in his private office above The Velvet Curtain nightclub. The coroner's initial report suggested a heart attack, but I'm not buying it. The Boss had enemies, and some of them are in this room.</em></p>
          <p style="margin-top:0.5rem;"><em>I've called you all here because each of you had a connection to the Boss. Each of you had access. And I believe one of you, or more, is responsible for his death.</em></p>
          <p style="margin-top:0.5rem;"><em>You've been divided into three investigative teams. Here's how tonight works:</em></p>
          <p style="margin-top:0.5rem;"><em>One rule before we begin: <strong>you must tell the truth</strong> about your alibi, what you know, and your secret. You can choose when and who to share with, but when you do share, it has to be the truth.</em></p>
          <p style="margin-top:0.5rem;"><em><strong>Step one:</strong> You'll meet with your team. Share everything: your alibi, what you know, and your secret. Full disclosure within the team. Your team captain has a crime report worksheet to track everything.</em></p>
          <p style="margin-top:0.5rem;"><em><strong>Step two:</strong> Crime scene investigation. Each team will take a turn examining the crime scene with me. While one team is at the scene, the rest of you mingle, share alibis across teams, trade information, and fill in your worksheets.</em></p>
          <p style="margin-top:0.5rem;"><em><strong>Step three:</strong> Card game. Each team plays Higher or Lower to earn interrogation tokens. Tokens let you pull someone from another team aside and force them to reveal their secret.</em></p>
          <p style="margin-top:0.5rem;"><em><strong>Step four:</strong> Cross-examination. Each team picks one person from another team to grill publicly. That person has to reveal everything they've learned.</em></p>
          <p style="margin-top:0.5rem;"><em><strong>Step five:</strong> Final deliberation and accusations. All three teams submit simultaneously. The team that correctly names the killer, their accomplices, and explains how they did it, wins.</em></p>
          <p style="margin-top:0.5rem;"><em>The clock starts now. Good luck.</em></p>
        </div>
      </details>
      <ul>
        <li>Announce the three teams and point to their corners</li>
        <li>Hand each team captain their crime report worksheet</li>
      </ul>
    </div>
  </div>

  <div class="phase-card">
    <div class="phase-meta">
      <div class="phase-number">2</div>
      <div class="phase-time">15 min</div>
    </div>
    <div class="phase-content">
      <h3>Team Meeting</h3>
      <p>Teams go to their corners. Each member shares their alibi, their "What You Know" information, AND their secret. Full disclosure within the team. Teams begin filling in their worksheet.</p>
      <ul>
        <li><strong>Start a 15-minute timer.</strong> Announce Phase 3 when it's up.</li>
        <li><strong>Your job:</strong> Float between teams, listen in. Answer factual questions about the crime scene but never confirm or deny suspicions.</li>
        <li><strong>What to watch for:</strong> Conspirators should be sharing their cover secrets confidently. Each team will notice their own conspirator looks suspicious, and that's by design.</li>
        <li><strong>Team 3 (Inner Circle):</strong> Hand them Maxie's NPC interview transcript at the start of this phase.</li>
      </ul>
    </div>
  </div>

  <div class="phase-card">
    <div class="phase-meta">
      <div class="phase-number">3</div>
      <div class="phase-time">30 min</div>
    </div>
    <div class="phase-content">
      <h3>Crime Scene Rotation (3 rounds x ~10 min)</h3>
      <p>Each round, one team is "active": they examine the crime scene with you (~5 min), play Higher or Lower (~3 min) to earn interrogation tokens, then join the floor with their tokens.</p>
      <p>Meanwhile, the other two teams mingle: share alibis across teams, trade "What You Know" voluntarily, fill in worksheets. No forced secret reveals without tokens.</p>
      <p style="color:var(--gold); font-size:0.9rem;"><strong>Interview reports</strong> for NPC suspects are in a folder at the crime scene. Teams discover these during their rotation.</p>
      <ul>
        <li><strong>Round 1:</strong> Waterfront Crew active. Velvet Curtain + Inner Circle mingle.
          <br><em style="color:var(--ash); font-size:0.85rem;">After Round 1 mingle prompt: "Everyone who was near The Velvet Curtain that evening, raise your hand. Compare notes with someone from a different team about what you saw."</em></li>
        <li><strong>Round 2:</strong> Velvet Curtain active. Waterfront Crew + Inner Circle mingle.
          <br><em style="color:var(--ash); font-size:0.85rem;">"Breaking News" beat (~15 min in): Walk to the center and announce: "Breaking news: the coroner has confirmed: this was not a heart attack. This is now a homicide investigation."</em></li>
        <li><strong>Round 3:</strong> Inner Circle active. Waterfront Crew + Velvet Curtain mingle.
          <br><em style="color:var(--ash); font-size:0.85rem;">Round 3 mingle prompt: "Time is running out. If you haven't used your interrogation tokens, now is the moment."</em></li>
        <li>Track each team's card game score; highest streak picks first in cross-examination</li>
        <li><strong>Bottle nudge:</strong> At the ~3 min mark of each rotation, if no one has examined the Amaretto bottle closely: "A good detective examines everything, even the things that look ordinary."</li>
      </ul>
    </div>
  </div>

  <div class="phase-card">
    <div class="phase-meta">
      <div class="phase-number">4</div>
      <div class="phase-time">12 min</div>
    </div>
    <div class="phase-content">
      <h3>Cross-Examination</h3>
      <p>Each team selects ONE person from another team to cross-examine publicly. The selected person is brought before the room, and the selecting team gets 3 minutes of questions.</p>
      <ul>
        <li>Pick order: highest card game score picks first</li>
        <li>Cross-examined person must answer honestly: their secret, intel gathered, theories heard</li>
        <li>3 rounds x ~4 min (with transitions) = 12 min</li>
        <li><strong>Moderation:</strong> Keep teams to their 3 minutes. If the cross-examined person is evasive, remind them: "The detective requires full cooperation."</li>
      </ul>
    </div>
  </div>

  <div class="phase-card">
    <div class="phase-meta">
      <div class="phase-number">5</div>
      <div class="phase-time">3 min</div>
    </div>
    <div class="phase-content">
      <h3>Final Deliberation</h3>
      <p>Teams huddle to finalize their theory. Fill in the accusation section of the worksheet: The Murderer, The Accomplices, The Method, The Motive.</p>
    </div>
  </div>

  <div class="phase-card">
    <div class="phase-meta">
      <div class="phase-number">6</div>
      <div class="phase-time">10 min</div>
    </div>
    <div class="phase-content">
      <h3>Accusations + Big Reveal</h3>
      <p>All three teams submit their worksheets simultaneously. Read each team's accusation aloud, evaluate, and announce the winning team. Then deliver the reveal.</p>
      <ul>
        <li><strong>Full solve:</strong> Name all 3 conspirators + explain roles/method = WIN</li>
        <li><strong>Partial solve:</strong> Name the murderer but miss accomplices = honorable mention</li>
        <li><strong>Multiple teams solve:</strong> Most complete explanation wins</li>
        <li><strong>No team solves:</strong> Congratulate the conspirators. "The killer got away... for now."</li>
      </ul>
      <p style="margin-top:1rem; color:var(--bone);"><strong>Reveal monologue outline:</strong></p>
      <ul>
        <li>Name Marco as the murderer and explain his motive (passed over for succession, skimming from his territories)</li>
        <li>Reveal Nina's role: she placed the poison, trapped by the Boss's threats against her family</li>
        <li>Reveal Tommy's role: faked his alibi so the Boss would be alone, brother's revenge</li>
        <li>Walk through the timeline of the murder night</li>
        <li>See <code>reveal_script.md</code> for the full reveal monologue</li>
      </ul>
    </div>
  </div>
</section>`;
}

// ========== STATIC SECTIONS (mystery content - same for all hosts) ==========

const MURDER_SECTION = `
<section id="murder">
  <div class="section-header">
    <div class="eyebrow">What Happened</div>
    <h2>The Murder</h2>
    <p>Boss Vincent "The Executioner" Mangano was found dead in his private office above The Velvet Curtain nightclub on the morning of March 15, 1951.</p>
  </div>

  <div class="murder-grid">
    <div class="murder-card">
      <h3>The Victim</h3>
      <p>Boss Vincent "The Executioner" Mangano. Ruthless patriarch of the Mangano crime family. Controlled the waterfront, gambling, and bootleg operations across Brooklyn and Manhattan. Found slumped at his desk.</p>
    </div>
    <div class="murder-card">
      <h3>Cause of Death</h3>
      <p>Arsenic poisoning via his nightly glass of Amaretto. The bottle on his desk had been swapped for one laced with arsenic. Initially mistaken for a heart attack due to his known heart condition, buying the conspirators time.</p>
    </div>
    <div class="murder-card">
      <h3>The Scene</h3>
      <p>The Boss's private office above The Velvet Curtain. A half-empty glass on the desk, an Amaretto bottle, an appointment book, scattered papers, and a crumpled note in his hand. The body was "officially" discovered at 6 AM by the morning cleaning crew.</p>
    </div>
    <div class="murder-card">
      <h3>Why Poison?</h3>
      <p>Opens the suspect pool wide. Requires access and knowledge of habits, not physical strength. Could be planted hours before death. The heart condition meant it initially looked natural. Multiple people had access to the office.</p>
    </div>
  </div>
</section>`;

const TIMELINE_SECTION = `
<section id="timeline">
  <div class="section-header">
    <div class="eyebrow">March 14-15, 1951</div>
    <h2>Timeline of the Murder Night</h2>
    <p>The actual sequence of events. Only you know this full picture.</p>
  </div>

  <div class="timeline">
    <div class="timeline-item">
      <div class="timeline-time">3:00 PM</div>
      <div class="timeline-event">Boss calls Dominic DiMaggio (allied family boss)</div>
      <div class="timeline-detail">Discusses "business changes" and apologizes for a territory dispute. Normal business call - but the phone log at the scene makes it look significant.</div>
    </div>
    <div class="timeline-item">
      <div class="timeline-time">4:00 PM</div>
      <div class="timeline-event">Sofia argues with the Boss in his office</div>
      <div class="timeline-detail">She tells him she wants to end the affair. He doesn't take it well. Raised voices, a slammed door. Red herring - makes Sofia look suspicious.</div>
    </div>
    <div class="timeline-item critical">
      <div class="timeline-time">4:00 PM</div>
      <div class="timeline-event">Tommy's car is repaired at the mechanic</div>
      <div class="timeline-detail">Sal's Auto Repair finishes the work and leaves a phone message: "FOR: Tommy T. / FROM: Sal's Auto / MESSAGE: Car is done. Pick up by 4 PM. / DATE: March 13." Tommy later claims his car broke down.</div>
    </div>
    <div class="timeline-item critical">
      <div class="timeline-time">5:30 PM</div>
      <div class="timeline-event">Nina arrives at the Boss's office with "paperwork"</div>
      <div class="timeline-detail">Appointment book shows "Nina R. - 5:45 PM." During this visit, she swaps the Amaretto bottle for the poisoned one. She loses a clip-on earring in the process.</div>
    </div>
    <div class="timeline-item critical">
      <div class="timeline-time">5:45 PM</div>
      <div class="timeline-event">Nina leaves the office</div>
      <div class="timeline-detail">She looks rattled and rushes out. Carmela sees her at ~5:50 PM walking past. Elena also spots someone matching Nina's description leaving in a hurry. Rosie sees her coming down the stairs.</div>
    </div>
    <div class="timeline-item critical">
      <div class="timeline-time">6:00 PM</div>
      <div class="timeline-event">Tommy calls the Boss claiming car trouble</div>
      <div class="timeline-detail">Says he can't drive the Boss home. This ensures the Boss stays alone in the office all evening.</div>
    </div>
    <div class="timeline-item critical">
      <div class="timeline-time">~7:00 PM</div>
      <div class="timeline-event">Boss pours himself Amaretto from the poisoned bottle</div>
      <div class="timeline-detail">His nightly routine. Alone in the office, no driver coming, no one expected. He drinks.</div>
    </div>
    <div class="timeline-item">
      <div class="timeline-time">7:00 PM</div>
      <div class="timeline-event">Sofia sees Tommy's car from her dressing room window</div>
      <div class="timeline-detail">Between songs, she glances outside and spots Tommy's car parked on the street. But Tommy said his car broke down...</div>
    </div>
    <div class="timeline-item critical">
      <div class="timeline-time">~7:30 PM</div>
      <div class="timeline-event">Boss Mangano dies</div>
      <div class="timeline-detail">Arsenic takes effect. Sofia hears a glass break upstairs during a break between sets. The Boss collapses at his desk.</div>
    </div>
    <div class="timeline-item critical">
      <div class="timeline-time">8:00 PM</div>
      <div class="timeline-event">Kenny "The Fixer" Falcone is called to the scene</div>
      <div class="timeline-detail">Unknown muffled voice calls him. He arrives, finds the body, assesses the scene. Makes it look natural. He doesn't know who called him.</div>
    </div>
    <div class="timeline-item">
      <div class="timeline-time">8:30 PM</div>
      <div class="timeline-event">Giorgio spots Tommy's car in the alley</div>
      <div class="timeline-detail">Giorgio goes to The Velvet Curtain to pick up wine. Notices Tommy's distinctive black Lincoln with the dented fender parked in the alley. Tommy is disposing of the original clean Amaretto bottle.</div>
    </div>
    <div class="timeline-item">
      <div class="timeline-time">6:00 AM</div>
      <div class="timeline-event">Body officially discovered</div>
      <div class="timeline-detail">Morning cleaning crew finds the Boss slumped at his desk. The detective is called.</div>
    </div>
  </div>
</section>`;

const CLUES_SECTION = `
<section id="clues">
  <div class="section-header">
    <div class="eyebrow">Physical Evidence</div>
    <h2>Crime Scene Clues</h2>
    <p>10 physical clues planted at the crime scene. Each one connects to character testimony.</p>
  </div>

  <div class="clues-grid">
    <div class="clue-card">
      <h4><span class="clue-num">#1</span> The Appointment Book</h4>
      <p>Open on the desk. Last entry: "Nina R. - 5:45 PM." Places Nina at the scene as the last scheduled visitor.</p>
      <div class="points-to"><strong>Points to:</strong> Nina was the last person in the office before the Boss died. Combined with Carmela and Elena's testimony = Nina was there.</div>
    </div>
    <div class="clue-card">
      <h4><span class="clue-num">#2</span> The Amaretto Bottle</h4>
      <p>On the desk. Label is slightly crooked - if players peel it back, "POISON" is written underneath in red marker.</p>
      <div class="points-to"><strong>Points to:</strong> The bottle was swapped. Combined with Rosie noticing the crooked label + Nadia's arsenic testimony = the murder weapon.</div>
    </div>
    <div class="clue-card">
      <h4><span class="clue-num">#3</span> Hardware Store Receipt</h4>
      <p>"Bruno's Hardware - 3rd Ave. 1 qty: Arsenic Compound (rat poison). DATE: March 12. CASH - no name."</p>
      <div class="points-to"><strong>Points to:</strong> Arsenic purchased the day before. Combined with Nadia knowing Bruno's is the only local source = someone planned this.</div>
    </div>
    <div class="clue-card">
      <h4><span class="clue-num">#4</span> Phone Message Slip</h4>
      <p>"FOR: Tommy T. / FROM: Sal's Auto / MESSAGE: Car is done. Pick up by 4 PM. / DATE: March 13"</p>
      <div class="points-to"><strong>Points to:</strong> Tommy's car was fixed by 4 PM, but he claimed it broke down at 5:30. His alibi is false.</div>
    </div>
    <div class="clue-card">
      <h4><span class="clue-num">#5</span> Financial Ledger</h4>
      <p>In the desk drawer. Shows discrepancies in payments from the Martello District. Money being skimmed.</p>
      <div class="points-to"><strong>Points to:</strong> The Boss was skimming from Marco's territories. Gives Marco financial motive on top of the succession motive.</div>
    </div>
    <div class="clue-card">
      <h4><span class="clue-num">#6</span> Phone Log</h4>
      <p>List of calls. "3:00 PM - D. DiMaggio (outgoing)" and "6:00 PM - T. Torino (incoming)"</p>
      <div class="points-to"><strong>Points to:</strong> Tommy called at 6 PM (the fake car trouble call). DiMaggio call is a red herring that makes Dominic look involved.</div>
    </div>
    <div class="clue-card">
      <h4><span class="clue-num">#7</span> The Clip-On Earring</h4>
      <p>Found under the desk. A woman's clip-on earring.</p>
      <div class="points-to"><strong>Points to:</strong> Nina lost it during the bottle swap. Could belong to several women, but Nina's presence + the appointment book narrows it down.</div>
    </div>
    <div class="clue-card">
      <h4><span class="clue-num">#8</span> The Crumpled Note</h4>
      <p>"I know what you did at the docks." Found in the Boss's hand.</p>
      <div class="points-to"><strong>Points to:</strong> Red herring pointing at Carlo. Actually about a resolved shipping dispute. Carlo can explain it away.</div>
    </div>
    <div class="clue-card">
      <h4><span class="clue-num">#9</span> Torn Photograph</h4>
      <p>A photograph torn in half. One half shows the Boss, the other half is missing.</p>
      <div class="points-to"><strong>Points to:</strong> Red herring suggesting personal animosity. Could be anyone. Multiple characters had reasons to be angry at the Boss.</div>
    </div>
    <div class="clue-card">
      <h4><span class="clue-num">#10</span> The Half-Empty Glass</h4>
      <p>A rocks glass with dark liquid residue on the desk.</p>
      <div class="points-to"><strong>Points to:</strong> The Boss drank from this glass. Combined with Nadia's testimony about arsenic in Amaretto = the poisoned drink.</div>
    </div>
  </div>
</section>`;

const SOLUTION_SECTION = `
<section id="solution">
  <div class="section-header">
    <div class="eyebrow">Solving It</div>
    <h2>How the Solution Comes Together</h2>
    <p>Teams need to establish all three legs of the conspiracy. Here's the evidence chain for each.</p>
  </div>

  <div class="solution-leg">
    <h3><span class="leg-num">Leg 1:</span> The Poison (Method)</h3>
    <p>Establish that the Boss was poisoned via his Amaretto, and the bottle was swapped.</p>
    <div class="evidence-chain">
      <span class="evidence-chip physical">Amaretto bottle (POISON under peeled label)</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip physical">Half-empty glass</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Nadia: arsenic in Amaretto</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Rosie: bottle label was crooked (swapped)</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip physical">Hardware receipt: arsenic purchased March 12</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Nadia: Bruno's Hardware is the only local arsenic source</span>
    </div>
  </div>

  <div class="solution-leg">
    <h3><span class="leg-num">Leg 2:</span> Nina Placed the Poison</h3>
    <p>Establish that Nina swapped the bottle during her 5:45 PM visit.</p>
    <div class="evidence-chain">
      <span class="evidence-chip physical">Appointment book: "Nina R. - 5:45 PM"</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Carmela: saw Nina leaving at ~5:50 looking rattled</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Elena: saw Nina leaving in a hurry</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip physical">Earring at the scene (Nina's)</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Nadia: Nina knew about heart condition</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Vinnie Jr.: caught Nina altering records</span>
    </div>
  </div>

  <div class="solution-leg">
    <h3><span class="leg-num">Leg 3:</span> Tommy Ensured the Boss Was Alone</h3>
    <p>Establish that Tommy's car alibi is false and he was at the scene.</p>
    <div class="evidence-chain">
      <span class="evidence-chip physical">Phone message: "car ready 4 PM"</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Sofia: saw Tommy's car at 7 PM</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Giorgio: saw car in alley at 8:30 PM</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Maxie: Tommy paid off $5K debt suddenly</span>
    </div>
  </div>

  <div class="solution-leg">
    <h3><span class="leg-num">Leg 4:</span> Marco Masterminded It</h3>
    <p>Establish that Marco had motive, made plans, and orchestrated the conspiracy.</p>
    <div class="evidence-chain">
      <span class="evidence-chip physical">Financial ledger: discrepancies in Martello District</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Enzo/Carlo: succession plan (Marco passed over)</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Dominic: Marco asked about "new leadership" 3 days before</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Contessa: saw Marco-Dominic meeting at The Black Rose</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Donna Maria: told Marco to "handle the situation"</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Sylvana: Marco visited her about "the future"</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Father Giuseppe: a conspirator confessed beforehand</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Rosie: saw Marco and Nina in private conversation</span>
      <span class="evidence-plus">+</span>
      <span class="evidence-chip testimony">Frankie: FBI intercepted "leadership change" call</span>
    </div>
  </div>

  <div class="murder-card" style="margin-top:2rem; border-left: 3px solid var(--gold);">
    <h3>What a Winning Accusation Needs</h3>
    <p>Name all three conspirators (Marco as murderer, Nina and Tommy as accomplices) and broadly explain their roles: Nina placed the poisoned bottle, Tommy faked his alibi to leave the Boss alone, Marco orchestrated the whole thing for a power grab. They don't need every detail perfect.</p>
  </div>
</section>`;

const CARD_GAME_SECTION = `
<section id="cardgame">
  <div class="section-header">
    <div class="eyebrow">Mini-Game</div>
    <h2>Card Game: Higher or Lower</h2>
    <p>Played once per team during their crime scene rotation. You run it.</p>
  </div>

  <div class="murder-grid">
    <div class="murder-card">
      <h3>Setup</h3>
      <p>Standard deck, shuffled. You deal. Played at the crime scene after the team finishes examining evidence.</p>
    </div>
    <div class="murder-card">
      <h3>Play</h3>
      <p>1. Flip the first card face up.<br>
      2. Team collectively guesses: higher or lower?<br>
      3. Flip. If correct, streak continues. If wrong (or tie), game over.<br>
      4. Cap at 5 correct guesses.</p>
    </div>
    <div class="murder-card">
      <h3>Scoring</h3>
      <p><strong>2 base tokens</strong>, guaranteed, just for playing.<br>
      <strong>+1 token per correct guess.</strong><br>
      Range: 2-7 tokens per team.</p>
    </div>
    <div class="murder-card">
      <h3>Cross-Exam Pick Order</h3>
      <p>Track scores. The team with the highest streak earns <strong>first pick</strong> in the cross-examination phase. Second-highest picks second. Ties broken by coin flip.</p>
    </div>
    <div class="murder-card">
      <h3>Physical Tokens</h3>
      <p>Use poker chips, coins, or slips of paper. Each token = one interrogation. Used tokens go back to you.</p>
    </div>
    <div class="murder-card">
      <h3>Edge Cases</h3>
      <p><strong>Team gets 5/5:</strong> Great, they earned it. Move on to tokens.<br>
      <strong>Team gets 0:</strong> They still get 2 base tokens. Keep energy positive.</p>
    </div>
  </div>
</section>`;

const INTERROGATION_SECTION = `
<section id="interrogation">
  <div class="section-header">
    <div class="eyebrow">Token Mechanics</div>
    <h2>Interrogation Rules</h2>
    <p>How teams use their earned tokens to extract secrets from other teams.</p>
  </div>

  <div class="solution-leg">
    <h3>The 5-Step Process</h3>
    <p>1. Team member approaches you and says who they want to interrogate.<br>
    2. You pull the target aside publicly: "Detective needs a word with you."<br>
    3. The target must reveal their <strong>secret</strong> to the interrogator.<br>
    4. The interrogator can ask follow-up questions about the secret.<br>
    5. Interrogation takes ~2-3 minutes, then both return to the floor.</p>
  </div>

  <div class="murder-grid">
    <div class="murder-card">
      <h3>Rules</h3>
      <p>One token = one person. Teams can split tokens among members or have one person use them all. Cannot interrogate your own teammates. Used tokens go back to you.</p>
    </div>
    <div class="murder-card">
      <h3>What Gets Revealed</h3>
      <p>The target reveals their <strong>secret</strong> only, not their full character packet. Conspirators reveal their cover secrets, which are incriminating but not confessional.</p>
    </div>
    <div class="murder-card">
      <h3>Cross-Examination Distinction</h3>
      <p>Interrogation tokens pull <strong>one person</strong> aside privately. Cross-examination is <strong>public</strong>, and the whole room hears. Cross-examined people must reveal <em>everything</em> they've learned, not just their secret.</p>
    </div>
  </div>
</section>`;

const EMERGENCY_SECTION = `
<section id="emergency">
  <div class="section-header">
    <div class="eyebrow">Troubleshooting</div>
    <h2>Emergency Protocols</h2>
    <p>What to do when things go off-script.</p>
  </div>

  <div class="murder-grid">
    <div class="murder-card">
      <h3>Energy Dips</h3>
      <p>Drop a hint from the hint ladder. Pull a conspicuous character aside for "additional questioning" in front of everyone. Remind teams they can use remaining interrogation tokens.</p>
    </div>
    <div class="murder-card">
      <h3>Conspirator Breaks Character</h3>
      <p>Play it off as a lie/misdirection: "That's what they WANT you to think." Talk to them privately and get them back on track.</p>
    </div>
    <div class="murder-card">
      <h3>Teams Not Cross-Examining</h3>
      <p>Announce: "I'd like to remind everyone that no single team has the full picture. I'd encourage you to compare notes."</p>
    </div>
    <div class="murder-card">
      <h3>Very Late Arrivals</h3>
      <p>Hand them their name badge and character packet. Brief their team leader: "A new witness has arrived." They join their team's investigation in progress.</p>
    </div>
  </div>
</section>`;

const HINTS_SECTION = `
<section id="hints">
  <div class="section-header">
    <div class="eyebrow">If Teams Are Stuck</div>
    <h2>Hint Ladder</h2>
    <p>Use these escalating hints one at a time, spaced out. Only use #4 if truly stuck with 15+ minutes left.</p>
  </div>

  <div class="hint-card">
    <span class="hint-level gentle">Gentle</span>
    <span class="hint-text">"Has anyone considered the Boss's evening routine? What did he like to drink?"</span>
  </div>
  <div class="hint-card">
    <span class="hint-level medium">Medium</span>
    <span class="hint-text">"I'd encourage the teams to compare what different people saw near The Velvet Curtain that evening."</span>
  </div>
  <div class="hint-card">
    <span class="hint-level strong">Strong</span>
    <span class="hint-text">"Three people worked together to make this happen. Think about who had access, who had opportunity, and who had the most to gain."</span>
  </div>
  <div class="hint-card">
    <span class="hint-level direct">Direct</span>
    <span class="hint-text">"Look at the appointment book again. Look at the phone messages. And ask yourselves who benefits from new leadership."</span>
  </div>
</section>`;

const RELATIONSHIPS_SECTION = `
<section id="relationships">
  <div class="section-header">
    <div class="eyebrow">Who Knows What About Whom</div>
    <h2>Character Relationship Map</h2>
    <p>Every cross-character connection that can surface during investigation.</p>
  </div>

  <table class="relationship-table">
    <thead>
      <tr>
        <th>Character</th>
        <th>Knows About</th>
        <th>What They Know</th>
        <th>Type</th>
      </tr>
    </thead>
    <tbody>
      <tr><td class="char-col">Carmela</td><td>Nina</td><td>Saw her leaving the office looking rattled at ~5:50 PM</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Carmela</td><td>Sofia</td><td>Knows about the affair - feels betrayed</td><td><span class="clue-tag herring">Herring</span></td></tr>
      <tr><td class="char-col">Sofia</td><td>Tommy</td><td>Saw his car parked on the street at 7 PM</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Sofia</td><td>The Boss</td><td>Argued with him at 4 PM about ending the affair</td><td><span class="clue-tag herring">Herring</span></td></tr>
      <tr><td class="char-col">Enzo</td><td>Carlo</td><td>Boss was naming Carlo as successor - drafted the papers</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Enzo</td><td>Marco</td><td>Boss planned to pass Marco over (gives Marco motive)</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Carlo</td><td>Enzo</td><td>Enzo has been unusually political - private meetings with allied capos</td><td><span class="clue-tag herring">Herring</span></td></tr>
      <tr><td class="char-col">Carlo</td><td>Carmela</td><td>Carmela asked him about inheritance days before the Boss died</td><td><span class="clue-tag herring">Herring</span></td></tr>
      <tr><td class="char-col">Elena</td><td>Nina</td><td>Saw someone matching Nina's description leaving in a hurry at ~5:45 PM</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Nadia</td><td>Nina</td><td>Nina knew about the Boss's heart condition (narrows who could plan a "natural" death)</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Kenny</td><td>The Scene</td><td>Was called at 8 PM, knows crime scene details he shouldn't</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Sylvana</td><td>Marco</td><td>Marco came to her club weeks before to discuss "the future"</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Father Giuseppe</td><td>A Conspirator</td><td>Someone confessed a plan involving others 3 days before. Can't name who.</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Donna Maria</td><td>Marco</td><td>Told him to "handle the situation" with her brother</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Dominic</td><td>Marco</td><td>Marco asked about "new leadership" support 3 days before</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Contessa</td><td>Marco + Dominic</td><td>Saw them meeting at The Black Rose 3 days before</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Contessa</td><td>Enzo</td><td>Spotted Enzo dining with unknown well-dressed men outside the neighborhood</td><td><span class="clue-tag herring">Herring</span></td></tr>
      <tr><td class="char-col">Maxie</td><td>Tommy</td><td>Ledger shows Tommy paid off $5K debt suddenly</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Maxie</td><td>Marco</td><td>Marco placed a bet on "a change in family management" two weeks before</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Vinnie Jr.</td><td>Nina</td><td>Found irregularities in her records - she was terrified when confronted</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Rosie</td><td>The Bottle</td><td>Noticed the Amaretto label was crooked - bottle was swapped</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Rosie</td><td>Nina</td><td>Saw Nina coming down the stairs at ~5:50 PM, rushing</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Giorgio</td><td>Tommy</td><td>Saw Tommy's car in the alley at 8:30 PM</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Serafina</td><td>Nina</td><td>Saw Nina looking nervous the day before the murder</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Serafina</td><td>Carmela</td><td>Carmela confided about the affair and the divorce lawyer</td><td><span class="clue-tag context">Context</span></td></tr>
      <tr><td class="char-col">Stella</td><td>Carmela</td><td>Carmela asked whether gambling debts die with the debtor</td><td><span class="clue-tag herring">Herring</span></td></tr>
      <tr><td class="char-col">Father Giuseppe</td><td>Carmela</td><td>Can confirm she was at church (supports her alibi)</td><td><span class="clue-tag context">Context</span></td></tr>
      <tr><td class="char-col">Frankie</td><td>Carlo</td><td>Can corroborate Carlo's alibi at the docks</td><td><span class="clue-tag context">Context</span></td></tr>
      <tr><td class="char-col">Stella</td><td>The Boss</td><td>Owes him $50K - debt disappears with his death</td><td><span class="clue-tag herring">Herring</span></td></tr>
      <tr><td class="char-col">Frankie</td><td>The Boss</td><td>Boss threatened to replace him at the union</td><td><span class="clue-tag herring">Herring</span></td></tr>
      <tr><td class="char-col">Nico</td><td>Stella</td><td>$50K debt to Boss - evaporates with his death</td><td><span class="clue-tag herring">Herring</span></td></tr>
      <tr><td class="char-col">Nico</td><td>Enzo</td><td>Spotted dining with unknown outsiders twice - secretive</td><td><span class="clue-tag herring">Herring</span></td></tr>
      <tr><td class="char-col">Nico</td><td>Carlo</td><td>Argued with Boss about unauthorized shipments</td><td><span class="clue-tag herring">Herring</span></td></tr>
      <tr><td class="char-col">Nico</td><td>Multiple</td><td>Financial irregularities across several territories + $50K rush laundering job</td><td><span class="clue-tag context">Context</span></td></tr>
      <tr><td class="char-col">Rosie</td><td>Marco + Nina</td><td>Saw them in intense private conversation at a back booth 2 weeks before</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Nadia</td><td>Arsenic source</td><td>Bruno's Hardware on 3rd Ave is the only local arsenic supplier</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Frankie</td><td>The Family</td><td>FBI intercepted call about "leadership change" two weeks before</td><td><span class="clue-tag real">Key</span></td></tr>
      <tr><td class="char-col">Serafina</td><td>Carmela</td><td>Called Mangano house at 9 PM, no answer, but Carmela says she was home</td><td><span class="clue-tag context">Context</span></td></tr>
    </tbody>
  </table>
</section>`;

// CSS is stored externally to keep this file readable
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400&family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');

  :root {
    --blood: #8B0000;
    --blood-light: #a52a2a;
    --gold: #C9A84C;
    --gold-dim: #a8893d;
    --noir: #0a0a0a;
    --dark: #111111;
    --card: #1a1a1a;
    --card-hover: #222222;
    --smoke: #2a2a2a;
    --ash: #999999;
    --bone: #e8e0d0;
    --cream: #f5f0e8;
    --team1: #2a6496;
    --team2: #8B0000;
    --team3: #4a7c3f;
    --conspirator: #C9A84C;
    --red-herring: #6b4c8a;
    --critical-clue: #c44;
  }

  * { margin: 0; padding: 0; box-sizing: border-box; }

  body { background: var(--noir); color: var(--bone); font-family: 'Inter', sans-serif; font-size: 15px; line-height: 1.6; overflow-x: hidden; }

  nav { position: fixed; top: 0; left: 0; right: 0; z-index: 1000; background: rgba(10,10,10,0.95); backdrop-filter: blur(12px); border-bottom: 1px solid rgba(201,168,76,0.15); padding: 0 2rem; }
  nav .nav-inner { max-width: 1400px; margin: 0 auto; display: flex; align-items: center; gap: 0.25rem; overflow-x: auto; scrollbar-width: none; padding: 0.75rem 0; }
  nav .nav-inner::-webkit-scrollbar { display: none; }
  nav a { color: var(--ash); text-decoration: none; font-size: 0.75rem; font-weight: 500; text-transform: uppercase; letter-spacing: 0.08em; padding: 0.4rem 0.7rem; border-radius: 4px; white-space: nowrap; transition: all 0.2s; }
  nav a:hover, nav a.active { color: var(--gold); background: rgba(201,168,76,0.08); }

  .hero { min-height: 100vh; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; padding: 6rem 2rem 4rem; background: radial-gradient(ellipse at 50% 30%, rgba(139,0,0,0.12) 0%, transparent 70%); position: relative; }
  .hero::after { content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 200px; background: linear-gradient(to bottom, transparent, var(--noir)); }
  .hero-label { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.3em; color: var(--gold); margin-bottom: 1.5rem; }
  .hero h1 { font-family: 'Playfair Display', serif; font-size: clamp(2.5rem, 6vw, 5rem); font-weight: 900; color: var(--cream); line-height: 1.1; margin-bottom: 0.5rem; }
  .hero h1 span { color: var(--blood); }
  .hero .subtitle { font-family: 'Playfair Display', serif; font-style: italic; font-size: clamp(1rem, 2vw, 1.4rem); color: var(--ash); margin-bottom: 3rem; }
  .hero-stats { display: flex; gap: 3rem; flex-wrap: wrap; justify-content: center; position: relative; z-index: 1; }
  .hero-stat { text-align: center; }
  .hero-stat .num { font-family: 'Playfair Display', serif; font-size: 2.5rem; font-weight: 900; color: var(--gold); }
  .hero-stat .label { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.15em; color: var(--ash); }

  section { max-width: 1400px; margin: 0 auto; padding: 5rem 2rem; }
  .section-header { margin-bottom: 3rem; }
  .section-header .eyebrow { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.25em; color: var(--gold); margin-bottom: 0.5rem; }
  .section-header h2 { font-family: 'Playfair Display', serif; font-size: clamp(1.8rem, 3vw, 2.8rem); font-weight: 900; color: var(--cream); }
  .section-header p { color: var(--ash); margin-top: 0.75rem; max-width: 700px; font-size: 0.95rem; }
  .divider { border: none; height: 1px; background: linear-gradient(to right, transparent, rgba(201,168,76,0.2), transparent); margin: 0 auto; max-width: 1400px; }

  .murder-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.5rem; }
  .murder-card { background: var(--card); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; padding: 1.75rem; }
  .murder-card h3 { font-family: 'Playfair Display', serif; font-size: 1.1rem; color: var(--gold); margin-bottom: 0.75rem; }
  .murder-card p { color: var(--ash); font-size: 0.9rem; line-height: 1.7; }

  .timeline { position: relative; padding-left: 3rem; }
  .timeline::before { content: ''; position: absolute; left: 0.55rem; top: 0; bottom: 0; width: 2px; background: linear-gradient(to bottom, var(--blood), var(--gold), var(--blood)); }
  .timeline-item { position: relative; margin-bottom: 1.75rem; padding-left: 1rem; }
  .timeline-item::before { content: ''; position: absolute; left: -2.55rem; top: 0.45rem; width: 10px; height: 10px; border-radius: 50%; background: var(--blood); border: 2px solid var(--gold); }
  .timeline-item.critical::before { background: var(--gold); box-shadow: 0 0 8px rgba(201,168,76,0.5); }
  .timeline-time { font-family: 'JetBrains Mono', monospace; font-size: 0.8rem; color: var(--gold); font-weight: 500; }
  .timeline-event { color: var(--bone); font-size: 0.9rem; margin-top: 0.2rem; }
  .timeline-detail { color: var(--ash); font-size: 0.8rem; margin-top: 0.25rem; font-style: italic; }

  .team-section { margin-bottom: 4rem; }
  .team-header { display: flex; align-items: center; gap: 1rem; margin-bottom: 1.5rem; padding-bottom: 0.75rem; border-bottom: 2px solid; }
  .team-header.team-1 { border-color: var(--team1); }
  .team-header.team-2 { border-color: var(--team2); }
  .team-header.team-3 { border-color: var(--team3); }
  .team-badge { padding: 0.3rem 0.8rem; border-radius: 4px; font-size: 0.65rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; color: white; }
  .team-1 .team-badge { background: var(--team1); }
  .team-2 .team-badge { background: var(--team2); }
  .team-3 .team-badge { background: var(--team3); }
  .team-header h3 { font-family: 'Playfair Display', serif; font-size: 1.5rem; color: var(--cream); }
  .team-header .conspirator-note { font-size: 0.75rem; color: var(--gold); margin-left: auto; font-style: italic; }
  .characters-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(380px, 1fr)); gap: 1.25rem; }
  .char-card { background: var(--card); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; overflow: hidden; transition: border-color 0.2s; }
  .char-card:hover { border-color: rgba(255,255,255,0.12); }
  .char-card.conspirator { border-color: rgba(201,168,76,0.3); }
  .char-card.murderer { border-color: rgba(139,0,0,0.5); box-shadow: 0 0 20px rgba(139,0,0,0.1); }
  .char-card-top { padding: 1.25rem 1.5rem; display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; }
  .char-name { font-family: 'Playfair Display', serif; font-size: 1.15rem; font-weight: 700; color: var(--cream); line-height: 1.3; }
  .char-role { font-size: 0.8rem; color: var(--ash); margin-top: 0.15rem; }
  .char-player { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--gold-dim); margin-top: 0.35rem; }
  .char-badges { display: flex; gap: 0.4rem; flex-shrink: 0; flex-wrap: wrap; justify-content: flex-end; }
  .badge { font-size: 0.6rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; padding: 0.2rem 0.5rem; border-radius: 3px; }
  .badge-murderer { background: var(--blood); color: white; }
  .badge-accomplice { background: var(--conspirator); color: var(--noir); }
  .badge-critical { background: rgba(255,255,255,0.08); color: var(--ash); }
  .badge-noncritical { background: rgba(255,255,255,0.04); color: #666; }
  .char-details { padding: 0 1.5rem 1.5rem; }
  .char-section { margin-bottom: 1rem; }
  .char-section:last-child { margin-bottom: 0; }
  .char-section-label { font-size: 0.65rem; text-transform: uppercase; letter-spacing: 0.15em; color: var(--gold-dim); margin-bottom: 0.35rem; font-weight: 600; }
  .char-section-label.secret-label { color: var(--blood-light); }
  .char-section p, .char-section li { font-size: 0.85rem; color: var(--ash); line-height: 1.65; }
  .char-section ul { list-style: none; padding: 0; }
  .char-section li { padding-left: 1rem; position: relative; margin-bottom: 0.3rem; }
  .char-section li::before { content: ''; position: absolute; left: 0; top: 0.55rem; width: 4px; height: 4px; border-radius: 50%; background: var(--gold-dim); }
  .alibi-box { background: rgba(255,255,255,0.03); border-left: 3px solid var(--gold-dim); padding: 0.75rem 1rem; border-radius: 0 4px 4px 0; font-style: italic; font-size: 0.85rem; color: var(--bone); line-height: 1.7; }
  .secret-box { background: rgba(139,0,0,0.08); border-left: 3px solid var(--blood); padding: 0.75rem 1rem; border-radius: 0 4px 4px 0; font-size: 0.85rem; color: var(--bone); line-height: 1.7; }
  .clue-tag { display: inline-block; font-size: 0.65rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; padding: 0.15rem 0.4rem; border-radius: 3px; margin-right: 0.3rem; vertical-align: middle; }
  .clue-tag.real { background: rgba(196,68,68,0.2); color: #e57373; }
  .clue-tag.herring { background: rgba(107,76,138,0.2); color: #b39ddb; }
  .clue-tag.context { background: rgba(66,165,245,0.15); color: #64b5f6; }

  .clues-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(350px, 1fr)); gap: 1.25rem; margin-bottom: 3rem; }
  .clue-card { background: var(--card); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; padding: 1.5rem; }
  .clue-card h4 { font-family: 'Playfair Display', serif; font-size: 1rem; color: var(--cream); margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem; }
  .clue-num { font-family: 'JetBrains Mono', monospace; font-size: 0.7rem; background: rgba(201,168,76,0.15); color: var(--gold); padding: 0.15rem 0.4rem; border-radius: 3px; }
  .clue-card p { font-size: 0.85rem; color: var(--ash); line-height: 1.65; margin-bottom: 0.5rem; }
  .clue-card .points-to { font-size: 0.8rem; color: var(--bone); margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid rgba(255,255,255,0.05); }
  .clue-card .points-to strong { color: var(--gold); }

  .relationship-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; margin-top: 1.5rem; }
  .relationship-table th { text-align: left; padding: 0.75rem 1rem; background: var(--card); color: var(--gold); font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.1em; font-weight: 600; position: sticky; top: 3rem; z-index: 10; }
  .relationship-table td { padding: 0.6rem 1rem; border-bottom: 1px solid rgba(255,255,255,0.04); color: var(--ash); vertical-align: top; }
  .relationship-table tr:hover td { background: rgba(255,255,255,0.02); }
  .relationship-table .char-col { color: var(--cream); font-weight: 500; white-space: nowrap; }

  .phase-card { background: var(--card); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; padding: 2rem; margin-bottom: 1.5rem; display: grid; grid-template-columns: 120px 1fr; gap: 2rem; align-items: start; }
  @media (max-width: 600px) { .phase-card { grid-template-columns: 1fr; gap: 1rem; } }
  .phase-meta { text-align: center; }
  .phase-number { font-family: 'Playfair Display', serif; font-size: 2.5rem; font-weight: 900; color: var(--gold); line-height: 1; }
  .phase-time { font-family: 'JetBrains Mono', monospace; font-size: 0.75rem; color: var(--ash); margin-top: 0.25rem; }
  .phase-content h3 { font-family: 'Playfair Display', serif; font-size: 1.2rem; color: var(--cream); margin-bottom: 0.75rem; }
  .phase-content p, .phase-content li { font-size: 0.9rem; color: var(--ash); line-height: 1.7; }
  .phase-content ul { list-style: none; padding: 0; margin-top: 0.5rem; }
  .phase-content li { padding-left: 1.25rem; position: relative; margin-bottom: 0.4rem; }
  .phase-content li::before { content: ''; position: absolute; left: 0; top: 0.55rem; width: 5px; height: 5px; border-radius: 50%; background: var(--gold-dim); }

  .solution-leg { background: var(--card); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; padding: 2rem; margin-bottom: 1.5rem; }
  .solution-leg h3 { font-family: 'Playfair Display', serif; font-size: 1.2rem; color: var(--cream); margin-bottom: 0.5rem; }
  .solution-leg h3 .leg-num { color: var(--gold); margin-right: 0.5rem; }
  .solution-leg p { font-size: 0.9rem; color: var(--ash); line-height: 1.7; margin-bottom: 0.5rem; }
  .evidence-chain { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.75rem; }
  .evidence-chip { font-size: 0.75rem; padding: 0.3rem 0.7rem; border-radius: 4px; background: rgba(255,255,255,0.05); color: var(--bone); border: 1px solid rgba(255,255,255,0.08); }
  .evidence-chip.physical { border-color: rgba(201,168,76,0.3); color: var(--gold); }
  .evidence-chip.testimony { border-color: rgba(100,181,246,0.3); color: #64b5f6; }
  .evidence-plus { color: var(--ash); align-self: center; font-weight: 300; }

  .hint-card { background: var(--card); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; padding: 1.25rem 1.5rem; margin-bottom: 1rem; display: flex; gap: 1.25rem; align-items: flex-start; }
  .hint-level { font-family: 'JetBrains Mono', monospace; font-size: 0.65rem; text-transform: uppercase; letter-spacing: 0.1em; padding: 0.2rem 0.6rem; border-radius: 3px; flex-shrink: 0; font-weight: 600; }
  .hint-level.gentle { background: rgba(76,175,80,0.15); color: #81c784; }
  .hint-level.medium { background: rgba(255,183,77,0.15); color: #ffb74d; }
  .hint-level.strong { background: rgba(255,112,67,0.15); color: #ff8a65; }
  .hint-level.direct { background: rgba(244,67,54,0.15); color: #ef5350; }
  .hint-text { font-size: 0.9rem; color: var(--bone); font-style: italic; line-height: 1.6; }

  details { margin-bottom: 0.5rem; }
  details summary { cursor: pointer; font-size: 0.85rem; color: var(--bone); padding: 0.5rem 0; list-style: none; display: flex; align-items: center; gap: 0.5rem; }
  details summary::before { content: '+'; font-family: 'JetBrains Mono', monospace; font-size: 0.8rem; color: var(--gold); width: 1.2rem; text-align: center; flex-shrink: 0; }
  details[open] summary::before { content: '-'; }
  details summary::-webkit-details-marker { display: none; }
  details .detail-content { padding: 0.5rem 0 0.5rem 1.7rem; font-size: 0.85rem; color: var(--ash); line-height: 1.7; }

  footer { text-align: center; padding: 3rem 2rem; border-top: 1px solid rgba(255,255,255,0.05); color: #444; font-size: 0.75rem; }

  @media (max-width: 500px) {
    .characters-grid { grid-template-columns: 1fr; }
    .clues-grid { grid-template-columns: 1fr; }
    .murder-grid { grid-template-columns: 1fr; }
    section { padding: 3rem 1rem; }
  }
`;

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
