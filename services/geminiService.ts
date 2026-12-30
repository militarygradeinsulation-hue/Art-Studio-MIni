import { GoogleGenAI } from "@google/genai";
import { GenerationConfig, ModelType } from "../types";

export const generateImageContent = async (
  config: GenerationConfig
): Promise<string> => {
  // Use the API key from the environment which is injected after selection
  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
  
  if (!apiKey || apiKey === 'PLACEHOLDER_API_KEY') {
    throw new Error("API Key is missing or invalid. Please connect your Google account via the 'Connect API Key' button.");
  }

  // Initialize client per request to ensure the latest key is used
  const ai = new GoogleGenAI({ apiKey });

  try {
    const isPro = config.model === ModelType.PRO;
    
    // Construct the payload parts
    const parts: any[] = [];
    
    // If we have a base image (Style Mode), add it to parts
    if (config.baseImage && config.baseImageMimeType) {
      // Remove header if present (e.g., "data:image/png;base64,")
      const base64Data = config.baseImage.split(',')[1] || config.baseImage;
      
      parts.push({
        inlineData: {
          data: base64Data,
          mimeType: config.baseImageMimeType,
        },
      });
    }

    // Add the text prompt
    parts.push({
      text: config.prompt,
    });

    const requestConfig: any = {
       imageConfig: {
         aspectRatio: config.aspectRatio,
       }
    };

    // Only add resolution if using Pro model
    if (isPro) {
      requestConfig.imageConfig.imageSize = config.resolution;
    }

    const response = await ai.models.generateContent({
      model: config.model,
      contents: {
        parts: parts,
      },
      config: requestConfig
    });

    // Parse response for image
    const candidates = response.candidates;
    if (!candidates || candidates.length === 0) {
      throw new Error("No candidates returned from Gemini.");
    }

    const content = candidates[0].content;
    const responseParts = content?.parts || [];

    for (const part of responseParts) {
      if (part.inlineData && part.inlineData.data) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    // Fallback if no image found in standard location
    throw new Error("No image data found in response.");

  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "Failed to generate image.");
  }
};

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};
