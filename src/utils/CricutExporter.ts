import { CardImage, PDFConfig, CARD_DIMENSIONS } from '../types/CardTypes';

export interface CricutExportConfig {
  format: 'png' | 'svg';
  maxWidth: number; // 6.75 inches max for Cricut Print Then Cut
  maxHeight: number; // 9.25 inches max for Cricut Print Then Cut
  dpi: number; // 300 DPI recommended for print quality
  addRegistrationMarks: boolean;
  backgroundColor: string; // White background required for sensor detection
}

export interface CricutExportResult {
  blob: Blob;
  filename: string;
  format: string;
  dimensions: { width: number; height: number };
}

export class CricutExporter {
  private static readonly CRICUT_MAX_WIDTH = 6.75; // inches
  private static readonly CRICUT_MAX_HEIGHT = 9.25; // inches
  private static readonly LETTER_PAPER_WIDTH = 8.5; // inches  
  private static readonly LETTER_PAPER_HEIGHT = 11; // inches
  private static readonly PRINT_DPI = 300;
  private static readonly REGISTRATION_MARK_SIZE = 10; // pixels at 300 DPI
  private static readonly MARGIN = 20; // pixels from edge

  static validateForCricut(config: PDFConfig, numCards: number = 1): { isValid: boolean; warnings: string[]; gridInfo?: { cols: number; rows: number; cardsPerSheet: number } } {
    const warnings: string[] = [];
    
    // Get actual card dimensions from the types
    const cardDimensions = CARD_DIMENSIONS[config.cardSize];
    if (!cardDimensions) {
      warnings.push(`Unknown card size: ${config.cardSize}`);
      return { isValid: false, warnings };
    }
    
    const designWidthInches = cardDimensions.width;
    const designHeightInches = cardDimensions.height;
    
    // Check if single card fits within Cricut Print Then Cut limits
    if (designWidthInches > this.CRICUT_MAX_WIDTH) {
      warnings.push(`Card width (${designWidthInches}") exceeds Cricut Print Then Cut maximum width (${this.CRICUT_MAX_WIDTH}")`);
    }
    
    if (designHeightInches > this.CRICUT_MAX_HEIGHT) {
      warnings.push(`Card height (${designHeightInches}") exceeds Cricut Print Then Cut maximum height (${this.CRICUT_MAX_HEIGHT}")`);
    }
    
    // Calculate grid layout for multiple cards
    const grid = this.calculateCardGrid(
      numCards,
      designWidthInches,
      designHeightInches,
      this.CRICUT_MAX_WIDTH,
      this.CRICUT_MAX_HEIGHT
    );
    
    const cardsPerSheet = grid.cardsPerSheet;
    
    // Check if all cards will fit
    if (numCards > cardsPerSheet) {
      const sheetsNeeded = Math.ceil(numCards / cardsPerSheet);
      warnings.push(`${numCards} cards require ${sheetsNeeded} sheets (${cardsPerSheet} cards per sheet in ${grid.cols}×${grid.rows} grid)`);
    }
    
    // Check paper size compatibility
    if (config.paperSize !== 'letter') {
      warnings.push('Cricut Print Then Cut requires 8.5" × 11" letter-size paper');
    }
    
    // Informational warnings
    if (warnings.length === 0) {
      warnings.push(`✓ ${numCards} cards will fit in a ${grid.cols}×${grid.rows} grid on 1 sheet`);
    }
    warnings.push('• Ensure material is non-reflective with matte finish for proper sensor detection');
    warnings.push('• Use inkjet printer (not laser) for best results');
    warnings.push('• Print at actual size (100% scale) with highest quality setting');
    
    return {
      isValid: designWidthInches <= this.CRICUT_MAX_WIDTH && 
               designHeightInches <= this.CRICUT_MAX_HEIGHT && 
               config.paperSize === 'letter',
      warnings,
      gridInfo: {
        cols: grid.cols,
        rows: grid.rows,
        cardsPerSheet
      }
    };
  }

