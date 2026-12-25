// The menu's view of every place and run. Level code lives in src/levels/<id>.ts; ids match.
import type { Grade, LevelId } from './level-types';
export type RunId = string;
export interface RunInfo { id: RunId; level: LevelId; name: string; blurb: string; goal: string; medals: [number, number, number] }
export interface LevelInfo { id: LevelId; name: string; place: string; grade: Grade; blurb: string; danger: string /* what ends your run here */; runs: RunInfo[]; colors: [string, string, string] /* poster palette: sky, land, accent */ }
const run = (level: LevelId, name: string, blurb: string, goal: string, medals: [number, number, number], id: string = level): RunInfo => ({ id, level, name, blurb, goal, medals });
export const LEVELS: LevelInfo[] = [
  { id: 'bigbear', name: 'Big Bear', place: 'San Bernardino Mountains, California', grade: 'green', blurb: 'Sunny pines, a lake view and a playful park down to the village fire pits.', danger: 'Ski patrol pulls your pass in the slow zone', colors: ['#4f9be8', '#eef5fb', '#e5432d'],
    runs: [run('bigbear', 'Top to Village', 'Learn here. Wide runs, friendly jumps, a red roof to ride.', 'Reach the village', [9000, 24000, 50000])] },
  { id: 'row', name: 'Assembly Row', place: 'Somerville, Massachusetts', grade: 'green', blurb: 'The storm of the century turned the neighborhood into a hill.', danger: 'Traffic, plows and turkeys', colors: ['#1b2f66', '#e8b48a', '#ed8b00'],
    runs: [run('row', 'The Row', 'Straight down the street over five cross streets.', 'Reach the river', [9000, 22000, 45000]), run('row', 'Marketplace', 'The buried lot, or up the drift and along the roof.', 'Reach the river', [9000, 24000, 50000], 'market'), run('row', 'Draw Seven Pipe', 'A 260 metre pipe in the park.', 'Best run', [12000, 30000, 60000], 'pipe'), run('row', 'Mystic Tow', 'Hang on behind Sully’s sled, up the frozen river.', 'Hang on', [9000, 22000, 45000], 'mystic'), run('row', 'Free ride', 'The whole hill, no clock.', 'Just ride', [0, 0, 0], 'free')] },
  { id: 'colorado', name: 'Aspen Highlands', place: 'Elk Mountains, Colorado', grade: 'blue', blurb: 'Early snow under golden aspens, then open bowls in the evening light.', danger: 'Trees close in below the bowl', colors: ['#f2a13c', '#fff1dc', '#b5401f'],
    runs: [run('colorado', 'Gold Rush', 'Bowl, glades and a ghost-town mine.', 'Reach the lodge', [10000, 26000, 55000])] },
  { id: 'mammoth', name: 'Mammoth', place: 'Eastern Sierra, California', grade: 'blue', blurb: 'Off the cornice at 11,000 feet, wind lips, and the biggest park in the west.', danger: 'Patrol is watching the slow zones', colors: ['#2c6fb8', '#f4f8fc', '#1f2c3d'],
    runs: [run('mammoth', 'Summit to Main', 'Cornice drop, wind lips, big park line.', 'Reach the lodge', [12000, 30000, 62000])] },
  { id: 'niseko', name: 'Niseko', place: 'Hokkaido, Japan', grade: 'blue', blurb: 'Bottomless powder through silver birch, lanterns at night, a steaming finish.', danger: 'It gets deep and the trees are tight', colors: ['#27335f', '#dfe7f3', '#d8322e'],
    runs: [run('niseko', 'Lantern Line', 'Deep snow, pillow drops, torii gates.', 'Reach the hot spring', [12000, 30000, 62000])] },
  { id: 'yosemite', name: 'Yosemite', place: 'Sierra Nevada, California', grade: 'black', blurb: 'Granite domes, frozen waterfalls and giant trees. You are not supposed to be here.', danger: 'Rangers. And granite', colors: ['#7fb0dc', '#e9edf2', '#7a6a5a'],
    runs: [run('yosemite', 'Half Dome Drop', 'Slabs, slots and sequoias down to the valley floor.', 'Reach the meadow', [14000, 34000, 70000])] },
  { id: 'alps', name: 'Zermatt', place: 'Pennine Alps, Switzerland', grade: 'black', blurb: 'Glacier, couloir, village. The Matterhorn watches the whole way.', danger: 'Crevasses on the glacier', colors: ['#5b8fd0', '#ffffff', '#d52b1e'],
    runs: [run('alps', 'Glacier Express', 'Cross the crevasses, thread the couloir, ride the roofs.', 'Reach the village', [14000, 36000, 74000])] },
  { id: 'iceland', name: 'Fire and Ice', place: 'Highlands, Iceland', grade: 'black', blurb: 'Black sand, blue ice, live lava and the northern lights.', danger: 'Lava does not forgive', colors: ['#0d3b3a', '#2a2b30', '#ff5a1f'],
    runs: [run('iceland', 'Eruption Line', 'Ride steam jets over fresh lava to the black beach.', 'Reach the beach', [14000, 36000, 74000])] },
  { id: 'gulmarg', name: 'Gulmarg', place: 'Pir Panjal, Kashmir, India', grade: 'double', blurb: 'From the gondola’s top station under Nanga Parbat’s skyline, into the deodars.', danger: 'The slope lets go behind you', colors: ['#e8a25a', '#f7efe6', '#2f5d43'],
    runs: [run('gulmarg', 'Apharwat Face', 'Outrun the avalanche. Then the forest.', 'Reach the meadow alive', [16000, 40000, 82000])] },
  { id: 'mall', name: 'Megamall 99', place: 'Level 99, sometime after the winters stopped', grade: 'double', blurb: 'The last snow on Earth is indoors, and it belongs to a company.', danger: 'Security arrests you', colors: ['#12081f', '#ff2fa0', '#19e3ff'],
    runs: [run('mall', 'After Hours', 'Escalators, neon rails and drones, floor by floor.', 'Reach the street', [16000, 40000, 82000])] },
  { id: 'karakoram', name: 'Karakoram', place: 'Baltoro, Pakistan', grade: 'triple', blurb: 'Under K2. Seracs, spines, ice and very little air.', danger: 'One bad fall and it is over', colors: ['#1d3f7a', '#f3f6fa', '#c98a3c'],
    runs: [run('karakoram', 'Savage Mountain', 'Almost nobody gets to the bottom.', 'Survive', [18000, 45000, 90000])] },
  { id: 'exo', name: 'Vesper b', place: 'An ocean world, 41 light years out', grade: 'triple', blurb: 'Three moons, light gravity, glass dunes and mountains that should not stand.', danger: 'Geysers, cracks and a long way from help', colors: ['#3b1d5e', '#e7a06a', '#49e0c8'],
    runs: [run('exo', 'First Descent', 'Ice peak, sand sea, crystal shore.', 'Reach the lander', [18000, 45000, 90000])] },
];
export const RUNS: RunInfo[] = LEVELS.flatMap(l => l.runs);
export const runInfo = (id: RunId): RunInfo => RUNS.find(r => r.id === id) || RUNS[0];
export const levelOf = (id: RunId): LevelInfo => LEVELS.find(l => l.runs.some(r => r.id === id)) || LEVELS[0];
