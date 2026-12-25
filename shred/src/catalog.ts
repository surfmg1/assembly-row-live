// Every collectable in the game. Pure data: no DOM, no three.js.
import type { BoardVisual, CharacterVisual, FabricVisual, HeadVisual, Item, Look, Pattern, Rarity, StickerVisual, TrackVisual, TrailVisual } from './types';

const C: Rarity = 'common', R: Rarity = 'rare', E: Rarity = 'epic', L: Rarity = 'legendary';

// ---------------------------------------------------------------- characters
const who = (id: string, name: string, rarity: Rarity, blurb: string, v: Omit<CharacterVisual, 'kind'>): Item =>
  ({ id, slot: 'character', name, rarity, blurb, visual: { kind: 'character', ...v } });

const CHARACTERS: Item[] = [
  who('c_nia', 'Nia Baptiste', C, 'Knows every loading dock with a run-in.', { skin: '#7a4a2e', hair: '#1c1412', hairStyle: 'braids', build: 'athletic', height: 1.7, body: 'human',
    bio: 'Bike courier the other nine months. Rides Assembly like a delivery with a deadline, and has never once used the stairs.' }),
  who('c_declan', 'Declan Roarty', C, 'Fourth-generation shoveler.', { skin: '#f0c5a6', hair: '#a8481f', hairStyle: 'short', beard: true, build: 'stocky', height: 1.8, body: 'human',
    bio: 'Raised on Winter Hill. Owns three lawn chairs and will defend all of them. Lands heavy, lands everything.' }),
  who('c_marisol', 'Marisol Vega', C, 'Will explain the snow pack to you.', { skin: '#c68a5e', hair: '#2a1a14', hairStyle: 'ponytail', build: 'athletic', height: 1.66, body: 'human',
    bio: 'Civil engineer by day. Calculated the lip of every rollover on the Row, then stopped trusting the numbers and just sent it.' }),
  who('c_theo', 'Theo Lindqvist', C, 'Quiet. Very loud jacket.', { skin: '#f3d3bb', hair: '#d8b572', hairStyle: 'long', build: 'slim', height: 1.86, body: 'human',
    bio: 'Plays upright bass in a basement near Davis. Claims the downbeat is the best time to pop off a rail.' }),
  who('c_june', 'June Okafor', R, 'Retired from everything but this.', { skin: '#5b3622', hair: '#e2dfda', hairStyle: 'curly', build: 'slim', height: 1.63, body: 'human',
    bio: 'Sixty-eight. Taught physics at the high school for thirty-one years and is finally doing the lab portion.' }),
  who('c_kenji', 'Kenji Arakawa', R, 'Filmed it. Has the clip.', { skin: '#e0b08a', hair: '#15151b', hairStyle: 'bun', build: 'athletic', height: 1.75, body: 'human',
    bio: 'Runs the pipe at Draw Seven until the floodlights cut out. Has a thermos theory about everything.' }),
  who('c_priya', 'Priya Raman', R, 'Night shift, first tracks.', { skin: '#a56b45', hair: '#0f0c10', hairStyle: 'long', build: 'slim', height: 1.68, body: 'human',
    bio: 'ER nurse. Gets off at seven, on the hill at seven-twenty. Would appreciate it if you wore the helmet.' }),
  who('c_yeti', 'Winter Hill Yeti', E, 'Local since the last ice age.', { skin: '#8fb4cc', hair: '#eef4f8', hairStyle: 'long', build: 'stocky', height: 2.02, body: 'yeti',
    bio: 'Blurry in every photo. Pays rent on time. Will not discuss the summer of 1978, only the winter.' }),
  who('c_robot', 'Model 78', E, 'Built for the last blizzard.', { skin: '#b9c4c8', hair: '#e2703a', hairStyle: 'bald', build: 'stocky', height: 1.84, body: 'robot',
    bio: 'A municipal snow-clearing prototype, found in a substation behind the yard. Clears snow. Prefers riding it.' }),
  who('c_snowman', 'Frostopher', L, 'Built Tuesday. Undefeated.', { skin: '#f7fbff', hair: '#2b2320', hairStyle: 'bald', build: 'stocky', height: 1.72, body: 'snowman',
    bio: 'Some kids on Foley Street gave him a carrot, a scarf and unreasonable confidence. Do not mention March.' }),
];

