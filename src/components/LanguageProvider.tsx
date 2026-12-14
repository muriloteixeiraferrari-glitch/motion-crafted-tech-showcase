import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useNavigate, useSearch, useRouterState } from '@tanstack/react-router';
import { parseLanguage, translate, type Language } from '@/lib/translations';
type LanguageContext = { language: Language; setLanguage: (language: Language) => void; t: (text: string) => string };
const Context = createContext<LanguageContext>({language:'pt',setLanguage:()=>{},t:(text)=>text});
export function LanguageProvider({children}:{children:ReactNode}) {
 const search=useSearch({from:'__root__'});
 const language=parseLanguage(search.lang);
 const navigate=useNavigate();
 const pathname=useRouterState({select:state=>state.location.pathname});
 const value=useMemo(()=>({language,t:(text:string)=>translate(text,language),setLanguage:(next:Language)=>{void navigate({to:pathname === "/produtos/cabo-4-em-1" ? "/produtos/cabo-4-em-1" : "/",search:prev=>({...prev,lang:next}),replace:true,resetScroll:false});}}),[language,navigate,pathname]);
 return <Context.Provider value={value}>{children}</Context.Provider>;
}
export const useLanguage=()=>useContext(Context);
