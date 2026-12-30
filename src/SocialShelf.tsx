import {useTranslation} from 'react-i18next'
import {Medal} from './Medal'
import {socialAwards} from './socialAwards'

export function SocialShelf({awards,inspect}:{awards:ReturnType<typeof socialAwards>,inspect:(id:string)=>void}){
  const {t}=useTranslation()
  const {pins,cups}=awards
  return <details>
    <summary>{t('badgeLabel')} · {pins.filter(pin=>pin.value>=pin.target).length} / {pins.length}</summary>
    <p>{t('socialProof')}</p>
    {pins.map(pin=><div key={pin.label} className="mini">
      <Medal motif={pin.motif} tier={pin.target===3?2:1} locked={pin.value<pin.target}/>
      <div><b>{t(pin.label)}</b><p>{t(pin.label+'Help')} · {Math.min(pin.target,pin.value)} / {pin.target}</p></div>
    </div>)}
    <h3>{t('privateTeamCups')} · {cups.length}</h3>
    {!cups.length&&<p>{t('chainPinHelp')}</p>}
    {cups.map((q,i)=><button key={q.id} className="link" onClick={()=>inspect(q.id)}>
      {t('privateTeamCup',{number:cups.length-i,size:q.size})} →</button>)}
  </details>
}