// ---------------------------------------------------------------- jackets and pants
const cloth = (slot: 'jacket' | 'pants') => (id: string, name: string, rarity: Rarity, pattern: Pattern, a: string, b: string, c: string, blurb: string, x: Partial<FabricVisual> = {}): Item =>
  ({ id, slot, name, rarity, blurb, visual: { kind: 'fabric', pattern, a, b, c, ...x } });
const jk = cloth('jacket'), pt = cloth('pants');

const JACKETS: Item[] = [
  jk('j_signal', 'Signal Orange Shell', C, 'colorblock', '#f2641e', '#12616b', '#ffd9a8', 'Visible from the bridge. That is the point.'),
  jk('j_depot', 'Depot Navy', C, 'solid', '#1f3557', '#2b4a78', '#e8b04a', 'Pockets for transfers nobody accepts any more.'),
  jk('j_brickyard', 'Brickyard', C, 'brick', '#a4452f', '#d9c3ad', '#6e2a1e', 'The Row, but machine washable.'),
  jk('j_flannel', 'Triple Decker Flannel', C, 'plaid', '#b5322d', '#1d1b22', '#f0d9b5', 'One layer for each floor.'),
  jk('j_pea', 'Pea Soup Puffer', C, 'puffer', '#6f8a3a', '#4e6427', '#e4d9a0', 'Warm, green and slightly lumpy.'),
  jk('j_salt', 'Road Salt', C, 'splatter', '#5d6670', '#e9edf0', '#aab4bd', 'Will never wash out. Do not try.'),
  jk('j_harbor', 'Harbor Stripe', C, 'stripes', '#f1ead9', '#24476b', '#d8472b', 'Made for the ferry. Better on a sled.'),
  jk('j_mustard', 'Ballpark Mustard', C, 'solid', '#d99a1c', '#b87a0e', '#3a2412', 'Already stained, so you can relax.'),
  jk('j_pinkpuff', 'Bubblegum Bubble', C, 'puffer', '#ef7fa8', '#d65a88', '#fff0f5', 'Falls feel optional in here.'),
  jk('j_camo', 'Plow Pile Camo', C, 'snowcamo', '#dfe5ea', '#98a3ad', '#5b6670', 'You are a snowbank. Cars believe it.'),
  jk('j_checkout', 'Checkout Lane', C, 'checker', '#191a20', '#f1efe8', '#e23b2e', 'Twelve items or fewer.'),
  jk('j_topo', 'Seven Hills Survey', R, 'topo', '#174a4c', '#79c9b0', '#f3b457', 'Contours at one-metre intervals. All of them steep now.'),
  jk('j_sunset', 'Sunset on Foley', R, 'gradient', '#ff7a3c', '#7a2c78', '#ffd27a', 'Four-fifteen in the afternoon, in nylon.'),
  jk('j_argyle', 'Grandpa Sent It', R, 'argyle', '#2d4a3e', '#c9a227', '#efe6d2', 'Cardigan energy, waterproof seams.'),
  jk('j_yard', 'Yard Crew', R, 'colorblock', '#f4c21f', '#26282e', '#e9eef2', 'High visibility, low supervision.'),
  jk('j_paint', 'Mural Day', R, 'splatter', '#20222b', '#ff5c8a', '#3ad1c4', 'Stood too close to the wall. Worth it.'),
  jk('j_ice', 'Black Ice Puffer', R, 'puffer', '#1a2230', '#2f4d6d', '#8fd3ff', 'You will not see it until it is too late.', { metal: .35 }),
  jk('j_starry', 'Clear and Bitter Cold', R, 'stars', '#101a3c', '#dfe8ff', '#ffcf6b', 'Best stargazing is at nine below.'),
  jk('j_flame', 'Boiler Room', E, 'flames', '#1b1416', '#f2481f', '#ffc53a', 'Heat is included in the rent.', { glow: .15 }),
  jk('j_turkey', 'Tom Turkey Down', E, 'puffer', '#6b3f22', '#a8612c', '#d9a441', 'Ethically sourced from nobody. He is still out there.'),
  jk('j_lights', 'String Light Parka', E, 'stars', '#1c1510', '#ffd58a', '#ff9d3b', 'Wrapped tight, like the trees on the Row.', { glow: .7 }),
  jk('j_chrome', 'Tin Ceiling', E, 'argyle', '#aeb9c4', '#e9f1f7', '#6f7d8a', 'Pressed metal, original to the building.', { metal: .85 }),
  jk('j_aurora', 'Substation Aurora', L, 'holo', '#8ef0e0', '#c79bff', '#ff9fd0', 'It hums a little. That is normal.', { metal: .6, glow: .25 }),
  jk('j_gold', 'Gilded Snowblower', L, 'topo', '#c4922c', '#fff0b8', '#7a4d10', 'For the neighbor who does the whole block.', { metal: .9 }),
];

