import {useTranslation} from 'react-i18next'
import {Medal} from './Medal'
import type {Round} from './team'

export function TeamHonours({rounds}:{rounds:Round[]}){
  const {i18n}=useTranslation()
  const pt=i18n.language==='pt-PT'
  const wins=rounds.filter(q=>q.progress===q.total&&q.status==='done')
  if(!wins.length)return null
  const group=wins.some(q=>q.total>=3)
  const variety=new Set(wins.map(q=>q.objective)).size
  return <details className="studio">
    <summary>{pt?'Distinções da equipa':'Team honours'} · {wins.length} ★</summary>
    <div className="mini"><Medal motif={group?'crown':'link'}/>
      <strong>{group?(pt?'Equipa completa':'Full house'):(pt?'Primeira parceria':'First partnership')}</strong>
    </div>
    <p>{pt?'Vence com pelo menos duas outras pessoas':'Win with at least two teammates'} · {group?'✓':'0/1'}</p>
    <p>{pt?'Vence nos três temas':'Win all three themes'} · {variety}/3 {variety===3?'★':''}</p>
  </details>
}
