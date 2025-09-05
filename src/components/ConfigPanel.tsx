import React from 'react';
import {
  Paper,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  FormControlLabel,
  Switch,
  Slider,
  Box,
  Chip,
  Alert
} from '@mui/material';
import { CardSize, PaperSize, PDFConfig, SUPPORTED_COMBINATIONS } from '../types/CardTypes';

interface ConfigPanelProps {
  config: PDFConfig;
  onConfigChange: (config: PDFConfig) => void;
}

export const ConfigPanel: React.FC<ConfigPanelProps> = ({ config, onConfigChange }) => {
  const handleChange = (field: keyof PDFConfig, value: string | number | boolean | number[] | undefined) => {
    onConfigChange({ ...config, [field]: value });
  };

  const isValidCombination = SUPPORTED_COMBINATIONS[config.cardSize]?.includes(config.paperSize);

  const cardSizeOptions = Object.values(CardSize).map(size => ({
    value: size,
    label: size.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
  }));

  const paperSizeOptions = Object.values(PaperSize).map(size => ({
    value: size,
    label: size.toUpperCase()
  }));

  return (
    <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
      <Typography variant="h6" gutterBottom>
        Configuration
      </Typography>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {/* Card and Paper Size */}
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <FormControl sx={{ minWidth: 200 }}>
            <InputLabel>Card Size</InputLabel>
            <Select
              value={config.cardSize}
              label="Card Size"
              onChange={(e) => handleChange('cardSize', e.target.value)}
            >
              {cardSizeOptions.map(option => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl sx={{ minWidth: 200 }}>
            <InputLabel>Paper Size</InputLabel>
            <Select
              value={config.paperSize}
              label="Paper Size"
              onChange={(e) => handleChange('paperSize', e.target.value)}
            >
              {paperSizeOptions.map(option => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        {!isValidCombination && (
          <Alert severity="warning">
            This combination of card size and paper size may not fit properly. 
            Consider using a different paper size.
          </Alert>
        )}

        {/* Options */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <FormControlLabel
            control={
              <Switch
                checked={config.onlyFronts}
                onChange={(e) => handleChange('onlyFronts', e.target.checked)}
              />
            }
            label="Only fronts (skip backs)"
          />

          <FormControlLabel
            control={
              <Switch
                checked={config.cropToFill}
                onChange={(e) => handleChange('cropToFill', e.target.checked)}
              />
            }
            label="Crop to fill (maintain aspect ratio)"
            sx={{ mb: 1 }}
          />
          
          {!config.cropToFill && (
            <Typography variant="caption" color="text.secondary" sx={{ ml: 4, mb: 1 }}>
              When disabled, images will be letterboxed to fit without cropping
            </Typography>
          )}

          {/* Project Name */}
          <TextField
            label="Project Name (optional)"
            value={config.name || ''}
            onChange={(e) => handleChange('name', e.target.value || undefined)}
            placeholder="Enter a name for your project"
            size="small"
          />

          {/* Crop */}
          <TextField
            label="Crop (optional)"
            value={config.crop || ''}
            onChange={(e) => handleChange('crop', e.target.value || undefined)}
            placeholder="e.g., 3mm, 0.125in, 6.5"
            size="small"
            helperText="Crop the outer portion of images"
          />
        </Box>

        {/* Advanced Settings */}
        <Box>
          <Typography variant="subtitle2" gutterBottom>
            Advanced Settings
          </Typography>
          
          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" gutterBottom>
              Corner Radius: {config.cornerRadius}px
            </Typography>
            <Slider
              value={config.cornerRadius}
              onChange={(_, value) => handleChange('cornerRadius', value)}
              min={0}
              max={30}
              step={1}
              marks={[
                { value: 0, label: '0' },
                { value: 8, label: '8' },
                { value: 12, label: '12' },
                { value: 20, label: '20' },
                { value: 30, label: '30' }
              ]}
              sx={{ mb: 1 }}
            />
            <Typography variant="caption" color="text.secondary" sx={{ mb: 2, display: 'block' }}>
              Rounds the corners of cards (12px recommended for playing cards)
            </Typography>
          </Box>
          
          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" gutterBottom>
              Extend Corners: {config.extendCorners}px
            </Typography>
            <Slider
              value={config.extendCorners}
              onChange={(_, value) => handleChange('extendCorners', value)}
              min={0}
              max={50}
              step={1}
              marks={[
                { value: 0, label: '0' },
                { value: 10, label: '10' },
                { value: 25, label: '25' },
                { value: 50, label: '50' }
              ]}
              sx={{ mb: 2 }}
            />
          </Box>

          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            <TextField
              label="PPI (Pixels Per Inch)"
              type="number"
              value={config.ppi}
              onChange={(e) => handleChange('ppi', parseInt(e.target.value) || 300)}
              size="small"
              inputProps={{ min: 72, max: 600, step: 1 }}
              sx={{ width: 150 }}
            />

            <TextField
              label="Quality"
              type="number"
              value={config.quality}
              onChange={(e) => handleChange('quality', parseInt(e.target.value) || 75)}
              size="small"
              inputProps={{ min: 1, max: 100, step: 1 }}
              sx={{ width: 100 }}
            />
          </Box>
        </Box>

        {/* Skip Cards */}
        {config.skipCards.length > 0 && (
          <Box>
            <Typography variant="subtitle2" gutterBottom>
              Skip Cards
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {config.skipCards.map((cardIndex) => (
                <Chip
                  key={cardIndex}
                  label={`Card ${cardIndex}`}
                  onDelete={() => {
                    handleChange('skipCards', config.skipCards.filter(i => i !== cardIndex));
                  }}
                  size="small"
                />
              ))}
            </Box>
          </Box>
        )}
      </Box>
    </Paper>
  );
};