const PANTS: Item[] = [
  pt('p_slate', 'Slate Roof Bibs', C, 'solid', '#2c343f', '#3e4a58', '#f2641e', 'Sheds snow the way it should.'),
  pt('p_khaki', 'Work Khakis', C, 'solid', '#a58a5c', '#8a7146', '#2f2a22', 'Technically office appropriate.'),
  pt('p_dock', 'Loading Dock Stripe', C, 'stripes', '#22252c', '#f0c22b', '#f0c22b', 'Keep clear at all times.'),
  pt('p_teal', 'Tidewater', C, 'colorblock', '#14606a', '#0f3f49', '#f0a24e', 'Rated for brackish slush.'),
  pt('p_denim', 'Regrettable Denim', C, 'solid', '#3d5a82', '#2d4566', '#d9a86a', 'Cotton. In a storm. You were warned.'),
  pt('p_snow', 'Whiteout Bibs', C, 'snowcamo', '#e8edf1', '#b3bec8', '#7f8c98', 'Lost them twice while wearing them.'),
  pt('p_oxblood', 'Oxblood Bibs', C, 'solid', '#6d2229', '#531820', '#e8c9a0', 'Pairs with brick and with bruises.'),
  pt('p_plaid', 'Couch Plaid', R, 'plaid', '#7a5a34', '#2f4a3a', '#e2c48a', 'Reupholstered from the curb. Zero bugs.'),
  pt('p_topo', 'Low Tide Topo', R, 'topo', '#1f2a44', '#4f7fb0', '#d6e6f2', 'Soundings in feet, falls in yards.'),
  pt('p_camo', 'Community Garden Camo', R, 'camo', '#5b6b3c', '#2f3b24', '#a89a62', 'Blends in with kale until December.'),
  pt('p_checker', 'Diner Floor', R, 'checker', '#efe9dc', '#22252b', '#c8352b', 'Swept nightly.'),
  pt('p_puff', 'Sleeping Bag Pants', R, 'puffer', '#e0662a', '#b8481a', '#ffe0b0', 'Legs first, dignity later.'),
  pt('p_argyle', 'Argyle Street', E, 'argyle', '#4b2a5a', '#e07a9c', '#f3e3c4', 'A real street. A real choice.'),
  pt('p_flames', 'Third Rail', E, 'flames', '#17181f', '#2f7bff', '#aee4ff', 'Do not touch. Do not lick.', { glow: .3 }),
  pt('p_holo', 'Oil on Slush', E, 'holo', '#8fb7d8', '#d79be8', '#a6f0c6', 'The prettiest puddle in the lot.', { metal: .5 }),
  pt('p_constellation', 'Orion Over Draw Seven', L, 'stars', '#0b1030', '#ffffff', '#8fb8ff', 'Belt included.', { glow: .5 }),
];

// ---------------------------------------------------------------- headwear
const hw = (id: string, name: string, rarity: Rarity, shape: HeadVisual['shape'], a: string, b: string, blurb: string, pattern?: Pattern): Item =>
  ({ id, slot: 'headwear', name, rarity, blurb, visual: { kind: 'head', shape, a, b, ...(pattern ? { pattern } : {}) } });
