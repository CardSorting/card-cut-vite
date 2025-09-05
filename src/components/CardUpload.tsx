import React, { useState, useCallback } from 'react';
import {
  Box,
  Paper,
  Typography,
  Card,
  CardMedia,
  CardActions,
  IconButton,
  Chip
} from '@mui/material';
import { Delete as DeleteIcon, CloudUpload as UploadIcon } from '@mui/icons-material';
import { CardImage } from '../types/CardTypes';

interface CardUploadProps {
  title: string;
  images: CardImage[];
  onImagesChange: (images: CardImage[]) => void;
  isFront: boolean;
}

export const CardUpload: React.FC<CardUploadProps> = ({
  title,
  images,
  onImagesChange,
  isFront
}) => {
  const [dragActive, setDragActive] = useState(false);

  const handleFiles = useCallback((fileList: FileList | null) => {
    if (!fileList) return;

    const validFiles = Array.from(fileList).filter(file =>
      file.type.startsWith('image/')
    );

    const newImages: CardImage[] = validFiles.map((file, index) => ({
      id: `${Date.now()}-${index}`,
      file,
      preview: URL.createObjectURL(file),
      isFront
    }));

    onImagesChange([...images, ...newImages]);
  }, [images, isFront, onImagesChange]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  }, [handleFiles]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
  }, [handleFiles]);

  const removeImage = useCallback((id: string) => {
    const imageToRemove = images.find(img => img.id === id);
    if (imageToRemove) {
      URL.revokeObjectURL(imageToRemove.preview);
    }
    onImagesChange(images.filter(img => img.id !== id));
  }, [images, onImagesChange]);

  return (
    <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
      <Typography variant="h6" gutterBottom>
        {title}
      </Typography>
      
      <Box
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        sx={{
          border: 2,
          borderStyle: 'dashed',
          borderColor: dragActive ? 'primary.main' : 'grey.300',
          borderRadius: 2,
          p: 4,
          textAlign: 'center',
          bgcolor: dragActive ? 'primary.light' : 'grey.50',
          transition: 'all 0.3s ease',
          cursor: 'pointer',
          mb: 2,
          '&:hover': {
            borderColor: 'primary.main',
            bgcolor: 'primary.light'
          }
        }}
        onClick={() => document.getElementById(`file-input-${isFront ? 'front' : 'back'}`)?.click()}
      >
        <UploadIcon sx={{ fontSize: 48, color: 'grey.500', mb: 1 }} />
        <Typography variant="body1" gutterBottom>
          Drop images here or click to browse
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Supports JPG, PNG, and other image formats
        </Typography>
        <input
          id={`file-input-${isFront ? 'front' : 'back'}`}
          type="file"
          multiple
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleFileInput}
        />
      </Box>

      {images.length > 0 && (
        <Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="subtitle2">
              {images.length} image{images.length !== 1 ? 's' : ''} uploaded
            </Typography>
            <Chip 
              label={`${images.length} cards`} 
              size="small" 
              color="primary" 
            />
          </Box>
          
          <Box 
            sx={{ 
              display: 'grid', 
              gridTemplateColumns: {
                xs: 'repeat(2, 1fr)',
                sm: 'repeat(3, 1fr)',
                md: 'repeat(4, 1fr)',
                lg: 'repeat(6, 1fr)'
              },
              gap: 2
            }}
          >
            {images.map((image) => (
              <Card key={image.id} sx={{ height: '100%' }}>
                <CardMedia
                  component="img"
                  height="120"
                  image={image.preview}
                  alt={image.file.name}
                  sx={{ objectFit: 'cover' }}
                />
                <CardActions sx={{ justifyContent: 'space-between', px: 1, py: 0.5 }}>
                  <Typography 
                    variant="caption" 
                    sx={{ 
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      maxWidth: '80%'
                    }}
                  >
                    {image.file.name}
                  </Typography>
                  <IconButton 
                    size="small" 
                    color="error"
                    onClick={() => removeImage(image.id)}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </CardActions>
              </Card>
            ))}
          </Box>
        </Box>
      )}
    </Paper>
  );
};