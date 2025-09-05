import { useState, useEffect } from 'react';
import {
  Box,
  Alert,
  AlertTitle,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  List,
  ListItem,
  ListItemText,
  Chip
} from '@mui/material';
import { ExpandMore as ExpandMoreIcon, Info as InfoIcon, Warning as WarningIcon } from '@mui/icons-material';
import { PDFConfig, CardImage } from '../types/CardTypes';
import { CricutExporter } from '../utils/CricutExporter';

interface CricutValidationProps {
  config: PDFConfig;
  frontImages?: CardImage[];
}

export const CricutValidation: React.FC<CricutValidationProps> = ({ config, frontImages = [] }) => {
  const [validation, setValidation] = useState<{ 
    isValid: boolean; 
    warnings: string[];
    gridInfo?: { cols: number; rows: number; cardsPerSheet: number };
  }>({ 
    isValid: true, 
    warnings: [] 
  });

  useEffect(() => {
    const result = CricutExporter.validateForCricut(config, frontImages.length);
    setValidation(result);
  }, [config, frontImages.length]);

  const instructions = CricutExporter.getCricutInstructions();

  return (
    <Box sx={{ mt: 2 }}>
      <Accordion>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <InfoIcon color="primary" />
            <Typography variant="h6">Cricut Print & Cut Compatibility</Typography>
            {validation.warnings.length > 0 && (
              <Chip
                icon={<WarningIcon />}
                label={`${validation.warnings.length} Warning${validation.warnings.length > 1 ? 's' : ''}`}
                color="warning"
                size="small"
              />
            )}
          </Box>
        </AccordionSummary>
        <AccordionDetails>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {validation.warnings.length > 0 && (
              <Alert severity="warning">
                <AlertTitle>Cricut Print & Cut Compatibility Warnings</AlertTitle>
                <List dense>
                  {validation.warnings.map((warning, index) => (
                    <ListItem key={index} sx={{ py: 0.5 }}>
                      <ListItemText primary={warning} />
                    </ListItem>
                  ))}
                </List>
              </Alert>
            )}
            
            {validation.isValid && (
              <Alert severity="success">
                <AlertTitle>Ready for Cricut Print & Cut!</AlertTitle>
                Your current settings are compatible with Cricut Print & Cut requirements.
                {validation.gridInfo && frontImages.length > 0 && (
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    {frontImages.length} cards will be arranged in a {validation.gridInfo.cols}×{validation.gridInfo.rows} grid.
                  </Typography>
                )}
              </Alert>
            )}

            <Box>
              <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                Requirements for Cricut Print & Cut:
              </Typography>
              <List dense>
                <ListItem>
                  <ListItemText primary="Maximum design size: 6.75″ × 9.25″" />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Paper size: 8.5″ × 11″ letter paper only" />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Printer: Inkjet printer (not laser)" />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Material: Non-reflective, matte finish" />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Print quality: Highest available setting" />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Print size: Actual size (100% scale)" />
                </ListItem>
              </List>
            </Box>

            <Box>
              <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 'bold' }}>
                How to Use with Cricut Design Space:
              </Typography>
              <List dense>
                {instructions.map((instruction, index) => (
                  <ListItem key={index}>
                    <ListItemText primary={instruction} />
                  </ListItem>
                ))}
              </List>
            </Box>

            <Alert severity="info">
              <AlertTitle>Important Notes</AlertTitle>
              <Typography variant="body2">
                • Complete the entire Print Then Cut process in one session within Design Space<br/>
                • Do not save as PDF and print externally - this will break registration mark accuracy<br/>
                • Ensure your material has a matte, non-reflective surface for proper sensor detection<br/>
                • Calibrate your machine before using Print Then Cut for best results
              </Typography>
            </Alert>
          </Box>
        </AccordionDetails>
      </Accordion>
    </Box>
  );
};