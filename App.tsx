import React, { useState, useEffect, useRef } from 'react';
import Header from './components/Header';
import Button from './components/Button';
import ImageInput from './components/ImageInput';
import GeneratedImage from './components/GeneratedImage';
import { AppMode, AspectRatio, ImageResolution, ModelType, GeneratedImage as GeneratedImageType } from './types';
import { ICONS, SAMPLE_PROMPTS, STYLE_PRESETS } from './constants';
import { generateImageContent } from './services/geminiService';
import { loadGalleryHistory, saveGalleryItem, deleteGalleryItem } from './services/storageService';

const App: React.FC = () => {
  // Auth State
  const [hasKey, setHasKey] = useState(false);
  const [isCheckingKey, setIsCheckingKey] = useState(true);

  // App State
  const [mode, setMode] = useState<AppMode>(AppMode.GENERATE);
  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<string | null>(null);
  
  // Configuration
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(AspectRatio.SQUARE);
  const [resolution, setResolution] = useState<ImageResolution>(ImageResolution.RES_1K);
  const [modelType, setModelType] = useState<ModelType>(ModelType.FLASH);
  
  // Image Input (for Styling)
  const [baseImage, setBaseImage] = useState<string | null>(null);
  const [baseImageMimeType, setBaseImageMimeType] = useState<string>('image/png');

  // State
  const [isLoading, setIsLoading] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImageType[]>([]);
  const generatedImagesRef = useRef<GeneratedImageType[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    generatedImagesRef.current = generatedImages;
  }, [generatedImages]);

  // Check for API Key on mount
  useEffect(() => {
    const checkKey = async () => {
      try {
        if (window.aistudio?.hasSelectedApiKey) {
          const has = await window.aistudio.hasSelectedApiKey();
          setHasKey(has);
        } else {
          // If running outside the specific environment, assume key might be present via env
          // or allow access to let it fail gracefully if missing.
          setHasKey(true);
        }
      } catch (e) {
        console.error("Error checking API key status:", e);
        setHasKey(false);
      } finally {
        setIsCheckingKey(false);
      }
    };
    checkKey();
  }, []);

  // Load gallery history from IndexedDB (migrating any legacy localStorage entry)
  useEffect(() => {
    let isMounted = true;
    loadGalleryHistory().then((items) => {
      if (isMounted) {
        setGeneratedImages(items);
      }
    }).catch((e) => {
      console.error("Failed to load history", e);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleConnect = async () => {
    if (window.aistudio?.openSelectKey) {
      try {
        await window.aistudio.openSelectKey();
        setHasKey(true);
      } catch (e) {
        console.error("Failed to select key:", e);
      }
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError("Please enter a text prompt describing what you want to create.");
      return;
    }
    
    if (mode === AppMode.STYLE && !baseImage) {
      setError("Please upload a reference image to style.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Enhance prompt with style if selected
      let finalPrompt = prompt;
      if (selectedStyle) {
        finalPrompt = `${prompt}, in ${selectedStyle} style, high quality, detailed`;
      }
      
      // If in style mode, make sure the prompt instructs the model to use the image
      if (mode === AppMode.STYLE) {
         finalPrompt = `Transform the input image based on this description: ${finalPrompt}`;
      }

      const imageUrl = await generateImageContent({
        prompt: finalPrompt,
        aspectRatio,
        resolution,
        model: modelType,
        baseImage: mode === AppMode.STYLE ? baseImage : null,
        baseImageMimeType: mode === AppMode.STYLE ? baseImageMimeType : undefined
      });

      const newImage: GeneratedImageType = {
        id: Date.now().toString(),
        url: imageUrl,
        prompt: finalPrompt,
        timestamp: Date.now(),
        mode
      };

      const updatedImages = [newImage, ...generatedImagesRef.current];
      generatedImagesRef.current = updatedImages;
      setGeneratedImages(updatedImages);

      const saved = await saveGalleryItem(newImage, updatedImages);
      if (!saved) {
        setError("Image generated, but browser storage is full so it could not be saved permanently.");
      }
    } catch (err: any) {
      const message = err.message || "Something went wrong during generation.";
      if (message.includes("Requested entity was not found")) {
        // Handle race condition/expired key
        setError("Session expired or invalid project. Please reconnect.");
        setHasKey(false);
        // Prompt user to select key again (will happen via the rendered Connect screen)
        if (window.aistudio?.openSelectKey) {
          window.aistudio.openSelectKey().then(() => setHasKey(true)).catch(() => {});
        }
      } else {
        setError(message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handlePromptSelect = (text: string) => {
    setPrompt(text);
  };

  const handleDeleteImage = (id: string) => {
    const remaining = generatedImagesRef.current.filter(img => img.id !== id);
    generatedImagesRef.current = remaining;
    setGeneratedImages(remaining);
    deleteGalleryItem(id, remaining).catch((e) => {
      console.error("Failed to delete image from storage", e);
    });
  };

  // Render Loading Screen
  if (isCheckingKey) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
          <p className="text-slate-400 text-sm">Initializing...</p>
        </div>
      </div>
    );
  }

  // Render Connect Screen
  if (!hasKey) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-800 rounded-2xl p-8 border border-slate-700 shadow-2xl text-center">
          <div className="bg-gradient-to-br from-amber-400 to-cyan-500 w-16 h-16 rounded-xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-cyan-500/20">
            <ICONS.Palette className="h-8 w-8 text-black" />
          </div>
          <h1 className="text-2xl font-display font-bold text-white mb-2">Welcome to Aetheris Mini Studio</h1>
          <p className="text-slate-400 mb-8 leading-relaxed">
            To generate high-quality images with Google's Gemini Pro Vision models, please connect your Google Cloud project with a valid API key.
          </p>
          
          <Button onClick={handleConnect} className="w-full py-3 mb-6 text-lg">
            Connect API Key
          </Button>
          
          <div className="text-xs text-slate-500 border-t border-slate-700 pt-4">
            <p>A paid API key is required for image generation models.</p>
            <a 
              href="https://ai.google.dev/gemini-api/docs/billing" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-cyan-400 hover:text-cyan-300 hover:underline mt-1 inline-block"
            >
              View Billing Information
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 pb-20">
      <Header currentMode={mode} onModeChange={setMode} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Error Banner */}
        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/50 rounded-lg flex items-center justify-between text-red-200">
            <span className="flex items-center">
              <span className="w-2 h-2 bg-red-400 rounded-full mr-2"></span>
              {error}
            </span>
            <button onClick={() => setError(null)} className="hover:bg-red-500/20 p-1 rounded"><ICONS.Close className="w-5 h-5" /></button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Controls */}
          <div className="lg:col-span-4 space-y-6">
            
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6 backdrop-blur-sm sticky top-24">
              <div className="space-y-6">
                
                {/* Mode Specific Input */}
                {mode === AppMode.STYLE && (
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center">
                      <ICONS.Image className="w-4 h-4 mr-2 text-cyan-400" />
                      Reference Image
                    </label>
                    <ImageInput 
                      onImageSelect={(base64, mime) => {
                        setBaseImage(base64);
                        setBaseImageMimeType(mime);
                      }}
                      selectedImage={baseImage}
                      onClear={() => setBaseImage(null)}
                    />
                  </div>
                )}

                {/* Text Prompt */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2 flex items-center">
                    <ICONS.Sparkles className="w-4 h-4 mr-2 text-cyan-400" />
                    {mode === AppMode.STYLE ? 'Styling Instruction' : 'Creative Prompt'}
                  </label>
                  <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={mode === AppMode.STYLE ? "E.g., Turn this into a pencil sketch..." : "E.g., A cyberpunk astronaut in a neon city..."}
                    className="w-full h-32 bg-slate-900 border border-slate-700 rounded-xl p-4 text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-amber-500 focus:border-transparent resize-none"
                  />
                  
                  {/* Random Prompt Chips */}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {SAMPLE_PROMPTS.slice(0, 3).map((p, i) => (
                      <button 
                        key={i}
                        onClick={() => handlePromptSelect(p)}
                        className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 px-3 py-1 rounded-full transition-colors truncate max-w-[200px]"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Style Presets */}
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">Style Preset</label>
                  <div className="grid grid-cols-2 gap-2">
                    {STYLE_PRESETS.map((style) => (
                      <button
                        key={style}
                        onClick={() => setSelectedStyle(selectedStyle === style ? null : style)}
                        className={`text-sm px-3 py-2 rounded-lg transition-all border ${
                          selectedStyle === style
                            ? 'bg-amber-600/20 border-amber-500 text-amber-400'
                            : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700 hover:text-white'
                        }`}
                      >
                        {style}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Settings Accordion (Simplified as open for now) */}
                <div className="border-t border-slate-700 pt-6 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Model Configuration</label>
                    <div className="flex bg-slate-900 p-1 rounded-lg">
                      <button 
                        onClick={() => setModelType(ModelType.FLASH)}
                        className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${modelType === ModelType.FLASH ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-300'}`}
                      >
                        Flash (Fast)
                      </button>
                      <button 
                        onClick={() => setModelType(ModelType.PRO)}
                        className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${modelType === ModelType.PRO ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-300'}`}
                      >
                        Pro (High Res)
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-slate-400 mb-1">Aspect Ratio</label>
                      <select 
                        value={aspectRatio}
                        onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                        className="w-full bg-slate-900 border border-slate-700 text-slate-300 text-sm rounded-lg p-2.5"
                      >
                        <option value={AspectRatio.SQUARE}>Square (1:1)</option>
                        <option value={AspectRatio.WIDE}>Wide (16:9)</option>
                        <option value={AspectRatio.PORTRAIT}>Portrait (3:4)</option>
                        <option value={AspectRatio.LANDSCAPE}>Landscape (4:3)</option>
                        <option value={AspectRatio.TALL}>Tall (9:16)</option>
                      </select>
                    </div>
                    {modelType === ModelType.PRO && (
                      <div>
                        <label className="block text-xs text-slate-400 mb-1">Resolution</label>
                        <select 
                          value={resolution}
                          onChange={(e) => setResolution(e.target.value as ImageResolution)}
                          className="w-full bg-slate-900 border border-slate-700 text-slate-300 text-sm rounded-lg p-2.5"
                        >
                          <option value={ImageResolution.RES_1K}>1K</option>
                          <option value={ImageResolution.RES_2K}>2K</option>
                          <option value={ImageResolution.RES_4K}>4K</option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                <Button 
                  onClick={handleGenerate} 
                  isLoading={isLoading} 
                  className="w-full py-4 text-lg shadow-xl shadow-amber-900/20"
                >
                  {isLoading ? 'Dreaming...' : 'Generate Art'}
                </Button>

              </div>
            </div>
          </div>

          {/* Right Column: Gallery */}
          <div className="lg:col-span-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-display font-bold text-white flex items-center">
                <ICONS.History className="w-6 h-6 mr-2 text-cyan-400" />
                Gallery
              </h2>
              <span className="text-slate-500 text-sm">{generatedImages.length} creations</span>
            </div>

            {generatedImages.length === 0 ? (
              <div className="border-2 border-dashed border-slate-800 rounded-2xl h-96 flex flex-col items-center justify-center text-slate-500 bg-slate-800/30">
                <ICONS.Palette className="w-16 h-16 mb-4 opacity-20" />
                <p className="text-lg font-medium">Your gallery is empty</p>
                <p className="text-sm opacity-60">Start creating to fill this space with magic.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                 {/* Most recent first */}
                {generatedImages.map((img) => (
                  <GeneratedImage 
                    key={img.id} 
                    image={img} 
                    onDelete={handleDeleteImage} 
                  />
                ))}
              </div>
            )}
          </div>

        </div>
      </main>
    </div>
  );
};

export default App;