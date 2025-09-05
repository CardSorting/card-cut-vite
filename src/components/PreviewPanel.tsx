import React, { useMemo } from 'react';
import {
  Paper,
  Typography,
  Box,
  Card,
  Chip,
  Alert
} from '@mui/material';
import { CardImage, PDFConfig } from '../types/CardTypes';
import { LayoutCalculator } from '../utils/LayoutCalculator';

interface PreviewPanelProps {
  frontImages: CardImage[];
  backImages: CardImage[];
  config: PDFConfig;
}

export const PreviewPanel: React.FC<PreviewPanelProps> = ({
  frontImages,
  backImages,
  config
}) => {
  const layoutInfo = useMemo(() => {
    const layout = LayoutCalculator.calculateLayout(config.cardSize, config.paperSize);
    const totalFrontPages = Math.ceil(frontImages.length / layout.cardsPerPage);
    const totalBackPages = config.onlyFronts ? 0 : totalFrontPages;
    const totalPages = totalFrontPages + totalBackPages;
    
    return {
      layout,
      totalFrontPages,
      totalBackPages,
      totalPages
    };
  }, [frontImages.length, config.cardSize, config.paperSize, config.onlyFronts]);

  const previewPages = useMemo(() => {
    const pages = [];
    const { layout } = layoutInfo;
    
    // Front pages
    for (let page = 0; page < layoutInfo.totalFrontPages; page++) {
      const startIndex = page * layout.cardsPerPage;
      const endIndex = Math.min(startIndex + layout.cardsPerPage, frontImages.length);
      const pageCards = frontImages.slice(startIndex, endIndex);
      
      pages.push({
        type: 'front' as const,
        pageNumber: page + 1,
        cards: pageCards,
        totalCards: pageCards.length
      });
    }
    
    // Back pages
    if (!config.onlyFronts) {
      for (let page = 0; page < layoutInfo.totalFrontPages; page++) {
        const startIndex = page * layout.cardsPerPage;
        const endIndex = Math.min(startIndex + layout.cardsPerPage, frontImages.length);
        const pageCardCount = endIndex - startIndex;
        
        pages.push({
          type: 'back' as const,
          pageNumber: page + 1,
          cards: backImages.slice(0, Math.min(pageCardCount, backImages.length)),
          totalCards: pageCardCount
        });
      }
    }
    
    return pages;
  }, [frontImages, backImages, layoutInfo, config.onlyFronts]);

  if (frontImages.length === 0) {
    return (
      <Paper elevation={2} sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Preview
        </Typography>
        <Alert severity="info">
          Upload some front images to see a preview of your PDF layout.
        </Alert>
      </Paper>
    );
  }

  return (
    <Paper elevation={2} sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>
        Preview
      </Typography>

      {/* Summary */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          <Chip label={`${frontImages.length} front cards`} color="primary" />
          <Chip label={`${backImages.length} back images`} color="secondary" />
          <Chip label={`${layoutInfo.layout.cardsPerPage} cards per page`} />
          <Chip label={`${layoutInfo.totalPages} total pages`} />
        </Box>
      </Box>

      {/* Warnings */}
      {backImages.length === 0 && !config.onlyFronts && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          No back images uploaded. Your PDF will only contain front pages.
        </Alert>
      )}

      {backImages.length > 1 && backImages.length !== frontImages.length && (
        <Alert severity="info" sx={{ mb: 2 }}>
          You have {backImages.length} back images for {frontImages.length} front cards. 
          Extra back images will be ignored.
        </Alert>
      )}

      {/* Page Previews */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {previewPages.map((page, index) => (
          <Card key={`${page.type}-${page.pageNumber}`} sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="subtitle1">
                Page {index + 1} - {page.type === 'front' ? 'Fronts' : 'Backs'} {page.pageNumber}
              </Typography>
              <Chip 
                label={`${page.totalCards} cards`} 
                size="small"
                color={page.type === 'front' ? 'primary' : 'secondary'}
              />
            </Box>
            
            {/* Card thumbnails */}
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, maxHeight: 120, overflow: 'hidden' }}>
              {page.cards.slice(0, 8).map((card, cardIndex) => (
                <Box
                  key={card.id}
                  sx={{
                    width: 40,
                    height: 56,
                    borderRadius: 1,
                    overflow: 'hidden',
                    border: '1px solid',
                    borderColor: 'divider'
                  }}
                >
                  <img
                    src={card.preview}
                    alt={`Card ${cardIndex + 1}`}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                  />
                </Box>
              ))}
              {page.totalCards > 8 && (
                <Box
                  sx={{
                    width: 40,
                    height: 56,
                    borderRadius: 1,
                    border: '1px solid',
                    borderColor: 'divider',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    bgcolor: 'grey.100'
                  }}
                >
                  <Typography variant="caption">
                    +{page.totalCards - 8}
                  </Typography>
                </Box>
              )}
            </Box>
          </Card>
        ))}
      </Box>
    </Paper>
  );
};