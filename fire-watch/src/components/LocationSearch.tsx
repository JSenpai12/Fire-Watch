import { useEffect, useRef, useState } from "react";

interface GeocodeResult {
  display_name: string;
  lat: string;
  lon: string;
}

const SEARCH_DEBOUNCE_MS = 400;

interface LocationSearchProps {
  onSelectLocation: (lat: number, lon: number) => void;
}

export function LocationSearch({ onSelectLocation }: LocationSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    if (query.trim().length < 3) {
      setResults([]);
      setIsOpen(false);
      return;
    }

    if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(async () => {
      setIsLoading(true);
      try {
        // Nominatim — OpenStreetMap's free geocoder, no API key required.
        const params = new URLSearchParams({ format: "json", q: query, limit: "5" });
        const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`);
        if (!response.ok) throw new Error("Geocoding request failed");
        const data: GeocodeResult[] = await response.json();
        setResults(data);
        setIsOpen(data.length > 0);
      } catch {
        setResults([]);
        setIsOpen(false);
      } finally {
        setIsLoading(false);
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    };
  }, [query]);

  function handleSelect(result: GeocodeResult) {
    onSelectLocation(parseFloat(result.lat), parseFloat(result.lon));
    setQuery(result.display_name);
    setIsOpen(false);
  }

  return (
    <div className="fw-search">
      <input
        type="text"
        className="fw-search-input"
        placeholder="Search a place..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => results.length > 0 && setIsOpen(true)}
      />
      {isLoading && <span className="fw-search-spinner" />}
      {isOpen && (
        <ul className="fw-search-results">
          {results.map((result) => (
            <li key={`${result.lat}-${result.lon}`}>
              <button type="button" className="fw-search-result" onClick={() => handleSelect(result)}>
                {result.display_name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