const HEADWEAR: Item[] = [
  hw('h_teal', 'Night Shift Beanie', C, 'beanie', '#157a80', '#f2a13c', 'Pulled low since second shift.'),
  hw('h_oatmeal', 'Oatmeal Cuff', C, 'beanie', '#cdb893', '#8d7650', 'Somebody’s aunt made it. She makes them all.'),
  hw('h_pom', 'Rec League Pom', C, 'pompom', '#c4302b', '#f4efe4', 'Lost every game, won every parking lot.', 'stripes'),
  hw('h_pomgreen', 'Tree Lot Pom', C, 'pompom', '#1f6b43', '#e9d9a8', 'Smells like fir and bad knots.', 'argyle'),
  hw('h_helmet', 'Sensible Helmet', C, 'helmet', '#e9edf0', '#f2641e', 'Priya thanks you.'),
  hw('h_cap', 'Yard Cap', C, 'cap', '#26303f', '#e8b04a', 'Bill bent just enough.'),
  hw('h_hood', 'Storm Hood', C, 'hood', '#3a4350', '#f2641e', 'One drawstring is longer. It always is.'),
  hw('h_brick', 'Hard Hat, Soft Landing', R, 'helmet', '#e8b61e', '#2a2c31', 'Forty years at the assembly plant, now here.'),
  hw('h_bucket', 'Slush Bucket', R, 'bucket', '#3a5f8a', '#dfe9f2', 'Holds about a pint of meltwater.', 'camo'),
  hw('h_corduroy', 'Groomer Bucket', R, 'bucket', '#a5653a', '#e6c79a', 'Corduroy above, corduroy below.', 'stripes'),
  hw('h_checkcap', 'Slice Shop Cap', R, 'cap', '#efe9dc', '#c8352b', 'Two slices and a tonic, please.', 'checker'),
  hw('h_starhelm', 'Night Sky Helmet', R, 'helmet', '#141d42', '#ffcf6b', 'Hits different after dark.', 'stars'),
  hw('h_antlers', 'Mall Reindeer', E, 'antlers', '#7a4c2c', '#d23b30', 'Seasonal position. Extended by popular demand.'),
  hw('h_hoodfire', 'Boiler Hood', E, 'hood', '#1b1416', '#f2481f', 'Vents steam on cold mornings.', 'flames'),
  hw('h_lobster', 'Market Price', E, 'lobster', '#d5321f', '#ff7a4a', 'Claws are load bearing. Bib not included.'),
  hw('h_crown', 'King of Winter Hill', L, 'crown', '#f0b92e', '#c23a5e', 'Heavy is the head that sends the roof gap.'),
];

// ---------------------------------------------------------------- goggles
const gg = (id: string, name: string, rarity: Rarity, lens: string, lens2: string, frame: string, blurb: string): Item =>
  ({ id, slot: 'goggles', name, rarity, blurb, visual: { kind: 'goggles', lens, lens2, frame } });
const GOGGLES: Item[] = [
  gg('g_amber', 'Sodium Lamp Amber', C, '#ff9a2e', '#ffd57a', '#1d2026', 'Tuned to the exact color of a parking lot at night.'),
  gg('g_smoke', 'Tinted Window', C, '#2a2f38', '#5a6472', '#101216', 'Nobody knows where you are looking.'),
  gg('g_blue', 'River Glass', C, '#2f86d6', '#8fd8ff', '#f0f2f4', 'Polished by the tide, more or less.'),
  gg('g_rose', 'Rosé Colored', C, '#e8628c', '#ffb59e', '#f5ece4', 'The snow report is always good.'),
  gg('g_yellow', 'Yellow Light', C, '#f4d021', '#fff3a0', '#24262b', 'In this town it means speed up.'),
  gg('g_mint', 'Copper Roof', R, '#2fb59a', '#d08a4c', '#7a4a2c', 'Patina takes a century or one season.'),
  gg('g_violet', 'Closing Time', R, '#7b3fd0', '#ff7ab8', '#17131f', 'The neon went home with you.'),
  gg('g_crimson', 'Brake Lights', R, '#d42a2a', '#ff9a5a', '#1c1416', 'Everything ahead of you, always.'),
  gg('g_ember', 'Pizza Oven', R, '#f0501e', '#ffd34a', '#3b1d12', 'Wood fired. Do not open face first.'),
  gg('g_oil', 'Slick Rainbow', E, '#35c4c8', '#d85ad8', '#23262e', 'Every puddle on Middlesex Avenue in one lens.'),
  gg('g_aurora', 'Green Flash', E, '#3bf0a0', '#4a7bff', '#eaf4f2', 'Seen once a winter over the Mystic.'),
  gg('g_gold', 'State House Dome', L, '#ffc43a', '#fff4c2', '#8a5a10', 'Real gold leaf. Painted gray during emergencies.'),
];

