"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2 } from "lucide-react";
import { formatRupiah } from "@/lib/format";

interface Suggestion {
  id: string;
  name: string;
  slug: string;
  category: string;
  price: number;
  unit: string;
}

export function SearchBar({ defaultValue = "" }: { defaultValue?: string }) {
  const router = useRouter();
  const [query, setQuery] = React.useState(defaultValue);
  const [suggestions, setSuggestions] = React.useState<Suggestion[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [isOpen, setIsOpen] = React.useState(false);
  const wrapperRef = React.useRef<HTMLDivElement>(null);

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    if (val.trim().length < 2) {
      setSuggestions([]);
      setLoading(false);
      setIsOpen(false);
    }
  };

  React.useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search/suggest?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data.suggestions || []);
          setIsOpen(true);
        }
      } catch {
        setSuggestions([]);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsOpen(false);
    router.push(query.trim() ? `/produk?q=${encodeURIComponent(query.trim())}` : "/produk");
  };

  const handleSelectSuggestion = (slug: string) => {
    setIsOpen(false);
    router.push(`/produk/${slug}`);
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      <form onSubmit={handleSubmit} className="relative flex items-center">
        <label htmlFor="search-input" className="sr-only">
          Cari sayur, buah, bumbu dapur
        </label>
        <div className="absolute left-3 text-muted pointer-events-none">
          {loading ? (
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
          ) : (
            <Search className="w-5 h-5" />
          )}
        </div>
        <input
          id="search-input"
          type="text"
          value={query}
          onChange={handleQueryChange}
          onFocus={() => { if (suggestions.length > 0) setIsOpen(true); }}
          placeholder="Cari sayur, buah, atau bumbu dapur..."
          className="w-full h-11 pl-10 pr-4 bg-surface text-fg text-body rounded-[10px] border border-line focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-colors duration-150 placeholder:text-muted"
        />
      </form>

      {isOpen && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-1.5 bg-surface border border-line rounded-xl shadow-md overflow-hidden z-50">
          <div className="p-2 border-b border-line bg-bg text-caption text-muted font-medium">
            Saran Pencarian
          </div>
          <ul className="divide-y divide-line max-h-72 overflow-y-auto">
            {suggestions.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleSelectSuggestion(item.slug)}
                  className="w-full px-3 py-2.5 text-left flex items-center justify-between hover:bg-bg transition-colors duration-150"
                >
                  <div>
                    <span className="text-body font-medium text-fg block">{item.name}</span>
                    <span className="text-caption text-muted">{item.category}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-caption font-semibold text-primary block">
                      {formatRupiah(item.price)}
                    </span>
                    <span className="text-[11px] text-muted">per {item.unit}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
          <div className="p-2 bg-bg border-t border-line text-center">
            <button
              type="button"
              onClick={handleSubmit}
              className="text-caption font-medium text-primary hover:underline"
            >
              Lihat semua hasil untuk &ldquo;{query}&rdquo;
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
