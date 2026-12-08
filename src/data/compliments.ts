export type StarMessage = {
  id: string;
  letter: string;
  message: string;
};

export const STAR_MESSAGES: StarMessage[] = [
  { id: 's-mid', letter: 'S', message: 'You make ordinary moments feel a little brighter.' },
  { id: 'h-cross', letter: 'H', message: 'Your quiet confidence has a glow all its own.' },
  { id: 'r-bowl', letter: 'R', message: 'There is so much wonder in the way you see things.' },
  { id: 'i-center', letter: 'I', message: 'You bring a warmth people remember.' },
  { id: 'y-join', letter: 'Y', message: 'Your ideas have room to become something wonderful.' },
  { id: 'a-apex', letter: 'A', message: 'A little reminder: you deserve good things, simply because you are you.' },
];
