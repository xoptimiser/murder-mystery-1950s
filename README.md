# Murder Mystery: The Mangano Disappearance

**A 1950s mafia murder mystery party game for 12-22 players.**

The Boss is missing. The family is nervous. Everyone at the table has a secret - and someone has blood on their hands.

In this tabletop murder mystery, one host plays the detective and guests play suspects drawn from the inner circle of a fictional 1950s New York crime family. Three teams investigate the disappearance of Boss Vincent "The Executioner" Mangano through crime scene evidence, interrogations, and a card game showdown - while the real killers sit among them, lying through their teeth.

## Quick Start

1. Clone the repo
2. Install dependencies:
   ```bash
   cd generator && npm install
   ```
3. Run `/murder-mystery` in [Claude Code](https://claude.ai/claude-code) to configure the game for your group

The setup skill walks you through player assignments, photo setup, and generating all game materials.

## Features

- **Web dossiers** - Each player gets a private URL with their character, alibi, secrets, and relationships. No printing required for players
- **Flexible cast** - 23 characters scale from 12 to 22 players. Unused characters automatically convert to NPC police interview transcripts
- **Printable props** - Name badges, team worksheets, and a complete host guide
- **Three conspiracy roles** - One murderer and two accomplices hidden across three teams, each with a cover story and coordinated alibis
- **Complete host guide** - Phase-by-phase instructions, timing cues, and a full evidence reference

## How the Game Works

**Duration:** ~90 minutes including setup

**Setup (15 min):** Guests arrive, get name badges, and review their dossiers on their phones.

**Team Investigation (20 min):** Three teams - the Waterfront Crew, the Velvet Curtain, and the Inner Circle - examine physical crime scene evidence and share what they know from their character dossiers.

**Higher or Lower (10 min):** A card game where teams compete for interrogation advantage. The winning team picks first in cross-examination.

**Cross-Examination (20 min):** Teams interrogate suspects from other teams. Each team has a limited number of interrogation tokens - spend them wisely.

**Final Deliberation (10 min):** Teams fill out crime report worksheets with their accusation: who did it, how, and why.

**The Reveal (10 min):** The detective presents the solution. The truth about the Mangano disappearance comes out.

## Requirements

- [Claude Code](https://claude.ai/claude-code) for game setup and configuration
- Node.js 18+ for the generator pipeline
- A printer for the host guide, name badges, and worksheets
- 12-22 guests with a taste for drama

## Project Structure

```
characters/          # 23 character template files
config/              # Character metadata and game config
generator/           # Site and printable generators
crime_scene_setup.md # Physical clue placement guide
conspirator_briefing.md # Secret briefing for the 3 conspirators
reveal_script.md     # The detective's reveal speech
worksheet.html       # Team crime report worksheet
```

## License

MIT
