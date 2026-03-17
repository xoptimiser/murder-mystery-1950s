import { marked } from 'marked';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { resolve, join } from 'path';
import { randomBytes } from 'crypto';
import sharp from 'sharp';
import { parseAllCharacters, loadConfig } from './parse_characters.js';
import SUMMARIES from './summaries.js';
import { buildHtml, buildInterviewReportHtml } from './site_template.js';

const PROJECT_DIR = resolve(import.meta.dirname, '..');
const SITE_DIR = resolve(PROJECT_DIR, 'site');
const PHOTOS_DIR = resolve(PROJECT_DIR, 'photos');

function buildStoryText(detectivePhotoBase64, config) {
  const detectiveName = config.detective_name || 'The Detective';
  // Split detective name into parts for the signoff
  // e.g. "Patrick 'The Mick' Rattigan" -> "- Detective Patrick\n'The Mick' Rattigan"
  const nameParts = detectiveName.split(' ');
  let signoffLine;
  if (nameParts.length <= 2) {
    signoffLine = `- Detective ${detectiveName}`;
  } else {
    // Put first name on first line, rest on second
    signoffLine = `- Detective ${nameParts[0]}<br>${nameParts.slice(1).join(' ')}`;
  }

  return `
    <p>Boss Vincent "The Executioner" Mangano is dead.</p>
    <p>He was found in his private office above The Velvet Curtain nightclub. The coroner says heart attack. I say murder. The Boss had plenty of enemies, and one of them finally made a move.</p>
    <p>You're receiving this because you had a connection to the Boss. Access. Motive. Maybe both. I'm bringing everyone in, and I expect full cooperation.</p>
    <p>When we meet, you'll be placed into one of three investigative teams. Your job: figure out who killed the Boss, how they did it, and who helped.</p>
    <p>Everyone is a suspect. Trust no one completely.</p>
    <div class="story-signoff-block">
      ${detectivePhotoBase64 ? `<div class="detective-photo-frame"><img src="${detectivePhotoBase64}" class="detective-photo" alt="Detective" loading="lazy"></div>` : ''}
      <p class="story-signoff">${signoffLine}</p>
    </div>
  `;
}

function buildInstructionsText() {
  return `
    <div class="step">
      <span class="step-number">Step 1: Team Meeting</span>
      <p>You'll meet with your team and share everything: your alibi, what you know, and your secret. Nothing held back within the team. Your team captain will have a crime report worksheet to track it all.</p>
    </div>
    <div class="step">
      <span class="step-number">Step 2: Crime Scene</span>
      <p>Each team takes a turn examining the crime scene with the detective. While one team is at the scene, the rest of you mingle, share alibis across teams, trade information, and fill in your worksheets.</p>
    </div>
    <div class="step">
      <span class="step-number">Step 3: Card Game</span>
      <p>Each team plays Higher or Lower to earn interrogation tokens. Tokens let you pull someone from another team aside and force them to reveal their secret.</p>
    </div>
    <div class="step">
      <span class="step-number">Step 4: Cross-Examination</span>
      <p>Each team picks one person from another team to grill publicly. That person has to reveal everything they've learned, including their secret.</p>
    </div>
    <div class="step">
      <span class="step-number">Step 5: Final Accusation</span>
      <p>All three teams submit their accusations at the same time. Name the killer, their accomplices, and explain how it was done. The team that gets it right wins.</p>
    </div>

    <h3>Ground Rules</h3>
    <p><strong>Tell the truth.</strong> When you share your alibi, what you know, or your secret, it has to be the truth. You can choose when and who to share with, but no lying.</p>
    <p><strong>Secrets stay within your team</strong> unless revealed through interrogation tokens or cross-examination. You can share your alibi and "What You Know" with anyone.</p>
    <p><strong>Be honest when forced.</strong> If someone uses an interrogation token on you, or you're selected for cross-examination, you have to share your secret truthfully.</p>
    <p><strong>Stay in character.</strong> Use your character name. Refer to others by their character names. It makes everything better.</p>
  `;
}