// ---------------------------------------------------------------- boards
const bd = (id: string, name: string, rarity: Rarity, art: string, base: string, blurb: string): Item =>
  ({ id, slot: 'board', name, rarity, blurb, visual: { kind: 'board', art, base } as BoardVisual });
const BOARDS: Item[] = [
  bd('b_line', 'End of the Line', C, 'line', '#f2701d', 'Runs every six minutes, or whenever you do.'),
  bd('b_retro', 'Seventy-Eight', C, 'retro', '#7a2c1c', 'Stripes from a very good year for snow.'),
  bd('b_brick', 'Brick to Flake', C, 'brick', '#a4452f', 'Starts as masonry, ends as weather.'),
  bd('b_topo', 'Steep Contours', C, 'topo', '#174a4c', 'The closer the lines, the better the day.'),
  bd('b_chair', 'Space Saver', C, 'chair', '#1e7f86', 'I dug it. I sit in it. I ride it.'),
  bd('b_plow', 'Plow Season', C, 'plow', '#f0b41c', 'Yields to nobody, turns on everybody.'),
  bd('b_checker', 'Checker Melt', C, 'checker', '#17181d', 'Left it on the radiator. Improved.'),
  bd('b_geese', 'Goose Problem', C, 'geese', '#e2553d', 'Two-color print, infinite attitude.'),
  bd('b_owl', 'Night Owl', C, 'owl', '#2a2146', 'Last chair is a state of mind.'),
  bd('b_triple', 'Triple Decker', C, 'decker', '#c9553a', 'Three floors, one bathroom, great pop.'),
  bd('b_skyline', 'Skyline, Screen Printed', R, 'skyline', '#1c2a52', 'Four inks, two towers, one very late night.'),
  bd('b_wave', 'Mystic Wave', R, 'wave', '#1d4468', 'Carved, inked and pressed. Mind the ice.'),
  bd('b_lobster', 'Hard Shell', R, 'lobster', '#c8321f', 'Boiling point: roughly forty miles an hour.'),
  bd('b_flash', 'Flash Sheet', R, 'flash', '#efe3c8', 'Walk-ins welcome. No refunds on ankles.'),
  bd('b_pixel', 'Pixel Storm', R, 'pixel', '#2a1c5a', 'Eight bits per flake.'),
  bd('b_constellation', 'Winter Sky Chart', R, 'constellation', '#0d1738', 'Includes the Lesser Traffic Cone.'),
  bd('b_turkey', 'Big Tom', R, 'turkey', '#8a2f1a', 'He was here first. He will be here after.'),
  bd('b_glitch', 'Signal Problem', E, 'glitch', '#10121a', 'Expect delays of up to one ollie.'),
  bd('b_glass', 'Rose Window', E, 'glass', '#20243a', 'Leaded by hand. Please land softly.'),
  bd('b_koi', 'Under the Ice', E, 'koi', '#0f4a58', 'Something old and orange lives down there.'),
  bd('b_holo', 'Black Ice Hologram', L, 'holo', '#11131c', 'Nobody has photographed it the same way twice.'),
  bd('b_dragon', 'Nor’easter Dragon', L, 'dragon', '#0b1f3a', 'Formed off the Cape. Came ashore angry.'),
];

// ---------------------------------------------------------------- stickers
const st = (id: string, name: string, rarity: Rarity, art: string, blurb: string): Item =>
  ({ id, slot: 'sticker', name, rarity, blurb, visual: { kind: 'sticker', art } as StickerVisual });
