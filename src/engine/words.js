const split = (s) => s.trim().split(/\s+/);

// Everyday words of mixed length for the word games.
export const WORDS = [...new Set(split(`
  apple river mountain garden window pencil bridge forest planet rocket silver orange purple yellow
  winter summer spring autumn flower butterfly elephant giraffe monkey rabbit turtle dolphin penguin
  falcon tiger zebra camel horse sheep market school library teacher student doctor farmer painter
  island desert valley ocean harbor anchor compass journey voyage camera guitar violin piano drum
  candle lantern mirror basket blanket pillow kettle bottle button ladder hammer wallet jacket
  sweater helmet castle palace tower village city country meadow stream waterfall thunder lightning
  rainbow cloud breeze shadow sunlight moonlight starlight comet galaxy crystal marble copper iron
  honey butter cheese bread banana lemon mango grape melon cherry peach carrot potato tomato onion
  pepper ginger garlic almond walnut date olive fig coffee cocoa sugar salt water juice
  friend family mother father sister brother cousin uncle aunt child people neighbor guest
  answer question lesson story letter number color circle square triangle pattern puzzle riddle
  kindness courage honesty patience wisdom peace hope trust respect mercy charity gratitude
`))];

// Five-letter answers for Word Guess.
export const FIVE = split(`
  apple river beach bread chair cloud dream earth field flame frost fruit glass grape green heart
  honey horse house juice lemon light magic mango melon money month music night ocean olive onion
  paint paper peace pearl piano plant queen quiet radio rainy robot round sheep shirt shore skate
  smile snake sound south space spoon sport stair stone storm sugar sunny sweet table thumb tiger
  toast tower track trail train treat truck trust truth uncle water wheat wheel white whole world
  write young zebra brave candy charm clean climb clock coast coral crane crown dance delta eagle
  feast fence fiery flour forge fresh giant globe grace grain grass guard guide happy hatch hedge
  ivory jelly jolly kneel knife laugh learn lodge lucky lunar march medal mercy metal model mount
  noble north novel nurse orbit otter panda patch peach petal pilot pitch plain plate pouch pride
  prize proud quest quick raven reach ridge rival roast rocky royal ruler salad scale scarf scene
  scout shade shape shark sharp shelf shell shine slate sleep slope small smart solar solid spark
  spice spine spray squad stack stamp stand start steam steel steep stick still stool story stove
  strap straw study style swift swing sword syrup taste teach theme thick thing think thorn three
`).filter((w) => w.length === 5);

export const CAPITALS = [
  ['Lebanon', 'Beirut'], ['Egypt', 'Cairo'], ['Jordan', 'Amman'], ['Iraq', 'Baghdad'],
  ['Saudi Arabia', 'Riyadh'], ['Qatar', 'Doha'], ['Oman', 'Muscat'], ['Kuwait', 'Kuwait City'],
  ['Morocco', 'Rabat'], ['Algeria', 'Algiers'], ['Tunisia', 'Tunis'], ['Libya', 'Tripoli'],
  ['Sudan', 'Khartoum'], ['Yemen', 'Sanaa'], ['Syria', 'Damascus'], ['Turkey', 'Ankara'],
  ['Iran', 'Tehran'], ['Pakistan', 'Islamabad'], ['Indonesia', 'Jakarta'], ['Malaysia', 'Kuala Lumpur'],
  ['Japan', 'Tokyo'], ['China', 'Beijing'], ['India', 'New Delhi'], ['Thailand', 'Bangkok'],
  ['France', 'Paris'], ['Germany', 'Berlin'], ['Italy', 'Rome'], ['Spain', 'Madrid'],
  ['Portugal', 'Lisbon'], ['Greece', 'Athens'], ['Norway', 'Oslo'], ['Sweden', 'Stockholm'],
  ['Poland', 'Warsaw'], ['Austria', 'Vienna'], ['Canada', 'Ottawa'], ['Brazil', 'Brasília'],
  ['Argentina', 'Buenos Aires'], ['Peru', 'Lima'], ['Chile', 'Santiago'], ['Kenya', 'Nairobi'],
  ['Nigeria', 'Abuja'], ['Ghana', 'Accra'], ['Ethiopia', 'Addis Ababa'], ['Australia', 'Canberra'],
];
