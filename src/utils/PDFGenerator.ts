import jsPDF from 'jspdf';
import { CardImage, PDFConfig } from '../types/CardTypes';
import { LayoutCalculator } from './LayoutCalculator';

export class PDFGenerator {
  private static loadImage(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  }

  private static drawRoundedRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number
  ) {
    if (radius === 0) {
      ctx.rect(x, y, width, height);
      return;
    }
    
    // Ensure radius doesn't exceed half the width or height
    const maxRadius = Math.min(width / 2, height / 2);
    radius = Math.min(radius, maxRadius);
    
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.arcTo(x + width, y, x + width, y + radius, radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.arcTo(x + width, y + height, x + width - radius, y + height, radius);
    ctx.lineTo(x + radius, y + height);
    ctx.arcTo(x, y + height, x, y + height - radius, radius);
    ctx.lineTo(x, y + radius);
    ctx.arcTo(x, y, x + radius, y, radius);
    ctx.closePath();
  }

  private static cropImageToAspectRatio(
    img: HTMLImageElement,
    targetWidth: number,
    targetHeight: number,
    cropToFill: boolean,
    cornerRadius: number = 12
  ): string {
    // Use higher resolution for smoother curves
    const scaleFactor = 2;
    const hiResWidth = targetWidth * scaleFactor;
    const hiResHeight = targetHeight * scaleFactor;
    const hiResRadius = cornerRadius * scaleFactor;
    
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    
    // Set canvas to high resolution
    canvas.width = hiResWidth;
    canvas.height = hiResHeight;
    
    // Enable anti-aliasing for smoother curves
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    
    const targetAspectRatio = targetWidth / targetHeight;
    const sourceAspectRatio = img.naturalWidth / img.naturalHeight;
    
    if (cropToFill) {
      // Crop to fill - maintain aspect ratio and fill entire target area
      let drawWidth, drawHeight, offsetX = 0, offsetY = 0;
      
      if (sourceAspectRatio > targetAspectRatio) {
        // Source is wider - crop sides
        drawHeight = img.naturalHeight;
        drawWidth = img.naturalHeight * targetAspectRatio;
        offsetX = (img.naturalWidth - drawWidth) / 2;
      } else {
        // Source is taller - crop top/bottom
        drawWidth = img.naturalWidth;
        drawHeight = img.naturalWidth / targetAspectRatio;
        offsetY = (img.naturalHeight - drawHeight) / 2;
      }
      
      // Use globalCompositeOperation for proper masking
      if (cornerRadius > 0) {
        // First draw the rounded rectangle mask at high resolution
        this.drawRoundedRect(ctx, 0, 0, hiResWidth, hiResHeight, hiResRadius);
        ctx.fill();
        
        // Set composite operation to only draw where there's already content
        ctx.globalCompositeOperation = 'source-in';
      }
      
      // Draw the image at high resolution
      ctx.drawImage(
        img,
        offsetX, offsetY, drawWidth, drawHeight, // source rectangle
        0, 0, hiResWidth, hiResHeight // destination rectangle (high res)
      );
      
      // Create final canvas at target resolution
      const finalCanvas = document.createElement('canvas');
      const finalCtx = finalCanvas.getContext('2d')!;
      finalCanvas.width = targetWidth;
      finalCanvas.height = targetHeight;
      
      // Enable anti-aliasing for the downscale
      finalCtx.imageSmoothingEnabled = true;
      finalCtx.imageSmoothingQuality = 'high';
      
      // Draw the high-res canvas downscaled for smoother edges
      finalCtx.drawImage(canvas, 0, 0, hiResWidth, hiResHeight, 0, 0, targetWidth, targetHeight);
      
      return finalCanvas.toDataURL('image/png');
    } else {
      // Fit mode - letterbox to fit entire image
      let canvasWidth, canvasHeight;
      
      if (sourceAspectRatio > targetAspectRatio) {
        // Source is wider - fit to width
        canvasWidth = targetWidth;
        canvasHeight = targetWidth / sourceAspectRatio;
      } else {
        // Source is taller - fit to height
        canvasHeight = targetHeight;
        canvasWidth = targetHeight * sourceAspectRatio;
      }
      
      // Scale up for high resolution
      const hiResCanvasWidth = canvasWidth * scaleFactor;
      const hiResCanvasHeight = canvasHeight * scaleFactor;
      
      // Update canvas size for high resolution
      canvas.width = hiResCanvasWidth;
      canvas.height = hiResCanvasHeight;
      
      // Re-enable anti-aliasing after canvas resize
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      
      // Use globalCompositeOperation for proper masking
      if (cornerRadius > 0) {
        const actualRadius = Math.min(hiResRadius, hiResCanvasWidth / 2, hiResCanvasHeight / 2);
        
        // First draw the rounded rectangle mask at high resolution
        this.drawRoundedRect(ctx, 0, 0, hiResCanvasWidth, hiResCanvasHeight, actualRadius);
        ctx.fill();
        
        // Set composite operation to only draw where there's already content
        ctx.globalCompositeOperation = 'source-in';
      }
      
      // Draw the image at high resolution
      ctx.drawImage(img, 0, 0, hiResCanvasWidth, hiResCanvasHeight);
      
      // Create final canvas at target resolution
      const finalCanvas = document.createElement('canvas');
      const finalCtx = finalCanvas.getContext('2d')!;
      finalCanvas.width = canvasWidth;
      finalCanvas.height = canvasHeight;
      
      // Enable anti-aliasing for the downscale
      finalCtx.imageSmoothingEnabled = true;
      finalCtx.imageSmoothingQuality = 'high';
      
      // Draw the high-res canvas downscaled for smoother edges
      finalCtx.drawImage(canvas, 0, 0, hiResCanvasWidth, hiResCanvasHeight, 0, 0, canvasWidth, canvasHeight);
      
      return finalCanvas.toDataURL('image/png');
    }
  }

  private static drawRegistrationMarks(pdf: jsPDF, paperWidth: number, paperHeight: number) {
    const markSize = 10; // Registration mark size
    const offset = 20; // Distance from edge
    
    // Top-left
    pdf.setDrawColor(0);
    pdf.setLineWidth(1);
    pdf.line(offset - markSize, offset, offset + markSize, offset);
    pdf.line(offset, offset - markSize, offset, offset + markSize);
    
    // Top-right
    pdf.line(paperWidth - offset - markSize, offset, paperWidth - offset + markSize, offset);
    pdf.line(paperWidth - offset, offset - markSize, paperWidth - offset, offset + markSize);
    
    // Bottom-left
    pdf.line(offset - markSize, paperHeight - offset, offset + markSize, paperHeight - offset);
    pdf.line(offset, paperHeight - offset - markSize, offset, paperHeight - offset + markSize);
    
    // Bottom-right
    pdf.line(paperWidth - offset - markSize, paperHeight - offset, paperWidth - offset + markSize, paperHeight - offset);
    pdf.line(paperWidth - offset, paperHeight - offset - markSize, paperWidth - offset, paperHeight - offset + markSize);
  }


  static async generatePDF(
    frontImages: CardImage[],
    backImages: CardImage[],
    config: PDFConfig
  ): Promise<jsPDF> {
    const paperDim = LayoutCalculator.getPaperDimensionsInPixels(config.paperSize, config.ppi);
    const cardDim = LayoutCalculator.getCardDimensionsInPixels(config.cardSize, config.ppi);
    const layout = LayoutCalculator.calculateLayout(config.cardSize, config.paperSize);
    
    // Convert pixels to PDF units (points)
    const pdfWidth = (paperDim.width / config.ppi) * 72;
    const pdfHeight = (paperDim.height / config.ppi) * 72;
    
    const pdf = new jsPDF({
      orientation: pdfWidth > pdfHeight ? 'landscape' : 'portrait',
      unit: 'pt',
      format: [pdfWidth, pdfHeight]
    });

    // Process front images
    const totalPages = Math.ceil(frontImages.length / layout.cardsPerPage);

    for (let page = 0; page < totalPages; page++) {
      if (page > 0) {
        pdf.addPage();
      }
      
      // Add registration marks
      this.drawRegistrationMarks(pdf, pdfWidth, pdfHeight);
      
      // Add page label if specified
      if (config.name) {
        pdf.setFontSize(10);
        pdf.text(`${config.name} - Fronts - Page ${page + 1}`, 50, 30);
      }
      
      const startIndex = page * layout.cardsPerPage;
      const endIndex = Math.min(startIndex + layout.cardsPerPage, frontImages.length);
      
      for (let i = startIndex; i < endIndex; i++) {
        const cardIndex = i - startIndex;
        const position = layout.positions[cardIndex];
        
        if (config.skipCards.includes(cardIndex)) {
          continue;
        }
        
        try {
          const img = await this.loadImage(frontImages[i].file);
          
          const cardX = (position.x / config.ppi) * 72;
          const cardY = (position.y / config.ppi) * 72;
          const cardWidth = (cardDim.width / config.ppi) * 72;
          const cardHeight = (cardDim.height / config.ppi) * 72;
          
          // Create cropped image with correct aspect ratio
          const croppedImageData = this.cropImageToAspectRatio(
            img,
            Math.round(cardWidth * config.ppi / 72), // Convert back to pixels for canvas
            Math.round(cardHeight * config.ppi / 72),
            config.cropToFill,
            config.cornerRadius
          );
          
          // Add the pre-cropped image to PDF
          pdf.addImage(croppedImageData, 'PNG', cardX, cardY, cardWidth, cardHeight);
        } catch (error) {
          console.warn(`Failed to load image ${frontImages[i].file.name}:`, error);
        }
      }
    }

    // Process back images if not only fronts
    if (!config.onlyFronts && backImages.length > 0) {
      for (let page = 0; page < totalPages; page++) {
        pdf.addPage();
        
        // Add registration marks
        this.drawRegistrationMarks(pdf, pdfWidth, pdfHeight);
        
        // Add page label if specified
        if (config.name) {
          pdf.setFontSize(10);
          pdf.text(`${config.name} - Backs - Page ${page + 1}`, 50, 30);
        }
        
        const startIndex = page * layout.cardsPerPage;
        const endIndex = Math.min(startIndex + layout.cardsPerPage, frontImages.length);
        
        for (let i = startIndex; i < endIndex; i++) {
          const cardIndex = i - startIndex;
          const position = layout.positions[cardIndex];
          
          if (config.skipCards.includes(cardIndex)) {
            continue;
          }
          
          // Use first back image if only one provided, otherwise match by index
          const backImageIndex = backImages.length === 1 ? 0 : Math.min(i, backImages.length - 1);
          
          try {
            const img = await this.loadImage(backImages[backImageIndex].file);
            
            const cardX = (position.x / config.ppi) * 72;
            const cardY = (position.y / config.ppi) * 72;
            const cardWidth = (cardDim.width / config.ppi) * 72;
            const cardHeight = (cardDim.height / config.ppi) * 72;
            
            // Create cropped image with correct aspect ratio
            const croppedImageData = this.cropImageToAspectRatio(
              img,
              Math.round(cardWidth * config.ppi / 72), // Convert back to pixels for canvas
              Math.round(cardHeight * config.ppi / 72),
              config.cropToFill,
              config.cornerRadius
            );
            
            // Add the pre-cropped image to PDF
            pdf.addImage(croppedImageData, 'PNG', cardX, cardY, cardWidth, cardHeight);
          } catch (error) {
            console.warn(`Failed to load back image ${backImages[backImageIndex].file.name}:`, error);
          }
        }
      }
    }

    return pdf;
  }

  static downloadPDF(pdf: jsPDF, filename: string = 'cards.pdf') {
    pdf.save(filename);
  }
}