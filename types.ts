export enum AppMode {
  GENERATE = 'GENERATE',
  STYLE = 'STYLE',
}

export enum AspectRatio {
  SQUARE = '1:1',
  PORTRAIT = '3:4',
  LANDSCAPE = '4:3',
  WIDE = '16:9',
  TALL = '9:16',
}

export enum ImageResolution {
  RES_1K = '1K',
  RES_2K = '2K',
  RES_4K = '4K',
}

export enum ModelType {
  FLASH = 'gemini-2.5-flash-image',
  PRO = 'gemini-3.1-flash-image-preview',
}

export interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  timestamp: number;
  mode: AppMode;
}

export interface GenerationConfig {
  prompt: string;
  aspectRatio: AspectRatio;
  resolution: ImageResolution;
  model: ModelType;
  baseImage?: string | null; // Base64 string for styling mode
  baseImageMimeType?: string;
}

export interface ApiError {
  message: string;
  code?: string;
}

// Fix: Augment the existing AIStudio interface to include required methods, avoiding conflict with window.aistudio redeclaration.
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
}
