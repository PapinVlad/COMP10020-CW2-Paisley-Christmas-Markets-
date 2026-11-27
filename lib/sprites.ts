/**
 * The market sprite set (public/sprites, 1x masters drawn on a 16 px grid).
 * Built from pixel-art/market/*.py; shown at whole-number scales with
 * image-rendering: pixelated. Sheets are horizontal strips of equal frames.
 */
export type SpriteSheet = {
  src: string;
  frameWidth: number;
  frameHeight: number;
  frames: number;
  /** Milliseconds per frame, when animated. */
  frameMs?: number;
};

export const sprites = {
  ground: { src: "/sprites/ground.png", frameWidth: 16, frameHeight: 16, frames: 4 }, // snow A, snow B, path E-W, path N-S
  fir: { src: "/sprites/fir.png", frameWidth: 16, frameHeight: 24, frames: 1 },
  freePlot: { src: "/sprites/free-plot.png", frameWidth: 16, frameHeight: 16, frames: 1 },
  hutFood: { src: "/sprites/hut-food.png", frameWidth: 16, frameHeight: 16, frames: 2, frameMs: 700 },
  hutDrinks: { src: "/sprites/hut-drinks.png", frameWidth: 16, frameHeight: 16, frames: 2, frameMs: 700 },
  hutCrafts: { src: "/sprites/hut-crafts.png", frameWidth: 16, frameHeight: 16, frames: 2, frameMs: 700 },
  hutGifts: { src: "/sprites/hut-gifts.png", frameWidth: 16, frameHeight: 16, frames: 2, frameMs: 700 },
  visitorA: { src: "/sprites/visitor-a.png", frameWidth: 16, frameHeight: 20, frames: 4, frameMs: 150 },
  visitorB: { src: "/sprites/visitor-b.png", frameWidth: 16, frameHeight: 20, frames: 4, frameMs: 150 },
  visitorC: { src: "/sprites/visitor-c.png", frameWidth: 16, frameHeight: 20, frames: 4, frameMs: 150 },
  santaWalk: { src: "/sprites/santa-walk.png", frameWidth: 16, frameHeight: 20, frames: 4, frameMs: 150 },
  // Frame 1 is the static pose (reduced motion); frames 2-5 are the wave.
  santa: { src: "/sprites/santa.png", frameWidth: 64, frameHeight: 64, frames: 5, frameMs: 140 },
} as const satisfies Record<string, SpriteSheet>;
