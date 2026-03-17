import { readFile, readdir, mkdir } from 'fs/promises';
import { statSync } from 'fs';
import { join, resolve } from 'path';
import sharp from 'sharp';

const PROJECT_DIR = resolve(import.meta.dirname, '..');
const CHARACTERS_DIR = resolve(PROJECT_DIR, 'characters');
const PHOTOS_DIR = resolve(PROJECT_DIR, 'photos');
const THUMB_DIR = resolve(import.meta.dirname, '.thumbs');

/**
 * Resize an image to a JPEG thumbnail using sharp (cross-platform).
 * Returns the path to the cached thumbnail.
 */
async function getThumb(srcPath, cacheKey, maxPx) {
  const safeName = cacheKey.replace(/\s+/g, '_').replace(/\.[^.]+$/, `.${maxPx}.jpg`);
  const thumbPath = join(THUMB_DIR, safeName);
  try {
    const { mtimeMs: srcMtime } = statSync(srcPath);
    try {
      const { mtimeMs: thumbMtime } = statSync(thumbPath);
      if (thumbMtime > srcMtime) return thumbPath;
    } catch { /* thumb doesn't exist yet */ }
  } catch { /* source doesn't exist */ return null; }

  await sharp(srcPath)
    .resize(maxPx, maxPx, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 80 })
    .toFile(thumbPath);

  return thumbPath;
}

function extractSection(content, heading) {
  const regex = new RegExp(`## ${heading}\\n\\n([\\s\\S]*?)(?=\\n## |$)`, 'i');
  const match = content.match(regex);
  return match ? match[1].trim() : '';
}

/**
 * Load game_config.json. Returns the config object.
 */
export async function loadConfig() {
  const configPath = resolve(PROJECT_DIR, 'config', 'game_config.json');
  return JSON.parse(await readFile(configPath, 'utf-8'));
}

/**
 * Inject player names into relationship text.
 * For each active character, appends (PlayerFirstName) after character names
 * in the Key Relationships section.
 */
function injectPlayerNames(relationships, characterPlayerMap) {
  let text = relationships;
  for (const [charName, playerName] of Object.entries(characterPlayerMap)) {
    if (!playerName) continue;
    const firstName = playerName.split(' ')[0];

    // Build name variants to match:
    // Full name: Tommy "Two-Tone" Torino
    // Without nickname: Tommy Torino
    // Short forms: Donna Maria, Father Giuseppe, etc.
    const variants = new Set();
    variants.add(charName);

    // Strip nickname in quotes: Tommy "Two-Tone" Torino -> Tommy Torino
    const withoutNickname = charName.replace(/\s*"[^"]*"\s*/g, ' ').replace(/\s+/g, ' ').trim();
    if (withoutNickname !== charName) variants.add(withoutNickname);

    // First + last only (for names like "Donna Maria Calabrese" -> "Donna Maria")
    // Also handles "Vincenzo "Vinnie Jr." Mangano" -> "Vinnie Jr." short form
    const nameParts = charName.replace(/"[^"]*"/g, '').replace(/\s+/g, ' ').trim().split(' ');
    if (nameParts.length > 2) {
      // First two words: e.g., "Donna Maria" from "Donna Maria Calabrese"
      variants.add(nameParts.slice(0, 2).join(' '));
    }

    // For each variant, try to match in bold relationship entries
    for (const variant of variants) {
      const escapedName = variant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const pattern = new RegExp(`(\\*\\*${escapedName})(:\\*\\*)`, 'g');
      text = text.replace(pattern, `$1 (${firstName})$2`);
    }
  }
  return text;
}

/**
 * Parse all character files and enrich with config data.
 * Config provides: player assignments, active/NPC status, photo mappings.
 */
export async function parseAllCharacters(config) {
  await mkdir(THUMB_DIR, { recursive: true });

  const files = (await readdir(CHARACTERS_DIR))
    .filter(f => f.endsWith('.md'))
    .sort();

  // Build a character-name-to-player-name map from config
  const characterPlayerMap = {};
  for (const assignment of config.assignments) {
    characterPlayerMap[assignment.character_name] = assignment.player_name;
  }

  const characters = [];

  for (const file of files) {
    const content = await readFile(join(CHARACTERS_DIR, file), 'utf-8');
    const lines = content.split('\n');

    // Line 1: # Character Name
    const name = lines[0].replace(/^#\s+/, '').trim();

    // Line 2: ## Role
    const role = lines[1].replace(/^##\s+/, '').trim();

    // Team and Status from config or file
    let team = '';
    let status = '';
    for (const line of lines.slice(0, 10)) {
      const teamMatch = line.match(/\*\*Team:\*\*\s*(.+)/);
      if (teamMatch) team = teamMatch[1].trim();
      const statusMatch = line.match(/\*\*Status:\*\*\s*(.+)/);
      if (statusMatch) status = statusMatch[1].trim();
    }

    // Look up this character in config
    const assignment = config.assignments.find(a => a.character_name === name);
    const player = assignment ? assignment.player_name : '';
    const isActive = assignment ? assignment.active : false;
    const isConspirator = assignment ? (assignment.conspirator_role != null) : false;
    const isMurderer = assignment ? (assignment.conspirator_role === 'murderer') : false;

    // If character is NPC, determine status
    if (!isActive && !status) {
      // NPCs that aren't already marked get "Missing" status for the interview report
      status = assignment?.npc_status || 'Missing';
    }
    if (isActive) {
      status = ''; // Active characters have no NPC status
    }

    // Override team from config if assigned
    if (assignment && assignment.team) {
      team = assignment.team;
    }

    // Extract sections
    const backstory = extractSection(content, 'Your Backstory');
    const alibi = extractSection(content, 'Your Alibi');
    const whatYouKnow = extractSection(content, 'What You Know');
    const secret = extractSection(content, 'Your Secret');
    let relationships = extractSection(content, 'Key Relationships');
    const costume = extractSection(content, 'Costume Suggestion');

    // Inject player names into relationships for active characters
    if (isActive && player) {
      relationships = injectPlayerNames(relationships, characterPlayerMap);
    }

    // Use character name as slug key (stable across different hosts)
    const slugKey = name;

    // Load photos from photos/ directory
    const photoFile = assignment?.photo || null;
    let photoBase64 = '';
    let castPhotoBase64 = '';
    if (photoFile) {
      const srcPath = join(PHOTOS_DIR, photoFile);
      try {
        const portraitThumb = await getThumb(srcPath, photoFile, 400);
        if (portraitThumb) {
          const buf = await readFile(portraitThumb);
          photoBase64 = `data:image/jpeg;base64,${buf.toString('base64')}`;
        }
        const castThumb = await getThumb(srcPath, photoFile, 300);
        if (castThumb) {
          const buf = await readFile(castThumb);
          castPhotoBase64 = `data:image/jpeg;base64,${buf.toString('base64')}`;
        }
      } catch (e) {
        console.warn(`Warning: Could not load photo for ${name} (${photoFile})`);
      }
    }

    characters.push({
      file,
      name,
      role,
      player,
      team,
      status,
      backstory,
      alibi,
      whatYouKnow,
      secret,
      relationships,
      costume,
      slugKey,
      photoBase64,
      castPhotoBase64,
      isConspirator,
      isMurderer,
      isActive,
    });
  }

  return characters;
}
