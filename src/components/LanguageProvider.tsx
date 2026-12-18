import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useNavigate, useSearch, useRouterState, useHydrated } from '@tanstack/react-router';
import { parseLanguage, translate, type Language } from '@/lib/translations';
type LanguageContext = { language: Language; setLanguage: (language: Language) => void; t: (text: string) => string };
const Context = createContext<LanguageContext>({language:'pt',setLanguage:()=>{},t:(text)=>text});
export function usePrerenderSafeLanguage(): Language {
 const search=useSearch({from:'__root__'});
 const pathname=useRouterState({select:state=>state.location.pathname});
 const hydrated=useHydrated();
 // The home is prerendered in Portuguese; match that HTML first, then apply ?lang after hydration.
 return pathname === "/" && !hydrated ? "pt" : parseLanguage(search.lang);
}
export function LanguageProvider({children}:{children:ReactNode}) {
 const language=usePrerenderSafeLanguage();
 const navigate=useNavigate();
 const pathname=useRouterState({select:state=>state.location.pathname});
 const value=useMemo(()=>({language,t:(text:string)=>translate(text,language),setLanguage:(next:Language)=>{void navigate({to:pathname === "/produtos/cabo-4-em-1" ? "/produtos/cabo-4-em-1" : "/",search:prev=>({...prev,lang:next}),replace:true,resetScroll:false});}}),[language,navigate,pathname]);
 return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useLanguage=()=>useContext(Context);
