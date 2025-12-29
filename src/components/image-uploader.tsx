
'use client';

import { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';
import Image from 'next/image';

interface ImageUploaderProps {
  onImageUpload: (dataUrl: string) => void;
}

export default function ImageUploader({ onImageUpload }: ImageUploaderProps) {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const dataUrl = reader.result as string;
        setImagePreview(dataUrl);
        onImageUpload(dataUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div>
      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
      />
      <div
        className={cn(
          'relative w-full aspect-video bg-muted rounded-lg border-2 border-dashed flex flex-col justify-center items-center transition-colors border-border'
        )}
      >
        {imagePreview ? (
          <Image src={imagePreview} alt="Preview" layout="fill" objectFit="cover" className="rounded-lg" />
        ) : (
          <div className="text-center text-muted-foreground p-4">
            <Camera className="mx-auto h-12 w-12 mb-2" />
            <p className="font-semibold">Subí tu foto de perfil</p>
            <p className="text-xs">Debe ser una foto clara de tu rostro.</p>
          </div>
        )}
      </div>
      <Button onClick={handleButtonClick} variant="outline" className="w-full mt-2">
        {imagePreview ? 'Cambiar Foto' : 'Seleccionar Foto'}
      </Button>
    </div>
  );
}
