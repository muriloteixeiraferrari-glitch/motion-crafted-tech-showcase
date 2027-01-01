import { Globe2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem } from '@/components/ui/dropdown-menu';
import { useLanguage } from './LanguageProvider';
import { parseLanguage } from '@/lib/translations';
export function LanguageSwitcher() {
 const {language,setLanguage}=useLanguage();
 return <DropdownMenu><span className="relative inline-flex shrink-0"><DropdownMenuTrigger asChild>
 <button type="button" aria-label="Escolher idioma / Choose language / Elegir idioma" title="Português · English · Español" className="product-glass-control relative flex size-10 shrink-0 items-center justify-center rounded-full transition duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transform-none"><Globe2 size={18} strokeWidth={1.5} aria-hidden /></button>
 </DropdownMenuTrigger><span className="pointer-events-none absolute -bottom-1 -right-1 rounded-full border border-border bg-background px-1 text-[8px] font-semibold text-primary" aria-hidden>{language.toUpperCase()}</span></span><DropdownMenuContent align="end" sideOffset={12} className="w-44 rounded-2xl border-border bg-card/95 p-2 text-foreground shadow-xl backdrop-blur-xl motion-reduce:animate-none"><DropdownMenuLabel className="px-2 pb-2 text-[10px] uppercase tracking-widest text-muted-foreground">Language · Idioma</DropdownMenuLabel><DropdownMenuRadioGroup value={language} onValueChange={value=>setLanguage(parseLanguage(value))}><DropdownMenuRadioItem value="pt" className="rounded-xl py-2.5">Português</DropdownMenuRadioItem><DropdownMenuRadioItem value="en" className="rounded-xl py-2.5">English</DropdownMenuRadioItem><DropdownMenuRadioItem value="es" className="rounded-xl py-2.5">Español</DropdownMenuRadioItem></DropdownMenuRadioGroup></DropdownMenuContent></DropdownMenu>;
}