async function loadOrCreateSlugs(characters) {
  const slugsPath = resolve(SITE_DIR, 'slugs.json');
  let slugs = {};
  try {
    slugs = JSON.parse(await readFile(slugsPath, 'utf-8'));
  } catch { /* first run */ }

  const usedSlugs = new Set(Object.values(slugs));
  for (const char of characters) {
    if (!slugs[char.slugKey]) {
      let slug;
      do {
        slug = randomBytes(4).toString('hex');
      } while (usedSlugs.has(slug));
      slugs[char.slugKey] = slug;
      usedSlugs.add(slug);
    }
  }

  await writeFile(slugsPath, JSON.stringify(slugs, null, 2) + '\n');
  return slugs;
}

async function main() {
  const startTime = Date.now();

  // Load config
  console.log('Loading config...');
  const config = await loadConfig();
  const domain = config.domain || 'localhost';

  // Parse characters with config
  console.log('Parsing character files...');
  const characters = await parseAllCharacters(config);
  console.log(`Parsed ${characters.length} characters (${characters.filter(c => c.isActive).length} active, ${characters.filter(c => !c.isActive).length} NPCs).`);

  // Load conspirator briefing
  console.log('Loading conspirator briefing...');
  const conspiratorMd = await readFile(resolve(PROJECT_DIR, 'conspirator_briefing.md'), 'utf-8');
  const briefingBody = conspiratorMd
    .split('\n')
    .slice(3)
    .join('\n');
  const conspiratorBriefingHtml = marked.parse(briefingBody);

  // Load detective photo
  let detectivePhotoBase64 = '';
  const detectivePhoto = config.detective_photo;
  if (detectivePhoto) {
    try {
      const srcPath = resolve(PHOTOS_DIR, detectivePhoto);
      const thumbDir = resolve(import.meta.dirname, '.thumbs');
      await mkdir(thumbDir, { recursive: true });
      const thumbPath = resolve(thumbDir, 'detective.400.jpg');
      await sharp(srcPath)
        .resize(400, 400, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 80 })
        .toFile(thumbPath);
      const photoBuffer = await readFile(thumbPath);
      detectivePhotoBase64 = `data:image/jpeg;base64,${photoBuffer.toString('base64')}`;
    } catch (e) {
      console.warn('Warning: Could not load detective photo');
    }
  }

  const storyText = buildStoryText(detectivePhotoBase64, config);
  const instructionsText = buildInstructionsText();

  // Ensure site directory exists
  await mkdir(SITE_DIR, { recursive: true });

  // Load or create slugs (keyed by character name for stability)
  const slugs = await loadOrCreateSlugs(characters);

  // Generate HTML for each character
  for (const character of characters) {
    const slug = slugs[character.slugKey];
    const dir = resolve(SITE_DIR, slug);
    await mkdir(dir, { recursive: true });

    let html;
    if (!character.isActive) {
      html = buildInterviewReportHtml(character, characters, SUMMARIES, config);
    } else {
      html = buildHtml(character, characters, SUMMARIES, storyText, instructionsText, conspiratorBriefingHtml, config);
    }
    await writeFile(resolve(dir, 'index.html'), html);

    const tag = character.isConspirator ? ' [CONSPIRATOR]' :
                !character.isActive ? ` [NPC-${(character.status || 'MISSING').toUpperCase()}]` : '';
    console.log(`  > ${slug}/index.html - ${character.name}${character.player ? ` (${character.player})` : ''}${tag}`);
  }

  // Write _links.md
  const lines = ['# Character Dossier Links\n'];
  for (const character of characters) {
    const slug = slugs[character.slugKey];
    if (character.isActive) {
      lines.push(`**${character.player} (${character.name})**: https://${domain}/${slug}`);
    } else {
      lines.push(`**${character.name} [${character.status || 'NPC'}]**: https://${domain}/${slug}`);
    }
  }
  lines.push('');
  await writeFile(resolve(SITE_DIR, '_links.md'), lines.join('\n'));
  console.log(`  > _links.md`);

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`\nDone! Generated ${characters.length} pages in ${elapsed}s -> site/`);
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
