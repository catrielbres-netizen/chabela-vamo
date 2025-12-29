'use client';

import React, { useEffect, useRef, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { MapPin } from 'lucide-react';

interface GooglePlacesAutocompleteProps {
  onSelect: (address: string) => void;
  value: string;
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
  autoFocus?: boolean;
}

const GooglePlacesAutocomplete: React.FC<GooglePlacesAutocompleteProps> = ({
  onSelect,
  value,
  onChange,
  className,
  placeholder,
  autoFocus
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  
  const initAutocomplete = useCallback(() => {
    if (inputRef.current && !autocompleteRef.current) {
        const autocomplete = new google.maps.places.Autocomplete(
            inputRef.current,
            {
                types: ["geocode", "establishment"],
                componentRestrictions: { country: "ar" },
                fields: ["formatted_address"]
            }
        );
        autocompleteRef.current = autocomplete;

        autocomplete.addListener("place_changed", () => {
            const place = autocomplete.getPlace();
            if (place.formatted_address) {
                onSelect(place.formatted_address);
            }
        });
    }
  }, [onSelect]);
  
  useEffect(() => {
    // This function checks if the Google Maps script is loaded and initializes the autocomplete.
    // It will retry every 200ms until the script is available.
    const tryInit = () => {
        if (typeof window.google !== 'undefined' && typeof window.google.maps !== 'undefined' && typeof window.google.maps.places !== 'undefined') {
            initAutocomplete();
            return true; // Indicates success
        }
        return false; // Indicates failure
    };

    if (tryInit()) {
        return; // Already loaded
    }

    const intervalId = setInterval(() => {
        if (tryInit()) {
            clearInterval(intervalId);
        }
    }, 200); // Check every 200ms

    return () => clearInterval(intervalId);
  }, [initAutocomplete]);

  return (
    <div className="relative w-full">
        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-primary" />
        <Input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={className}
            placeholder={placeholder}
            autoFocus={autoFocus}
        />
    </div>
  );
};

export default GooglePlacesAutocomplete;