const STICKERS: Item[] = [
  st('s_flake', 'Unique Like the Rest', C, 'flake', 'No two alike. We printed ten thousand.'),
  st('s_cone', 'Emotional Support Cone', C, 'cone', 'Holding a spot for you.'),
  st('s_coffee', 'Iced, Obviously', C, 'coffee', 'It is six degrees out. Extra ice.'),
  st('s_pigeon', 'Platform Pigeon', C, 'pigeon', 'Has a better commute than you.'),
  st('s_shovel', 'Shovel Club', C, 'shovel', 'Dues payable in back pain.'),
  st('s_slice', 'Late Slice', C, 'slice', 'Folded, as intended.'),
  st('s_boot', 'One Wet Sock', C, 'boot', 'You know which puddle.'),
  st('s_pine', 'Lot Tree', C, 'pine', 'Tied to the roof with optimism.'),
  st('s_mitten', 'Lost Mitten', C, 'mitten', 'Left hand. Fence post. Still waiting.'),
  st('s_chair', 'Dibs', C, 'chair', 'The oldest law in the city.'),
  st('s_rat', 'Alley Regular', C, 'rat', 'Tips well.'),
  st('s_triple', 'Rent Is Due', R, 'decker', 'Porch on every floor, heat on some.'),
  st('s_goose', 'Goose, Unbothered', R, 'goose', 'That is his river.'),
  st('s_turkey', 'Turkey Crossing', R, 'turkey', 'He will not be hurried.'),
  st('s_train', 'Six Car Train', R, 'train', 'Next one is also yours.'),
  st('s_plow', 'Sully’s Plow', R, 'plow', 'Blade down, radio up.'),
  st('s_bridge', 'Cable Stay', R, 'bridge', 'Strung like a harp, lit like a dare.'),
  st('s_lobster', 'Clawed', R, 'lobster', 'Holds on through anything.'),
  st('s_bolt', 'Third Rail Bolt', R, 'bolt', 'Six hundred volts of personality.'),
  st('s_skull', 'Frostbite', E, 'skull', 'Should have worn the balaclava.'),
  st('s_yeti', 'Yeti Sighting', E, 'yeti', 'Finally, one in focus.'),
  st('s_eye', 'Eye of the Storm', E, 'eye', 'Calm in here. Awful out there.'),
  st('s_token', 'Gold Token', L, 'token', 'Good for one ride, forever.'),
  st('s_heart', 'Stained Heart', L, 'heart', 'Broken in nine places. Leaded back together.'),
];

// ---------------------------------------------------------------- tracks
const tk = (id: string, name: string, rarity: Rarity, artist: string, genre: string, bpm: number, cover: [string, string, string], blurb: string): Item =>
  ({ id, slot: 'track', name, rarity, blurb, visual: { kind: 'track', trackId: id, artist, bpm, genre, cover } as TrackVisual });
const TRACKS: Item[] = [
  tk('t_drift', 'Orange Line Drift', C, 'Low Platform', 'lo-fi hip hop', 84, ['#f2701d', '#23201f', '#ffe2b8'], 'Recorded on a phone between two stops.'),
  tk('t_vert', 'Vert on Draw Seven', C, 'Deck Theory', 'boom bap', 92, ['#2f5d50', '#e8d9a8', '#d8472b'], 'Drums straight off the coping.'),
  tk('t_floors', 'Sully Floors It', C, 'The Tow Ropes', 'pop punk', 174, ['#f4d021', '#1b1b22', '#e23b5e'], 'Three chords, one snowmobile.'),
  tk('t_plow', 'Slow Plow', C, 'Salt and Sand', 'dub', 76, ['#e0a51c', '#274a34', '#b5322d'], 'Bass you can feel through the blade.'),
  tk('t_chair', 'First Chair', C, 'Upper Deck', 'house', 124, ['#37a3c8', '#ffd9a0', '#1b3558'], 'Doors at dawn.'),
  tk('t_turkey', 'Turkey Trot', R, 'Medford Wildlife', 'funk', 112, ['#8a3b1c', '#f0b03a', '#2c6e63'], 'He struts. You strut.'),
  tk('t_lights', 'Row Lights', R, 'Neon Garland', 'synthwave', 104, ['#2a1250', '#ff4f9a', '#ffc46b'], 'Every tree on the street, in C minor.'),
  tk('t_ban', 'Parking Ban', R, 'SPACE SAVER', 'trap', 142, ['#c8322b', '#f4f1ea', '#17181d'], 'Even side only. Hi-hats on both.'),
  tk('t_zakim', 'Zakim at 2 A.M.', R, 'Blue Cable Trio', 'jazz hop', 88, ['#16264f', '#6fa8ff', '#f0e2c0'], 'Brushes, bass, no traffic.'),
  tk('t_ice', 'Mystic Ice', E, 'Harbor Seals', 'liquid drum and bass', 172, ['#0f3f58', '#9fe6f0', '#f3f9fb'], 'Fast underneath, still on top.'),
  tk('t_bells', 'Bells on the Hill', E, 'Traditional, after Leontovych (1916, public domain melody)', 'orchestral trap', 150, ['#7a1524', '#f2cf73', '#103a2c'], 'Four notes. The whole hill knows them.'),
  tk('t_noreaster', 'Nor’easter', L, 'Whiteout Unit', 'neurofunk', 174, ['#0d1018', '#8fb8d8', '#ff5a2a'], 'Pressure dropping. Travel not advised.'),
];

