export type JourneyObjectType = 'planet' | 'star' | 'constellation' | 'finale';

export type JourneyDestination = {
  id: string;
  name: string;
  kind: string;
  objectType: JourneyObjectType;
  position: [number, number, number];
  viewDistance: number;
  message: string;
  description: string;
};

// Order, copy and camera focus points for the continuous guided journey.
export const JOURNEY_DESTINATIONS: JourneyDestination[] = [
  {
    id: 'shriya',
    name: 'Planet Shriya',
    kind: 'DISCOVERY 01 · A WORLD OF HER OWN',
    objectType: 'planet',
    position: [0, 0, 0],
    viewDistance: 8.2,
    description: 'A little world in this universe, made special just by having your name.',
    message: 'A little world in this universe, made special just by having your name.',
  },
  {
    id: 'smiles',
    name: 'Planet of Smiles',
    kind: 'DISCOVERY 02 · THE WARM ORBIT',
    objectType: 'planet',
    position: [3.15, 1.55, -3.7],
    viewDistance: 2.4,
    description: 'A warm little world tucked between the stars.',
    message: 'A planet as beautiful as your smile deserves its own orbit.',
  },
  {
    id: 'wonder',
    name: 'Star of Wonder',
    kind: 'DISCOVERY 03 · A LIGHT AMONG BILLIONS',
    objectType: 'star',
    position: [-5.6, 3.25, -6.4],
    viewDistance: 3.8,
    description: 'A golden-white star, bright enough to find from anywhere.',
    message: 'A star as bright as your eyes, glowing quietly among billions.',
  },
  {
    id: 'little-things',
    name: 'Planet of Little Things',
    kind: 'DISCOVERY 04 · THE SMALL WONDERS',
    objectType: 'planet',
    position: [-6.4, -1.65, -10.5],
    viewDistance: 3.2,
    description: 'A playful coral world, full of tiny unexpected details.',
    message: "It's the little things about you that make you special to me",
  },
  {
    id: 'possibilities',
    name: 'Planet of Possibilities',
    kind: 'DISCOVERY 05 · THE BLUE HOUR',
    objectType: 'planet',
    position: [5.1, -2.7, -8],
    viewDistance: 2.75,
    description: 'A blue world with room for every bright idea.',
    message: 'May your universe always be filled with beautiful possibilities.',
  },
  {
    id: 'constellation',
    name: "Shriya's Constellation",
    kind: 'DISCOVERY 06 · WRITTEN IN THE STARS',
    objectType: 'constellation',
    position: [0, 2.2, -20],
    viewDistance: 19,
    description: 'A little pattern of stars, connected just to spell your name.',
    message: 'Among billions of stars, this little constellation has a name that makes it special.',
  },
];

// This is a separate closing camera destination, not a seventh discovery.
export const FINAL_DESTINATION: JourneyDestination = {
  id: 'final-message',
  name: 'A Message for Shriya',
  kind: 'THE FINAL MOMENT',
  objectType: 'finale',
  position: [0, 0, -4],
  viewDistance: 31,
  description: 'The whole little universe, all together.',
  message: `And before you leave this little universe...\n\nI just wanted you to know that there's someone who thinks you're a little more special than you probably realise.\n\nMaybe it's your smile, maybe it's the way you carry yourself, or maybe it's simply something I can't quite put into words.\n\nI don't expect anything from you. I just wanted to make you smile, even if only for a moment.\n\nSo here's a little universe, made just for you. ✨`,
};

export const CAMERA_DESTINATIONS = [...JOURNEY_DESTINATIONS, FINAL_DESTINATION];
