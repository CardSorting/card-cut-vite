export enum CardSize {
  STANDARD = "standard",
  STANDARD_DOUBLE = "standard_double",
  JAPANESE = "japanese",
  POKER = "poker",
  POKER_HALF = "poker_half",
  BRIDGE = "bridge",
  BRIDGE_SQUARE = "bridge_square",
  TAROT = "tarot",
  DOMINO = "domino",
  DOMINO_SQUARE = "domino_square"
}

export enum PaperSize {
  LETTER = "letter",
  TABLOID = "tabloid",
  A4 = "a4",
  A3 = "a3",
  ARCHB = "archb"
}

export interface CardDimensions {
  width: number;
  height: number;
  widthMm: number;
  heightMm: number;
}

export interface PaperDimensions {
  width: number;
  height: number;
  widthMm: number;
  heightMm: number;
}

export interface CardLayoutPosition {
  x: number;
  y: number;
}

export interface CardLayout {
  positions: CardLayoutPosition[];
  cardsPerPage: number;
}

export interface PDFConfig {
  cardSize: CardSize;
  paperSize: PaperSize;
  onlyFronts: boolean;
  extendCorners: number;
  ppi: number;
  quality: number;
  crop?: string;
  skipCards: number[];
  name?: string;
  cropToFill: boolean; // true = crop to fill (zoom and crop), false = fit (letterbox)
  cornerRadius: number; // Corner radius in pixels for rounded corners
}

export interface CardImage {
  id: string;
  file: File;
  preview: string;
  isFront: boolean;
}

export const CARD_DIMENSIONS: Record<CardSize, CardDimensions> = {
  [CardSize.STANDARD]: { width: 2.48, height: 3.46, widthMm: 63, heightMm: 88 },
  [CardSize.STANDARD_DOUBLE]: { width: 4.96, height: 3.46, widthMm: 126, heightMm: 88 },
  [CardSize.JAPANESE]: { width: 2.32, height: 3.39, widthMm: 59, heightMm: 86 },
  [CardSize.POKER]: { width: 2.5, height: 3.5, widthMm: 63.5, heightMm: 88.9 },
  [CardSize.POKER_HALF]: { width: 1.75, height: 2.45, widthMm: 44.45, heightMm: 62.23 },
  [CardSize.BRIDGE]: { width: 2.25, height: 3.5, widthMm: 57.15, heightMm: 88.9 },
  [CardSize.BRIDGE_SQUARE]: { width: 2.25, height: 2.25, widthMm: 57.15, heightMm: 57.15 },
  [CardSize.TAROT]: { width: 2.75, height: 4.75, widthMm: 69.85, heightMm: 120.65 },
  [CardSize.DOMINO]: { width: 1.75, height: 3.5, widthMm: 44.45, heightMm: 88.9 },
  [CardSize.DOMINO_SQUARE]: { width: 1.75, height: 1.75, widthMm: 44.45, heightMm: 44.45 }
};

export const PAPER_DIMENSIONS: Record<PaperSize, PaperDimensions> = {
  [PaperSize.LETTER]: { width: 8.5, height: 11, widthMm: 215.9, heightMm: 279.4 },
  [PaperSize.TABLOID]: { width: 11, height: 17, widthMm: 279.4, heightMm: 431.8 },
  [PaperSize.A4]: { width: 8.3, height: 11.7, widthMm: 210, heightMm: 297 },
  [PaperSize.A3]: { width: 11.7, height: 16.5, widthMm: 297, heightMm: 420 },
  [PaperSize.ARCHB]: { width: 12, height: 18, widthMm: 304.8, heightMm: 457.2 }
};

export const SUPPORTED_COMBINATIONS = {
  [CardSize.STANDARD]: [PaperSize.LETTER, PaperSize.TABLOID, PaperSize.A4, PaperSize.A3, PaperSize.ARCHB],
  [CardSize.STANDARD_DOUBLE]: [PaperSize.LETTER, PaperSize.A4],
  [CardSize.JAPANESE]: [PaperSize.LETTER, PaperSize.A4],
  [CardSize.POKER]: [PaperSize.LETTER, PaperSize.TABLOID, PaperSize.A4],
  [CardSize.POKER_HALF]: [PaperSize.LETTER, PaperSize.A4],
  [CardSize.BRIDGE]: [PaperSize.LETTER, PaperSize.TABLOID, PaperSize.A4],
  [CardSize.BRIDGE_SQUARE]: [PaperSize.LETTER],
  [CardSize.TAROT]: [PaperSize.LETTER, PaperSize.TABLOID, PaperSize.A4],
  [CardSize.DOMINO]: [PaperSize.LETTER],
  [CardSize.DOMINO_SQUARE]: [PaperSize.LETTER, PaperSize.TABLOID]
};