  private static drawCricutRegistrationMarks(
    ctx: CanvasRenderingContext2D, 
    canvasWidth: number, 
    canvasHeight: number
  ): void {
    const markSize = this.REGISTRATION_MARK_SIZE;
    const margin = this.MARGIN;
    
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    
    // Top-left registration mark
    ctx.beginPath();
    ctx.moveTo(margin - markSize, margin);
    ctx.lineTo(margin + markSize, margin);
    ctx.moveTo(margin, margin - markSize);
    ctx.lineTo(margin, margin + markSize);
    ctx.stroke();
    
    // Top-right registration mark
    ctx.beginPath();
    ctx.moveTo(canvasWidth - margin - markSize, margin);
    ctx.lineTo(canvasWidth - margin + markSize, margin);
    ctx.moveTo(canvasWidth - margin, margin - markSize);
    ctx.lineTo(canvasWidth - margin, margin + markSize);
    ctx.stroke();
    
    // Bottom-left registration mark
    ctx.beginPath();
    ctx.moveTo(margin - markSize, canvasHeight - margin);
    ctx.lineTo(margin + markSize, canvasHeight - margin);
    ctx.moveTo(margin, canvasHeight - margin - markSize);
    ctx.lineTo(margin, canvasHeight - margin + markSize);
    ctx.stroke();
    
    // Bottom-right registration mark
    ctx.beginPath();
    ctx.moveTo(canvasWidth - margin - markSize, canvasHeight - margin);
    ctx.lineTo(canvasWidth - margin + markSize, canvasHeight - margin);
    ctx.moveTo(canvasWidth - margin, canvasHeight - margin - markSize);
    ctx.lineTo(canvasWidth - margin, canvasHeight - margin + markSize);
    ctx.stroke();
  }

  private static calculateCardGrid(
    numCards: number,
    cardWidthInches: number,
    cardHeightInches: number,
    printableWidthInches: number,
    printableHeightInches: number,
    marginInches: number = 0.125
  ): { cols: number; rows: number; cardWidth: number; cardHeight: number; positions: { x: number; y: number }[]; cardsPerSheet: number } {
    // Calculate how many cards can fit in each dimension with margins
    const maxCols = Math.floor((printableWidthInches + marginInches) / (cardWidthInches + marginInches));
    const maxRows = Math.floor((printableHeightInches + marginInches) / (cardHeightInches + marginInches));
    
    // Find optimal grid layout - aim for maximum capacity per sheet
    let bestCols = maxCols;
    let bestRows = maxRows;
    const maxCardsPerSheet = maxCols * maxRows;
    
    // If we can fit all cards in one sheet, find the most efficient layout
    if (numCards <= maxCardsPerSheet) {
      let bestEfficiency = 0;
      
      for (let cols = 1; cols <= maxCols; cols++) {
        for (let rows = 1; rows <= maxRows; rows++) {
          const cardsInGrid = cols * rows;
          if (cardsInGrid >= numCards) {
            const efficiency = numCards / cardsInGrid;
            if (efficiency > bestEfficiency) {
              bestEfficiency = efficiency;
              bestCols = cols;
              bestRows = rows;
            }
          }
        }
      }
    }
    
    // Calculate actual card size and positions
    const availableWidth = printableWidthInches - (bestCols - 1) * marginInches;
    const availableHeight = printableHeightInches - (bestRows - 1) * marginInches;
    
    const actualCardWidth = Math.min(cardWidthInches, availableWidth / bestCols);
    const actualCardHeight = Math.min(cardHeightInches, availableHeight / bestRows);
    
    // Calculate positions for this sheet (limit to cards that fit on one sheet)
    const cardsOnThisSheet = Math.min(numCards, bestCols * bestRows);
    const positions: { x: number; y: number }[] = [];
    const startX = (printableWidthInches - (bestCols * actualCardWidth + (bestCols - 1) * marginInches)) / 2;
    const startY = (printableHeightInches - (bestRows * actualCardHeight + (bestRows - 1) * marginInches)) / 2;
    
    for (let i = 0; i < cardsOnThisSheet; i++) {
      const col = i % bestCols;
      const row = Math.floor(i / bestCols);
      
      positions.push({
        x: startX + col * (actualCardWidth + marginInches),
        y: startY + row * (actualCardHeight + marginInches)
      });
    }
    
    return {
      cols: bestCols,
      rows: bestRows,
      cardWidth: actualCardWidth,
      cardHeight: actualCardHeight,
      positions,
      cardsPerSheet: bestCols * bestRows
    };
  }

