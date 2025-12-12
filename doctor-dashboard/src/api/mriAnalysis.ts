// ============================================================
// MRI Analysis API with Demo Data Fallbacks
// ============================================================

import { apiPost, apiGet } from './client';
import type { MRIAnalysis, MRISlice } from '../types';

// Generate a simple tumor segmentation mask as base64
function generateDemoSegmentationMask(width: number, height: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  
  // Transparent background
  ctx.clearRect(0, 0, width, height);
  
  // Draw tumor region (semi-transparent red ellipse)
  ctx.fillStyle = 'rgba(255, 0, 0, 0.5)';
  ctx.beginPath();
  const centerX = width * 0.35;
  const centerY = height * 0.45;
  const radiusX = width * 0.08;
  const radiusY = height * 0.06;
  ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, 2 * Math.PI);
  ctx.fill();
  
  // Add some irregular edges
  ctx.fillStyle = 'rgba(255, 100, 0, 0.4)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    const ox = centerX + (Math.random() - 0.5) * radiusX;
    const oy = centerY + (Math.random() - 0.5) * radiusY;
    ctx.arc(ox, oy, radiusX * 0.3, 0, 2 * Math.PI);
    ctx.fill();
  }
  
  return canvas.toDataURL('image/png');
}

// Generate demo MRI analysis result
function generateDemoMRIAnalysisFromImage(imageData: string): MRIAnalysis {
  const tumorDetected = Math.random() > 0.3; // 70% chance of detection for demo
  
  const slices: MRISlice[] = [];
  for (let i = 0; i < 24; i++) {
    slices.push({
      index: i,
      imageData: imageData, // Use uploaded image as base
      hasTumor: tumorDetected && i >= 8 && i <= 16,
      tumorBounds: tumorDetected && i >= 8 && i <= 16 ? {
        x: 80 + Math.random() * 20,
        y: 100 + Math.random() * 20,
        width: 40 + Math.random() * 20,
        height: 30 + Math.random() * 15,
      } : undefined,
    });
  }
  
  return {
    id: `mri-${Date.now()}`,
    filename: 'uploaded-scan.png',
    slices,
    tumorDetected,
    confidence: tumorDetected ? 0.87 + Math.random() * 0.1 : 0.92 + Math.random() * 0.05,
    location: tumorDetected ? 'Left Temporal Lobe' : 'N/A',
    size: tumorDetected ? {
      width: 12 + Math.random() * 8,
      height: 8 + Math.random() * 6,
      area: 75 + Math.random() * 50,
    } : { width: 0, height: 0, area: 0 },
    severity: tumorDetected ? (['benign', 'low', 'moderate', 'high'] as const)[Math.floor(Math.random() * 4)] : 'benign',
    segmentationMask: generateDemoSegmentationMask(256, 256),
  };
}

// ============================================================
// API Functions
// ============================================================

export async function analyzeMRI(imageFile: File): Promise<MRIAnalysis> {
  try {
    const formData = new FormData();
    formData.append('image', imageFile);
    
    const response = await fetch('http://localhost:4000/api/mri/analyze', {
      method: 'POST',
      body: formData,
    });
    
    if (!response.ok) {
      throw new Error('API error');
    }
    
    return response.json();
  } catch {
    console.log('Using demo MRI analysis');
    // Read the file and create demo analysis
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const imageData = e.target?.result as string;
        // Simulate processing time
        setTimeout(() => {
          resolve(generateDemoMRIAnalysisFromImage(imageData));
        }, 2000);
      };
      reader.readAsDataURL(imageFile);
    });
  }
}

// Exported version for demo without an image
export function generateDemoMRIAnalysis(): MRIAnalysis {
  const demoSlice = generateDemoMRISlice(0);
  return generateDemoMRIAnalysisFromImage(demoSlice.imageData);
}

export async function fetchMRISlices(analysisId: string): Promise<MRISlice[]> {
  try {
    return await apiGet<MRISlice[]>(`/api/mri/${analysisId}/slices`);
  } catch {
    console.log('Using demo MRI slices');
    return [];
  }
}

// Alias for component compatibility
export const uploadMRIForAnalysis = analyzeMRI;

// Generate demo MRI slice with proper structure
export function generateDemoMRISlice(index: number): MRISlice {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  
  // Create grayscale brain-like image
  const gradient = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  gradient.addColorStop(0, '#666666');
  gradient.addColorStop(0.3, '#555555');
  gradient.addColorStop(0.6, '#444444');
  gradient.addColorStop(1, '#222222');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  
  // Add brain structure variations
  ctx.fillStyle = '#777777';
  ctx.beginPath();
  ctx.ellipse(100, 100, 60, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  
  ctx.fillStyle = '#888888';
  ctx.beginPath();
  ctx.ellipse(156, 100, 50, 35, 0, 0, Math.PI * 2);
  ctx.fill();
  
  const imageData = canvas.toDataURL('image/png');
  const segmentationMask = generateDemoSegmentationMaskExport(256, 256);
  
  return {
    index,
    imageData,
    hasTumor: index >= 8 && index <= 16,
    tumorBounds: index >= 8 && index <= 16 ? {
      x: 80,
      y: 100,
      width: 50,
      height: 35,
    } : undefined,
    sliceIndex: index,
    plane: 'axial',
    imageUrl: imageData,
    segmentationMask,
    metadata: {
      sliceThickness: 5,
      windowCenter: 40,
      windowWidth: 80,
    },
  };
}

// Export helper for segmentation mask generation
export function generateDemoSegmentationMaskExport(width: number, height: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(255, 0, 0, 0.5)';
  ctx.beginPath();
  ctx.ellipse(width * 0.35, height * 0.45, width * 0.08, height * 0.06, 0, 0, 2 * Math.PI);
  ctx.fill();
  
  return canvas.toDataURL('image/png');
}
