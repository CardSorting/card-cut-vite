import { CardSize, PaperSize, CardLayout, CardLayoutPosition, CARD_DIMENSIONS, PAPER_DIMENSIONS } from '../types/CardTypes';

export class LayoutCalculator {
  static calculateLayout(cardSize: CardSize, paperSize: PaperSize): CardLayout {
    const cardDim = CARD_DIMENSIONS[cardSize];
    const paperDim = PAPER_DIMENSIONS[paperSize];
    
    // Convert to pixels at 300 PPI
    const ppi = 300;
    const cardWidthPx = cardDim.width * ppi;
    const cardHeightPx = cardDim.height * ppi;
    const paperWidthPx = paperDim.width * ppi;
    const paperHeightPx = paperDim.height * ppi;
    
    // Margin for registration marks and spacing
    const margin = 0.25 * ppi; // 0.25 inch margin
    const spacing = 0.1 * ppi; // 0.1 inch spacing between cards
    
    const availableWidth = paperWidthPx - (2 * margin);
    const availableHeight = paperHeightPx - (2 * margin);
    
    // Calculate how many cards fit horizontally and vertically
    const cardsPerRow = Math.floor((availableWidth + spacing) / (cardWidthPx + spacing));
    const cardsPerColumn = Math.floor((availableHeight + spacing) / (cardHeightPx + spacing));
    
    const cardsPerPage = cardsPerRow * cardsPerColumn;
    
    // Calculate actual spacing to center the layout
    const totalCardWidth = cardsPerRow * cardWidthPx + (cardsPerRow - 1) * spacing;
    const totalCardHeight = cardsPerColumn * cardHeightPx + (cardsPerColumn - 1) * spacing;
    
    const startX = (paperWidthPx - totalCardWidth) / 2;
    const startY = (paperHeightPx - totalCardHeight) / 2;
    
    const positions: CardLayoutPosition[] = [];
    
    for (let row = 0; row < cardsPerColumn; row++) {
      for (let col = 0; col < cardsPerRow; col++) {
        const x = startX + col * (cardWidthPx + spacing);
        const y = startY + row * (cardHeightPx + spacing);
        positions.push({ x, y });
      }
    }
    
    return {
      positions,
      cardsPerPage
    };
  }
  
  static getCardDimensionsInPixels(cardSize: CardSize, ppi: number = 300): { width: number; height: number } {
    const cardDim = CARD_DIMENSIONS[cardSize];
    return {
      width: cardDim.width * ppi,
      height: cardDim.height * ppi
    };
  }
  
  static getPaperDimensionsInPixels(paperSize: PaperSize, ppi: number = 300): { width: number; height: number } {
    const paperDim = PAPER_DIMENSIONS[paperSize];
    return {
      width: paperDim.width * ppi,
      height: paperDim.height * ppi
    };
  }
}