  private static async loadAllImages(images: CardImage[]): Promise<HTMLImageElement[]> {
    const loadPromises = images.map(cardImage => {
      return new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = cardImage.preview;
      });
    });
    
    return Promise.all(loadPromises);
  }

  private static async createPrintCanvas(
    images: CardImage[],
    config: PDFConfig,
    cricutConfig: CricutExportConfig
  ): Promise<HTMLCanvasElement> {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    
    // Set canvas size to letter paper at specified DPI
    const canvasWidth = this.LETTER_PAPER_WIDTH * cricutConfig.dpi;
    const canvasHeight = this.LETTER_PAPER_HEIGHT * cricutConfig.dpi;
    
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    
    // Enable high-quality rendering
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    
    // Fill with white background (required for Cricut sensor)
    ctx.fillStyle = cricutConfig.backgroundColor;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    
    // Add registration marks if enabled
    if (cricutConfig.addRegistrationMarks) {
      this.drawCricutRegistrationMarks(ctx, canvasWidth, canvasHeight);
    }
    
    // Calculate printable area (within Cricut Print Then Cut limits)
    const printableWidthInches = this.CRICUT_MAX_WIDTH;
    const printableHeightInches = this.CRICUT_MAX_HEIGHT;
    const printableWidth = printableWidthInches * cricutConfig.dpi;
    const printableHeight = printableHeightInches * cricutConfig.dpi;
    const printableX = (canvasWidth - printableWidth) / 2;
    const printableY = (canvasHeight - printableHeight) / 2;
    
    if (images.length === 0) {
      return canvas;
    }
    
    // Get card dimensions from config
    const cardDimensions = this.getCardDimensionsInches(config.cardSize);
    
    // Calculate optimal grid layout
    const grid = this.calculateCardGrid(
      images.length,
      cardDimensions.width,
      cardDimensions.height,
      printableWidthInches,
      printableHeightInches
    );
    
    // Load all images
    const loadedImages = await this.loadAllImages(images);
    
    // Draw each card in the grid
    for (let i = 0; i < Math.min(loadedImages.length, grid.positions.length); i++) {
      const img = loadedImages[i];
      const position = grid.positions[i];
      
      // Convert position from inches to pixels
      const cardX = printableX + (position.x * cricutConfig.dpi);
      const cardY = printableY + (position.y * cricutConfig.dpi);
      const cardWidth = grid.cardWidth * cricutConfig.dpi;
      const cardHeight = grid.cardHeight * cricutConfig.dpi;
      
      // Apply rounded corners BEFORE drawing the image if specified
      if (config.cornerRadius > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(cardX, cardY, cardWidth, cardHeight, config.cornerRadius);
        ctx.clip();
      }
      
      // Draw card with proper aspect ratio handling
      if (config.cropToFill) {
        // Crop to fill - maintain aspect ratio and fill entire card area
        const imgAspect = img.naturalWidth / img.naturalHeight;
        const cardAspect = cardWidth / cardHeight;
        
        let sourceX = 0, sourceY = 0, sourceWidth = img.naturalWidth, sourceHeight = img.naturalHeight;
        
        if (imgAspect > cardAspect) {
          // Image is wider - crop sides
          sourceWidth = img.naturalHeight * cardAspect;
          sourceX = (img.naturalWidth - sourceWidth) / 2;
        } else {
          // Image is taller - crop top/bottom
          sourceHeight = img.naturalWidth / cardAspect;
          sourceY = (img.naturalHeight - sourceHeight) / 2;
        }
        
        ctx.drawImage(
          img,
          sourceX, sourceY, sourceWidth, sourceHeight,
          cardX, cardY, cardWidth, cardHeight
        );
      } else {
        // Fit mode - letterbox to fit entire image
        const imgAspect = img.naturalWidth / img.naturalHeight;
        const cardAspect = cardWidth / cardHeight;
        
        let drawWidth = cardWidth;
        let drawHeight = cardHeight;
        let drawX = cardX;
        let drawY = cardY;
        
        if (imgAspect > cardAspect) {
          // Image is wider - fit to width
          drawHeight = cardWidth / imgAspect;
          drawY = cardY + (cardHeight - drawHeight) / 2;
        } else {
          // Image is taller - fit to height
          drawWidth = cardHeight * imgAspect;
          drawX = cardX + (cardWidth - drawWidth) / 2;
        }
        
        ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
      }
      
      // Restore the canvas state if we applied rounded corners
      if (config.cornerRadius > 0) {
        ctx.restore();
      }
    }
    
    return canvas;
  }

  private static getCardDimensionsInches(cardSize: string): { width: number; height: number } {
    // Use the actual card dimensions from CardTypes
    const cardDimensions = CARD_DIMENSIONS[cardSize as keyof typeof CARD_DIMENSIONS];
    
    if (!cardDimensions) {
      // Fallback to standard if unknown
      return { width: 2.48, height: 3.46 };
    }
    
    return {
      width: cardDimensions.width,
      height: cardDimensions.height
    };
  }


  static async exportForCricut(
    images: CardImage[],
    config: PDFConfig,
    exportConfig: Partial<CricutExportConfig> = {}
  ): Promise<CricutExportResult> {
    const cricutConfig: CricutExportConfig = {
      format: 'png',
      maxWidth: this.CRICUT_MAX_WIDTH,
      maxHeight: this.CRICUT_MAX_HEIGHT,
      dpi: this.PRINT_DPI,
      addRegistrationMarks: true,
      backgroundColor: '#ffffff',
      ...exportConfig
    };
    
    // Validate configuration
    const validation = this.validateForCricut(config);
    if (!validation.isValid) {
      console.warn('Cricut validation warnings:', validation.warnings);
    }
    
    try {
      if (cricutConfig.format === 'png') {
        return await this.exportToPNG(images, config, cricutConfig);
      } else if (cricutConfig.format === 'svg') {
        return await this.exportToSVG(images, config, cricutConfig);
      } else {
        throw new Error(`Unsupported format: ${cricutConfig.format}`);
      }
    } catch (error) {
      throw new Error(`Failed to export for Cricut: ${error}`);
    }
  }

  private static async exportToPNG(
    images: CardImage[],
    config: PDFConfig,
    cricutConfig: CricutExportConfig
  ): Promise<CricutExportResult> {
    const canvas = await this.createPrintCanvas(images, config, cricutConfig);
    
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Failed to create PNG blob'));
          return;
        }
        
        const filename = config.name ? `${config.name}-cricut.png` : 'cricut-print-then-cut.png';
        
        resolve({
          blob,
          filename,
          format: 'png',
          dimensions: {
            width: canvas.width,
            height: canvas.height
          }
        });
      }, 'image/png', 1.0); // Maximum quality for print
    });
  }

  private static async exportToSVG(
    images: CardImage[],
    config: PDFConfig,
    cricutConfig: CricutExportConfig
  ): Promise<CricutExportResult> {
    const canvasWidth = this.LETTER_PAPER_WIDTH * cricutConfig.dpi;
    const canvasHeight = this.LETTER_PAPER_HEIGHT * cricutConfig.dpi;
    
    // Create SVG string
    let svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
     width="${canvasWidth}" height="${canvasHeight}" viewBox="0 0 ${canvasWidth} ${canvasHeight}">
  <rect width="100%" height="100%" fill="${cricutConfig.backgroundColor}"/>`;
    
    // Add registration marks if enabled
    if (cricutConfig.addRegistrationMarks) {
      const markSize = this.REGISTRATION_MARK_SIZE;
      const margin = this.MARGIN;
      
      // Registration marks as SVG paths
      svgContent += `
  <g stroke="#000000" stroke-width="2" fill="none">
    <!-- Top-left -->
    <path d="M${margin - markSize},${margin} L${margin + markSize},${margin} M${margin},${margin - markSize} L${margin},${margin + markSize}"/>
    <!-- Top-right -->
    <path d="M${canvasWidth - margin - markSize},${margin} L${canvasWidth - margin + markSize},${margin} M${canvasWidth - margin},${margin - markSize} L${canvasWidth - margin},${margin + markSize}"/>
    <!-- Bottom-left -->
    <path d="M${margin - markSize},${canvasHeight - margin} L${margin + markSize},${canvasHeight - margin} M${margin},${canvasHeight - margin - markSize} L${margin},${canvasHeight - margin + markSize}"/>
    <!-- Bottom-right -->
    <path d="M${canvasWidth - margin - markSize},${canvasHeight - margin} L${canvasWidth - margin + markSize},${canvasHeight - margin} M${canvasWidth - margin},${canvasHeight - margin - markSize} L${canvasWidth - margin},${canvasHeight - margin + markSize}"/>
  </g>`;
    }
    
    if (images.length > 0) {
      // Calculate printable area
      const printableWidthInches = this.CRICUT_MAX_WIDTH;
      const printableHeightInches = this.CRICUT_MAX_HEIGHT;
      const printableWidth = printableWidthInches * cricutConfig.dpi;
      const printableHeight = printableHeightInches * cricutConfig.dpi;
      const printableX = (canvasWidth - printableWidth) / 2;
      const printableY = (canvasHeight - printableHeight) / 2;
      
      // Get card dimensions and calculate grid
      const cardDimensions = this.getCardDimensionsInches(config.cardSize);
      const grid = this.calculateCardGrid(
        images.length,
        cardDimensions.width,
        cardDimensions.height,
        printableWidthInches,
        printableHeightInches
      );
      
      // Add each card as an SVG image
      
      for (let i = 0; i < Math.min(images.length, grid.positions.length); i++) {
        const image = images[i];
        const position = grid.positions[i];
        
        const cardX = printableX + (position.x * cricutConfig.dpi);
        const cardY = printableY + (position.y * cricutConfig.dpi);
        const cardWidth = grid.cardWidth * cricutConfig.dpi;
        const cardHeight = grid.cardHeight * cricutConfig.dpi;
        
        // Add rounded corners wrapper if specified
        if (config.cornerRadius > 0) {
          svgContent += `
  <defs>
    <clipPath id="cardClip${i}">
      <rect x="${cardX}" y="${cardY}" width="${cardWidth}" height="${cardHeight}" 
            rx="${config.cornerRadius}" ry="${config.cornerRadius}"/>
    </clipPath>
  </defs>
  <image x="${cardX}" y="${cardY}" width="${cardWidth}" height="${cardHeight}" 
         xlink:href="${image.preview}" preserveAspectRatio="${config.cropToFill ? 'xMidYMid slice' : 'xMidYMid meet'}"
         clip-path="url(#cardClip${i})"/>`;
        } else {
          svgContent += `
  <image x="${cardX}" y="${cardY}" width="${cardWidth}" height="${cardHeight}" 
         xlink:href="${image.preview}" preserveAspectRatio="${config.cropToFill ? 'xMidYMid slice' : 'xMidYMid meet'}"/>`;
        }
      }
    }
    
    svgContent += '\n</svg>';
    
    const blob = new Blob([svgContent], { type: 'image/svg+xml' });
    const filename = config.name ? `${config.name}-cricut.svg` : 'cricut-print-then-cut.svg';
    
    return {
      blob,
      filename,
      format: 'svg',
      dimensions: {
        width: canvasWidth,
        height: canvasHeight
      }
    };
  }

  static downloadCricutFile(result: CricutExportResult): void {
    const url = URL.createObjectURL(result.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = result.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  static getCricutInstructions(): string[] {
    return [
      '1. Save this file to your computer',
      '2. Open Cricut Design Space and create a new project',
      '3. Click "Upload" and select "Upload Image"',
      '4. Choose the file you just saved',
      '5. Select the image type and click "Continue"',
      '6. Size your design to fit within the 6.75" × 9.25" Print Then Cut area',
      '7. Click "Make It" and select "Print Then Cut"',
      '8. Print on 8.5" × 11" paper using an inkjet printer at actual size',
      '9. Load the printed material onto your cutting mat',
      '10. Let your Cricut read the registration marks and cut precisely around your design'
    ];
  }
}