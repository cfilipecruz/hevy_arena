import {journal,type Snapshot} from '../src/journal'
import {privateCatalog} from './privateMedals'
import {illustrationURI} from './earnedArt'
import en from './earned-en.json'
import pt from './earned-pt-PT.json'
import es from './earned-es.json'
import fr from './earned-fr.json'
import de from './earned-de.json'

export function earnedLabels(language:unknown):Record<string,string>{
  return language==='de'?de:language==='es'?es:language==='fr'?fr:
    language==='pt-PT'||language==='pt-BR'?pt:en
}

export function confirmed(data:Snapshot){
  const earned=journal(data).earned.filter(a=>privateCatalog.some(([id])=>a.id===id))
  const copy=(labels:Record<string,string>)=>Object.fromEntries(earned.flatMap(a=>
    [a.motif,a.motif+'Info',a.motif+'Quip'].map(k=>[k,labels[k]])))
  return {
    earned,
    art:Object.fromEntries(earned.map(a=>[a.motif,illustrationURI(a.motif)])),
    en:copy(en),'pt-PT':copy(pt),es:copy(es),fr:copy(fr),de:copy(de)
  }
}
