import React from 'react';

interface LoaderProps {
  status?: string;
}

const Loader: React.FC<LoaderProps> = ({ status }) => {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-8 transition-all duration-1000 ease-in-out">
      {/* Pulsing Glow Effect */}
      <div className="relative flex items-center justify-center mb-12">
        <div className="absolute w-48 h-48 bg-gold-400 rounded-full opacity-20 animate-ping"></div>
        <div className="absolute w-40 h-40 bg-indigo-700 rounded-full opacity-40 animate-pulse"></div>
        <div className="w-32 h-32 bg-indigo-800 rounded-full flex items-center justify-center shadow-2xl relative z-10 border-4 border-gold-400/30">
           <div className="w-4 h-4 bg-gold-400 rounded-full animate-bounce"></div>
        </div>
      </div>
      
      <p className="text-3xl md:text-5xl font-semibold text-white text-center leading-relaxed tracking-wide animate-pulse transition-opacity duration-500">
        {status || "Analyzing Medicine..."}
      </p>
    </div>
  );
};

export default Loader;