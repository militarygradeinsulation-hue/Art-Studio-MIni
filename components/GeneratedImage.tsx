import React, { useState } from 'react';
import { ICONS } from '../constants';
import { GeneratedImage as GeneratedImageType } from '../types';

interface GeneratedImageProps {
  image: GeneratedImageType;
  onDelete: (id: string) => void;
}

const GeneratedImage: React.FC<GeneratedImageProps> = ({ image, onDelete }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [showFull, setShowFull] = useState(false);

  const downloadImage = () => {
    const link = document.createElement('a');
    link.href = image.url;
    link.download = `stylizer-${image.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <div 
        className="relative group rounded-xl overflow-hidden bg-slate-800 shadow-xl border border-slate-700 aspect-square"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <img 
          src={image.url} 
          alt={image.prompt} 
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" 
        />
        
        <div className={`absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4`}>
          <p className="text-white text-sm line-clamp-2 mb-3 font-medium text-shadow-sm">
            {image.prompt}
          </p>
          <div className="flex space-x-2">
            <button 
              onClick={() => setShowFull(true)}
              className="p-2 bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-lg text-white transition-colors"
              title="View Fullscreen"
            >
              <ICONS.Maximize className="w-4 h-4" />
            </button>
            <button 
              onClick={downloadImage}
              className="p-2 bg-amber-600 hover:bg-amber-700 rounded-lg text-white transition-colors shadow-lg shadow-amber-500/30"
              title="Download"
            >
              <ICONS.Download className="w-4 h-4" />
            </button>
            <button 
              onClick={() => onDelete(image.id)}
              className="p-2 bg-red-600/80 hover:bg-red-700 rounded-lg text-white transition-colors ml-auto"
              title="Delete"
            >
              <ICONS.Trash className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Fullscreen Modal */}
      {showFull && (
        <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4">
          <button 
            onClick={() => setShowFull(false)}
            className="absolute top-4 right-4 text-slate-400 hover:text-white p-2 rounded-full hover:bg-white/10"
          >
            <ICONS.Close className="w-8 h-8" />
          </button>
          <div className="max-w-7xl max-h-screen relative">
            <img 
              src={image.url} 
              alt={image.prompt} 
              className="max-h-[90vh] max-w-full rounded-lg shadow-2xl" 
            />
            <div className="mt-4 text-center">
               <p className="text-slate-300 mb-2">{image.prompt}</p>
               <button 
                 onClick={downloadImage} 
                 className="inline-flex items-center px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-full font-medium"
                >
                 <ICONS.Download className="w-4 h-4 mr-2" /> Download High Res
               </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default GeneratedImage;