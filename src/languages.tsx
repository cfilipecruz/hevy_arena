import {languages} from './locale'
import en from './locales/en.json'
import pt from './locales/pt-PT.json'
import br from './locales/pt-BR.json'
import es from './locales/es.json'
import fr from './locales/fr.json'
import de from './locales/de.json'

export const resources={
  en:{translation:en},'pt-PT':{translation:pt},'pt-BR':{translation:{...pt,...br}},
  es:{translation:es},fr:{translation:fr},de:{translation:de}
}
const names=['English','Português (Portugal)','Português (Brasil)','Español','Français','Deutsch']
export function Languages({short=false}:{short?:boolean}){
  return languages.map((lang,i)=><option value={lang} key={lang} lang={lang}>
    {short?lang.toUpperCase():names[i]}
  </option>)
}