// ---------------------------------------------------------------- trails
const tr = (id: string, name: string, rarity: Rarity, style: TrailVisual['style'], colors: string[], blurb: string): Item =>
  ({ id, slot: 'trail', name, rarity, blurb, visual: { kind: 'trail', style, colors } });
const TRAILS: Item[] = [
  tr('r_powder', 'Fresh Powder', C, 'powder', ['#ffffff', '#cfe4f5', '#9fc4e2'], 'The original. Still free.'),
  tr('r_slush', 'Blue Slush', C, 'powder', ['#7fd0ff', '#3f8fe0', '#e6f6ff'], 'Tongue may stain.'),
  tr('r_salt', 'Salt Truck', C, 'sparks', ['#f5f7fa', '#f2b45a', '#9aa7b3'], 'Pre-treating as you go.'),
  tr('r_bubbles', 'Seltzer', C, 'bubbles', ['#bff3ee', '#ffd0e0', '#ffffff'], 'Raspberry lime, no contest.'),
  tr('r_sparks', 'Overhead Wire', R, 'sparks', ['#aee4ff', '#ffffff', '#4a8dff'], 'Smells faintly of trolley.'),
  tr('r_confetti', 'Parade Route', R, 'confetti', ['#f2641e', '#1e9aa0', '#ffd34a', '#e8517a', '#ffffff'], 'We have had a lot of these. Keep it handy.'),
  tr('r_hearts', 'Be My Sidewalk', R, 'hearts', ['#ff5a7e', '#ffb3c4', '#ffffff'], 'Shoveled just for you.'),
  tr('r_embers', 'Chimney Fire', E, 'embers', ['#ff4a1a', '#ffb02e', '#5a1a10'], 'Call somebody. Later.'),
  tr('r_gold', 'Fare Evasion', E, 'confetti', ['#ffd24a', '#fff2b8', '#c98a1c'], 'Tokens everywhere. Officer, I can explain.'),
  tr('r_aurora', 'Mystic Aurora', L, 'aurora', ['#3bf0a0', '#4ac6ff', '#b06bff'], 'Do not tell the astronomers.'),
];

export const CATALOG: Item[] = [...CHARACTERS, ...JACKETS, ...PANTS, ...HEADWEAR, ...GOGGLES, ...BOARDS, ...STICKERS, ...TRACKS, ...TRAILS];

const BY_ID = new Map(CATALOG.map(i => [i.id, i]));
export function getItem(id: string): Item | undefined { return BY_ID.get(id); }

export const DEFAULT_LOOK: Look = {
  character: 'c_nia', jacket: 'j_signal', pants: 'p_slate', headwear: 'h_teal', goggles: 'g_amber', board: 'b_line',
  stickers: ['s_flake', null, null, null], trail: 'r_powder',
};

/** Owned from the first launch: two choices in the slots people try first, at least one everywhere. */
export const STARTERS: string[] = ['c_nia', 'c_declan', 'j_signal', 'j_depot', 'p_slate', 'p_khaki', 'h_teal', 'h_helmet', 'g_amber', 'b_line', 'b_retro', 's_flake', 's_cone',
  't_drift', 't_vert', 't_floors', 'r_powder'];
