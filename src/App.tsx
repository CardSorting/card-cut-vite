import { useState, useEffect } from 'react';
import {
  Container,
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  CircularProgress,
  Alert,
  Snackbar,
  Menu,
  MenuItem
} from '@mui/material';
import { Download as DownloadIcon, ArrowDropDown as ArrowDropDownIcon } from '@mui/icons-material';
import { CardUpload } from './components/CardUpload';
import { ConfigPanel } from './components/ConfigPanel';
import { PreviewPanel } from './components/PreviewPanel';
import { CricutValidation } from './components/CricutValidation';
import { CardImage, PDFConfig, CardSize, PaperSize } from './types/CardTypes';
import { PDFGenerator } from './utils/PDFGenerator';
import { CricutExporter } from './utils/CricutExporter';

function App() {
  const [frontImages, setFrontImages] = useState<CardImage[]>([]);
  const [backImages, setBackImages] = useState<CardImage[]>([]);
  const [config, setConfig] = useState<PDFConfig>({
    cardSize: CardSize.STANDARD,
    paperSize: PaperSize.LETTER,
    onlyFronts: false,
    extendCorners: 0,
    ppi: 300,
    quality: 75,
    skipCards: [],
    cropToFill: true,
    cornerRadius: 12
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [notification, setNotification] = useState<{ message: string; severity: 'success' | 'error' } | null>(null);
  const [exportMenuAnchor, setExportMenuAnchor] = useState<null | HTMLElement>(null);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      [...frontImages, ...backImages].forEach(image => {
        URL.revokeObjectURL(image.preview);
      });
    };
  }, [frontImages, backImages]);

  const handleGeneratePDF = async () => {
    if (frontImages.length === 0) {
      setNotification({ message: 'Please upload at least one front image', severity: 'error' });
      return;
    }

    setIsGenerating(true);
    try {
      const pdf = await PDFGenerator.generatePDF(frontImages, backImages, config);
      const filename = config.name ? `${config.name}.pdf` : 'cards.pdf';
      PDFGenerator.downloadPDF(pdf, filename);
      setNotification({ message: 'PDF generated successfully!', severity: 'success' });
    } catch (error) {
      console.error('Error generating PDF:', error);
      setNotification({ message: 'Failed to generate PDF. Please try again.', severity: 'error' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCloseNotification = () => {
    setNotification(null);
  };

  const handleExportMenuClick = (event: React.MouseEvent<HTMLElement>) => {
    setExportMenuAnchor(event.currentTarget);
  };

  const handleExportMenuClose = () => {
    setExportMenuAnchor(null);
  };

  const handleCricutExport = async (format: 'png' | 'svg') => {
    handleExportMenuClose();
    
    if (frontImages.length === 0) {
      setNotification({ message: 'Please upload at least one front image', severity: 'error' });
      return;
    }

    setIsGenerating(true);
    try {
      const result = await CricutExporter.exportForCricut(frontImages, config, { format });
      CricutExporter.downloadCricutFile(result);
      setNotification({ 
        message: `Cricut ${format.toUpperCase()} exported successfully! Follow the instructions in Design Space.`, 
        severity: 'success' 
      });
    } catch (error) {
      console.error('Error exporting for Cricut:', error);
      setNotification({ message: 'Failed to export for Cricut. Please try again.', severity: 'error' });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Card Cut - Silhouette Card Maker
          </Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button 
              color="inherit" 
              startIcon={isGenerating ? <CircularProgress size={20} color="inherit" /> : <DownloadIcon />}
              onClick={handleGeneratePDF}
              disabled={isGenerating || frontImages.length === 0}
            >
              {isGenerating ? 'Generating...' : 'Generate PDF'}
            </Button>
            <Button
              color="inherit"
              endIcon={<ArrowDropDownIcon />}
              onClick={handleExportMenuClick}
              disabled={isGenerating || frontImages.length === 0}
            >
              Cricut Export
            </Button>
            <Menu
              anchorEl={exportMenuAnchor}
              open={Boolean(exportMenuAnchor)}
              onClose={handleExportMenuClose}
            >
              <MenuItem onClick={() => handleCricutExport('png')}>
                Export PNG for Cricut Print & Cut
              </MenuItem>
              <MenuItem onClick={() => handleCricutExport('svg')}>
                Export SVG for Cricut Print & Cut
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Custom Card Games with Silhouette Cutting Machines
        </Typography>
        
        <Typography variant="body1" color="text.secondary" paragraph>
          Create professional card layouts with registration marks for cutting machines. 
          Upload your card images, configure the settings, and generate a print-ready PDF.
        </Typography>

        <CardUpload
          title="Front Images"
          images={frontImages}
          onImagesChange={setFrontImages}
          isFront={true}
        />

        <CardUpload
          title="Back Images"
          images={backImages}
          onImagesChange={setBackImages}
          isFront={false}
        />

        <ConfigPanel
          config={config}
          onConfigChange={setConfig}
        />

        <PreviewPanel
          frontImages={frontImages}
          backImages={backImages}
          config={config}
        />

        <CricutValidation config={config} frontImages={frontImages} />
      </Container>

      <Snackbar
        open={notification !== null}
        autoHideDuration={6000}
        onClose={handleCloseNotification}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={handleCloseNotification}
          severity={notification?.severity}
          sx={{ width: '100%' }}
        >
          {notification?.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default App;