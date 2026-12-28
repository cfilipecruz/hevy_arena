import {journal,type Snapshot} from '../src/journal'
import {privateCatalog} from './privateMedals'
import {illustrationURI} from './earnedArt'
import en from './earned-en.json'
import pt from './earned-pt-PT.json'

export function confirmed(data:Snapshot){
  const earned=journal(data).earned.filter(a=>privateCatalog.some(([id])=>a.id===id))
  const copy=(labels:Record<string,string>)=>Object.fromEntries(earned.flatMap(a=>
    [a.motif,a.motif+'Info',a.motif+'Quip'].map(k=>[k,labels[k]])))
  return {
    earned,
    art:Object.fromEntries(earned.map(a=>[a.motif,illustrationURI(a.motif)])),
    en:copy(en),'pt-PT':copy(pt)
  }
}
