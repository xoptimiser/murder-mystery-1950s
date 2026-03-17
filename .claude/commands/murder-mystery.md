---
description: Configure the murder mystery for your party
---

You are helping the host set up a 1950s mafia murder mystery party game. Walk through these phases conversationally, one at a time. Use AskUserQuestion for each input step. Use hyphens ( - ), never em dashes.

## Phase 1: Welcome
Explain the game:
- 1950s mafia murder mystery, Knives Out tone
- 12-22 players (not counting the host, who plays the detective)
- ~90 minutes of gameplay
- Each player gets a secret web dossier with their character, alibi, secrets, and relationships
- 3 teams investigate, one murderer + two accomplices hidden among them

## Phase 2: Player Roster
Ask:
1. How many players? (must be 12-22)
2. List all player names (first and last)
3. What's the host's real name? (needed for the detective character)
4. What's the detective's character name? (This is the host's in-game persona. Suggest a 1950s noir-style name using the host's last name - e.g., if the host is "Jane Smith", suggest something like Detective Jimmy "The Mick" Smith)

## Phase 3: Cast the Conspiracy
Explain that 3 players will secretly be the murderer and accomplices. They need:
- A good poker face
- Ability to keep a secret
- Willingness to actively mislead other players

Ask:
1. Who should be the murderer? (plays Marco "The Hammer" Martello, the underboss)
2. Who should be Accomplice #1? (plays Nina Rossetti, the secretary - she swapped the poison bottle)
3. Who should be Accomplice #2? (plays Tommy "Two-Tone" Torino, the driver - he faked his alibi)

## Phase 4: Couples & Constraints
Ask if there are any couples or close friends who should be split across different teams. Record these as constraints for team assignment.

## Phase 5: Character Assignment
Read `config/character_priority.json` to get the full character list.

Assignment rules:
- The 3 conspirators are fixed to their characters (Marco, Nina, Tommy)
- Each conspirator goes on a different team (Marco=Team 3 Inner Circle, Nina=Team 2 Velvet Curtain, Tommy=Team 1 Waterfront Crew)
- Characters with `npc_priority` values convert to NPCs when there aren't enough players
- Maxie (npc_priority 1) is ALWAYS an NPC
- For the remaining active characters, assign players respecting:
  - Couple/constraint splits across teams
  - Team balance (aim for equal sizes)
  - Critical characters should be assigned to reliable players if the host has preferences

Calculate how many characters become NPCs: 23 - 1 (Maxie, always NPC) - player_count = number of additional NPCs. Convert characters with the lowest npc_priority values first (after Maxie).

Present the assignment as a table:
| Player | Character | Team | Role |
Show NPCs separately.

Ask if they want to swap any assignments.

## Phase 6: Photos
Instruct the host to:
1. Create a `photos/` directory in the project root (if it doesn't exist)
2. Drop in a photo for each player, named as `[FirstName].png` or `[FirstName LastName].png`
3. Include a detective photo named `Detective.png` (or whatever name they prefer)
4. Photos should be roughly square, any size (they'll be resized automatically)

Ask if they want to proceed to generation or set up photos first.

## Phase 7: Generate
Write `config/game_config.json` with this structure:
```json
{
  "detective_name": "Jimmy 'The Mick' Smith",
  "detective_photo": "Detective.png",
  "domain": "localhost",
  "assignments": [
    {
      "player_name": "Jane Smith",
      "character_name": "Marco \"The Hammer\" Martello",
      "team": "The Inner Circle (Team 3)",
      "active": true,
      "conspirator_role": "murderer",
      "photo": "Jane.png"
    },
    {
      "player_name": null,
      "character_name": "Maxie \"The Mouth\" Montagna",
      "team": "The Velvet Curtain (Team 2)",
      "active": false,
      "conspirator_role": null,
      "npc_status": "Missing",
      "photo": null
    }
  ]
}
```

Then run the generators:
```bash
cd generator && npm install
node generate_site.js
node generate_host_guide.js
node generate_printables.js
```

Show the contents of `site/_links.md` so the host can see all the URLs.

## Phase 8: Deploy
Offer two options:
1. **Local preview**: Open the site files directly in a browser
2. **Cloudflare Pages**: Guide through deployment:
   - Install wrangler: `npm install -g wrangler`
   - Login: `wrangler login`
   - Deploy: `wrangler pages deploy site/ --project-name=murder-mystery`
   - The URLs in _links.md will work once deployed

After deployment, remind the host to:
- Send each player their unique dossier URL (from _links.md)
- Send the conspirator briefing separately to the 3 conspirators
- Print the host guide (game_breakdown.html), worksheets, and name badges
- Set up the crime scene using crime_scene_setup.md
- Have fun!
