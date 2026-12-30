import React, { useRef, useState } from 'react';
import { ICONS } from '../constants';
import Button from './Button';
import { fileToBase64 } from '../services/geminiService';

interface ImageInputProps {
  onImageSelect: (base64: string, mimeType: string) => void;
  selectedImage: string | null;
  onClear: () => void;
}

const ImageInput: React.FC<ImageInputProps> = ({ onImageSelect, selectedImage, onClear }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image file');
      return;
    }
    // Limit size if necessary (Gemini has limits, usually 4MB+ is fine for base64 but good to keep sane)
    if (file.size > 10 * 1024 * 1024) {
      alert('File size too large. Please keep under 10MB.');
      return;
    }

    try {
      const base64 = await fileToBase64(file);
      onImageSelect(base64, file.type);
    } catch (e) {
      console.error(e);
      alert('Failed to read file');
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  if (selectedImage) {
    return (
      <div className="relative group rounded-xl overflow-hidden border border-slate-700 bg-slate-800 aspect-[4/3] flex items-center justify-center">
        <img src={selectedImage} alt="Reference" className="w-full h-full object-contain" />
        <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <Button variant="danger" onClick={onClear} icon={<ICONS.Trash className="w-4 h-4" />}>
            Remove Image
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative border-2 border-dashed rounded-xl p-8 transition-colors flex flex-col items-center justify-center aspect-[4/3] cursor-pointer
        ${dragActive ? 'border-amber-500 bg-amber-500/10' : 'border-slate-700 hover:border-slate-500 hover:bg-slate-800/50'}`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept="image/png, image/jpeg, image/webp"
        onChange={handleChange}
      />
      <div className="bg-slate-800 p-4 rounded-full mb-4 group-hover:scale-110 transition-transform">
        <ICONS.Upload className="w-8 h-8 text-amber-400" />
      </div>
      <h3 className="text-lg font-display font-medium text-slate-200 mb-1">Upload Reference Image</h3>
      <p className="text-sm text-slate-400 text-center">
        Click to browse or drag & drop<br/>
        <span className="text-xs opacity-70">PNG, JPG, WEBP up to 10MB</span>
      </p>
    </div>
  );
};

export default ImageInput;