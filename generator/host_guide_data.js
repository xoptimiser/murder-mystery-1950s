// Host guide character card data - editorial content for game_breakdown.html
// Each entry contains summarized backstory, alibi, tagged clues, and tagged secret
// for the host's reference view. This is distinct from the full character file content.

const CHAR_CARDS = {
  'Marco "The Hammer" Martello': {
    backstory: "The Boss's underboss for 20 years. Built the Martello District (Flatbush to Bay Ridge) into the family's most profitable territory. Two weeks ago, discovered the Boss was naming Carlo Caruso as successor and skimming from his territories. Has been meeting with allied families about \"new leadership.\"",
    alibi: '"At Sal\'s barbershop all evening playing cards with some of the boys. Played until midnight."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Financial ledger shows Boss was skimming from Martello District territories' },
      { tag: 'real', label: 'Key Clue', text: 'Donna Maria told him to "handle the situation" with her brother' },
    ],
    secret: { tag: null, label: 'Cover Secret', text: 'Three days before the murder, met with Dominic DiMaggio at The Black Rose to discuss "change in leadership." Also placed a bet through Maxie on "a change in family management." Shows premeditation and ambition.' },
    conspirator: 'murderer',
  },

  'Nina Rossetti': {
    backstory: "The Boss's personal secretary and bookkeeper for 8 years. Manages his schedule, finances, and secrets. The Boss has been threatening her family (mother and sister) for years to keep her quiet about financial irregularities. Last visit to the office: 5:45 PM on the murder night.",
    alibi: '"Left the office at my usual time, around 6 PM. Went straight home to check on my mother."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Had access to the office and knowledge of the Boss\'s evening Amaretto routine' },
      { tag: 'real', label: 'Key Clue', text: 'Appointment book shows her 5:45 PM visit - the last person scheduled' },
    ],
    secret: { tag: null, label: 'Cover Secret', text: 'Actually left at 5:45 PM, not "around 6." The Boss has been threatening her family for years. Places her at the scene with motive, but isn\'t a confession.' },
    conspirator: 'accomplice',
  },

  'Tommy "Two-Tone" Torino': {
    backstory: "The Boss's personal driver for 12 years. Invisible man who hears everything from the front seat. His brother Paulie was killed by the Boss 11 years ago. Has been waiting for revenge ever since.",
    alibi: '"My car broke down on Atlantic Avenue around 5:30. I called the Boss to let him know, then spent the evening trying to get a tow. Got home around 10."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'The Boss killed his brother Paulie 11 years ago, and his real motive is revenge' },
      { tag: 'context', label: 'Context', text: 'As the Boss\'s driver, overheard conversations for 12 years' },
    ],
    secret: { tag: null, label: 'Cover Secret', text: 'Car was actually repaired by 4 PM, but told the Boss it broke down at 5:30 to avoid him. Owed Maxie $5,000 in gambling debts. Has since paid Maxie off.' },
    conspirator: 'accomplice',
  },

  'Carmela Mangano': {
    backstory: "Married to the Boss for 25 years. Marriage has been cold. She discovered his affair with Sofia and hired a divorce lawyer in Manhattan.",
    alibi: '"At St. Anthony\'s Church for evening Mass. Father Giuseppe can confirm. Walked home around 9 PM."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Saw Nina leaving the office at ~5:50 PM looking rattled' },
      { tag: 'herring', label: 'Red Herring', text: 'Knew about the affair with Sofia and has proof (bracelet receipt, phone calls)' },
    ],
    secret: { tag: 'herring', text: 'Was meeting a divorce lawyer, planning to leave. But lawyer told her she\'d inherit everything if Vincent died while still married - only a fraction if divorced first. Three days before the murder, she considered calling off the divorce.' },
  },

  'Sofia "The Siren" Santini': {
    backstory: "Star singer at The Velvet Curtain nightclub. Having an affair with the Boss. Argued with him at 4 PM about ending the affair. He didn't take it well.",
    alibi: '"Performing at The Velvet Curtain all evening. On stage from 7 PM. Hundreds of people saw me."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Saw Tommy\'s car parked on the street at 7 PM from her dressing room window' },
      { tag: 'herring', label: 'Red Herring', text: 'Argued with the Boss at 4 PM about ending the affair - raised voices, slammed door' },
      { tag: 'context', label: 'Context', text: 'Heard a glass break upstairs during a break between sets (~7:30 PM)' },
    ],
    secret: { tag: 'herring', text: 'Was ending the affair and had been stealing small amounts from the club\'s till for months as her "exit fund." The Boss didn\'t know.' },
  },

  'Stella "Lucky" Napoli': {
    backstory: "Runs the Lucky Seven gambling parlor. The Boss raised her percentage to 40%, strangling her operation. She owes $50,000 in back dues that disappear with his death.",
    alibi: '"At the Lucky Seven running the tables all night. Big crowd for a Thursday. Dealt poker until 2 AM."',
    clues: [
      { tag: 'herring', label: 'Red Herring', text: 'Carmela asked her whether gambling debts die with the debtor - mapping the Boss\'s financial arrangements' },
      { tag: 'context', label: 'Context', text: 'Knows Maxie keeps a ledger of everyone\'s debts and can point investigators there' },
    ],
    secret: { tag: 'herring', text: 'Owes Boss $50K - a debt that dies with him. Handshake deal, no paper trail. His death wipes the slate clean.' },
  },

  'Enzo "The Eye" Esposito': {
    backstory: "The family's consigliere and legal advisor. Drafted the succession paperwork naming Carlo as the Boss's heir. Has been building political connections with allied families.",
    alibi: '"Working late at my office on Atlantic Avenue, reviewing contracts. Left around 11 PM."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Drafted succession paperwork naming Carlo as heir - confirms Marco was being passed over (motive)' },
      { tag: 'real', label: 'Key Clue', text: 'Knows the Boss was planning to announce the succession within weeks' },
    ],
    secret: { tag: 'herring', text: 'Has been secretly building relationships with allied family lawyers - positioning himself to remain consigliere regardless of who takes over. Looks like hedging or betrayal.' },
  },

  'Carlo "The Cat" Caruso': {
    backstory: "Rose fast through the ranks in 5 years. The Boss told him two weeks ago he'd be named successor. That makes him look like the least likely suspect - but it gives someone else a powerful motive.",
    alibi: '"Overseeing a shipment at Pier 12. The Nordic Star out of Hamburg. At the docks from 6 PM until past midnight."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Boss told him he\'d be successor, which establishes Marco\'s motive' },
      { tag: 'herring', label: 'Red Herring', text: 'Enzo has been unusually political - private meetings with capos from allied families, building coalitions' },
      { tag: 'herring', label: 'Red Herring', text: 'Carmela asked him about inheritance a few days before the Boss died' },
      { tag: 'context', label: 'Context', text: 'The crumpled note "I know what you did at the docks" is about a resolved dispute; Carlo can explain it' },
    ],
    secret: { text: 'The succession makes him a target. If the killer acted to stop the succession, he might be next.' },
  },

  'Elena "The Duchess" De Luca': {
    backstory: "Wife of a rival family's capo. Has connections across multiple families. Was near The Velvet Curtain around 5:45 PM.",
    alibi: '"Shopping on Fifth Avenue, then dinner at Patsy\'s. Got home around 9."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Saw someone matching Nina\'s description leaving in a hurry at ~5:45 PM' },
      { tag: 'herring', label: 'Red Herring', text: 'Has been seen meeting men from the DiMaggio family at uptown restaurants' },
    ],
    secret: { tag: 'herring', text: 'Has been feeding information about the Mangano family to her husband\'s people. Not related to the murder, but damaging if exposed.' },
  },

  'Kenny "The Fixer" Falcone': {
    backstory: "The family's problem solver. When something goes really wrong, he's the call they make. Was called to the Boss's office at 8 PM by an unknown voice.",
    alibi: '"Home with my wife until 8 PM. Then I got a phone call. I went where I was told to go."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Was called at 8 PM, knows crime scene details he shouldn\'t - body position, what was on the desk' },
      { tag: 'real', label: 'Key Clue', text: 'The call came from a muffled voice he didn\'t recognize. Someone used him to clean the scene without his knowledge.' },
    ],
    secret: { text: 'He cleaned the scene. Made it look natural. Standard procedure, no questions asked. He didn\'t know it was murder until later, and now he\'s in too deep to talk.' },
  },

  'Nadia "The Needle" Greco': {
    backstory: "The family's personal physician. Has treated every member of the family for years. Examined the Boss's body and determined the real cause of death.",
    alibi: '"Making house calls all evening. Mrs. Pellegrino on 3rd Street, Mr. Antonelli on 5th. I was busy until midnight."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Cause of death was arsenic poisoning, not heart attack. The arsenic was in the Amaretto.' },
      { tag: 'real', label: 'Key Clue', text: 'Knew the Boss\'s heart condition - someone counting on a "natural" death would need this medical knowledge' },
      { tag: 'real', label: 'Key Clue', text: 'Bruno\'s Hardware on 3rd Ave is the only local source for arsenic compound' },
      { tag: 'real', label: 'Key Clue', text: 'Nina knew about the Boss\'s heart condition from managing his medical appointments' },
    ],
    secret: { text: 'Has been prescribing medication to the Boss that worsened his heart condition - not intentionally lethal, but not exactly helping either. She wanted him weakened, not dead. Her own quiet rebellion.' },
  },

  'Sylvana "The Scorpion" Moretti': {
    backstory: "Owner of The Black Rose, a rival nightclub. Has spent years trying to carve territory from the Manganos. Marco visited her weeks before the murder.",
    alibi: '"At The Black Rose all evening. Opening night of our new jazz act. Full house."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Marco came to her club weeks before to discuss "the future" and territory arrangements' },
      { tag: 'herring', label: 'Red Herring', text: 'Benefits from Mangano chaos - a power vacuum helps her business' },
    ],
    secret: { text: 'Made a deal with Marco for expanded territory after the "transition." She didn\'t know about the murder specifically, but she knew something was coming and positioned herself to profit.' },
  },

  'Father Giuseppe Palazzo': {
    backstory: "Parish priest at St. Anthony's for 22 years. Has heard confessions from every family in the room. Bound by sacred vows of confidentiality.",
    alibi: '"At St. Anthony\'s all evening. Evening Mass at 6 PM, then in the rectory. Carmela Mangano attended Mass."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Someone confessed a plan involving others 3 days before, calling it "a shared burden." Can\'t name who.' },
      { tag: 'context', label: 'Context', text: 'Can confirm Carmela was at church (supports her alibi)' },
    ],
    secret: { text: 'Heard a confession 3 days before the murder. Someone spoke of a plan "involving others" and called it "a shared burden." Bound by the seal of confession, he cannot reveal the name.' },
  },

  'Vincenzo "Vinnie Jr." Mangano': {
    backstory: "The Boss's nephew. Convinced he should be the heir. Has been trying to prove himself worthy by digging into the family's finances.",
    alibi: '"At The Velvet Curtain bar all evening. Drinking. Arguing with the bartender about the tab."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Found irregularities in Nina\'s records - she was terrified when confronted' },
      { tag: 'herring', label: 'Red Herring', text: 'Publicly argued with the Boss about his role in the family two days before' },
    ],
    secret: { tag: 'herring', text: 'Was embezzling small amounts from the family business, hoping to build a secret fund. Nina caught him, and he caught her altering records in return. Mutual blackmail.' },
  },

  'Rosalia "Rosie" Romano': {
    backstory: "Cocktail waitress at The Velvet Curtain. Sees everything from behind the bar. Noticed the Amaretto bottle looked different.",
    alibi: '"Working the bar at The Velvet Curtain from 5 PM until close. Busy night."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Noticed the Amaretto label was crooked - bottle was swapped' },
      { tag: 'real', label: 'Key Clue', text: 'Saw Nina coming down the stairs at ~5:50 PM, rushing' },
      { tag: 'real', label: 'Key Clue', text: 'Saw Marco and Nina in intense private conversation at a back booth 2 weeks before' },
    ],
    secret: { text: 'Has been stealing tips from the other waitresses. Small-time, but she\'d be fired if caught. She\'s also been feeding gossip to Maxie for extra cash.' },
  },

  'Frankie "The Fish" Ferraro': {
    backstory: "President of the Waterfront Workers' Union. Controls the docks. The Boss was threatening to replace him.",
    alibi: '"At a union meeting at the dockside hall. Went late, didn\'t leave until almost midnight."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'FBI intercepted call about "leadership change" two weeks before' },
      { tag: 'context', label: 'Context', text: 'Can corroborate Carlo\'s alibi at the docks' },
    ],
    secret: { tag: 'herring', text: 'Has been talking to the FBI. Not informing exactly, but "having conversations." The Boss found out and threatened to replace him. The Boss\'s death solves that problem.' },
  },

  'Donna Maria Calabrese': {
    backstory: "The Boss's older sister and family matriarch. Her word carries weight. Told Marco to \"handle the situation\" with her brother - meaning talk to him, calm him down.",
    alibi: '"At home preparing Sunday dinner. My nephew Vinnie called around 7. I went to bed early."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Told Marco to "handle the situation" with her brother' },
      { tag: 'context', label: 'Context', text: 'As the Boss\'s sister, she knew about family tensions and Marco\'s frustration' },
    ],
    secret: { text: 'She knew her brother was a bad man. She told Marco to "handle it" meaning to talk sense into him. But a part of her wonders: did she give Marco permission, even unconsciously?' },
  },

  'Giorgio "The Ghost" Gambini': {
    backstory: "Former soldier who went legit 5 years ago. Runs \"Gambini's\" restaurant. Went to The Velvet Curtain around 8:30 PM to pick up wine.",
    alibi: '"At my restaurant all evening. Closed at 10, prepped for next day, went home around 11." (Omits the wine detour.)',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Saw Tommy\'s car (distinctive dented fender) in the alley behind The Velvet Curtain at 8:30 PM, which contradicts Tommy\'s alibi' },
    ],
    secret: { text: 'Was at The Velvet Curtain that night picking up wine, but his alibi omits this. Just wants to stay out of it.' },
  },

  'Maxie "The Mouth" Montagna': {
    backstory: "The family's bookie and numbers runner. Keeps a meticulous ledger of every bet and debt. Currently missing - last seen the night of the murder.",
    alibi: '"At Belmont Park for the evening races. Then Sal\'s diner for a late supper and ran numbers until midnight."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Ledger shows Tommy paid off $5K debt suddenly in a lump sum' },
      { tag: 'real', label: 'Key Clue', text: 'Marco placed a bet on "a change in family management" two weeks before the murder' },
      { tag: 'herring', label: 'Red Herring', text: 'Stella owes Boss $50K. Frankie has been losing heavily at cards.' },
    ],
    secret: { text: 'Has a habit of embellishing - adding color to stories, exaggerating details. Most of what he says is true, but not all of it.' },
    npc: true,
  },

  'Contessa Valentina Visconti': {
    backstory: "Posing as Italian royalty for 3 months. Actually Valerie Vinciguerra, journalist for the NY Herald Tribune, infiltrating the family for an expose.",
    alibi: '"At the opera, darling. Verdi\'s La Traviata at the Metropolitan."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Saw Marco meeting Dominic at The Black Rose 3 days before the murder' },
      { tag: 'herring', label: 'Red Herring', text: 'Spotted Enzo dining with unknown well-dressed men outside the neighborhood twice - Midtown and near the Waldorf' },
    ],
    secret: { text: 'Actually a journalist (Valerie Vinciguerra, NY Herald Tribune). If cover is blown, it\'s scandalous and dangerous - but her notes are thorough.' },
  },

  'Nico "The Count" Castellano': {
    backstory: "Art dealer with flexible morals. Moves money as easily as paintings. Tracks financial irregularities across family territories.",
    alibi: '"At a private gallery showing on the Upper East Side. Champagne, collectors, the usual."',
    clues: [
      { tag: 'herring', label: 'Red Herring', text: 'Stella\'s $50K debt to Boss - evaporates with his death' },
      { tag: 'herring', label: 'Red Herring', text: 'Spotted Enzo dining with unknown outsiders twice - secretive' },
      { tag: 'herring', label: 'Red Herring', text: 'Carlo argued with Boss about unauthorized shipments' },
      { tag: 'context', label: 'Context', text: 'Financial irregularities across several territories + $50K rush laundering job' },
    ],
    secret: { text: 'Processed a suspicious $50K rush laundering job shortly before the murder. Doesn\'t know the source, but the timing is damning. Also noticed financial irregularities that suggest someone was moving money in preparation for something big.' },
  },

  'Dominic "The Don" DiMaggio': {
    backstory: "Runs the DiMaggio family (Queens/Long Island). The most diplomatic boss. Three days before the murder, Marco met him at The Black Rose to ask about support for \"new leadership.\"",
    alibi: '"At home with family for our Thursday dinner."',
    clues: [
      { tag: 'real', label: 'Key Clue', text: 'Marco asked him 3 days before: "If the family needed new leadership, would the DiMaggio family support a transition?" This proves premeditation.' },
      { tag: 'context', label: 'Context', text: 'Boss called him at 3 PM the day of the murder (normal business, but phone log makes it look significant)' },
    ],
    secret: { text: 'His family benefits from Mangano chaos. Quietly mapping out which Mangano territories border DiMaggio family interests.' },
  },

  'Serafina DiMaggio': {
    backstory: "Married to Dominic for 28 years. Carmela's closest friend. They share everything over Thursday lunches at Rao's.",
    alibi: '"At home with Dominic and family for Thursday dinner."',
    clues: [
      { tag: 'context', label: 'Context', text: 'Carmela confided about the affair and the divorce lawyer' },
      { tag: 'real', label: 'Key Clue', text: 'Saw Nina looking nervous the day before the murder' },
      { tag: 'context', label: 'Context', text: 'Can confirm the Boss called Dominic that afternoon' },
      { tag: 'context', label: 'Context', text: 'Called the Mangano house at 9 PM to check on Carmela, but no one answered. Carmela says she was home by then.' },
    ],
    secret: { text: 'Knows her best friend Carmela\'s private plans (the divorce). Sharing this publicly would embarrass Carmela deeply.' },
  },
};

export default CHAR_CARDS;
