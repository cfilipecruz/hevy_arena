import {useState} from 'react'
import {formatted,stamp,type Journal} from './journal'

type Kind = 'frequency'|'weekend'|'repeat'
export function discover(book:Pick<Journal,'current'|'history'>){
  const block=(end:number)=>[2,1].flatMap(i=>book.history.get(end-i*7)?.days??[])
  const recent=block(book.current)
  const prior=block(book.current-14)
  if(recent.length<3)return
  const weekends=(days:number[])=>days.filter(day=>[0,6].includes(stamp(day).getUTCDay())).length
  if(prior.length>=2){
    if(Math.abs(recent.length-prior.length)>=2)
      return {kind:'frequency',before:prior.length,after:recent.length} as const
    if(Math.abs(weekends(recent)/recent.length-weekends(prior)/prior.length)>=0.5)
      return {kind:'weekend',before:weekends(prior),after:weekends(recent)} as const
  }
  const pairs=recent.filter(day=>recent.includes(day-7)).length
  if(pairs>=2)return {kind:'repeat',after:pairs} as const
}

const templates:Record<Kind,[string,string,string]>={
  frequency:['What changed in your fortnight?','Training days in consecutive fortnights','Different rhythms suit different weeks. Rest counts too.'],
  weekend:['Did your weekend routine shift?','Weekend training days in consecutive fortnights','The calendar may need a new split.'],
  repeat:['Did your calendar hit replay?','Weekdays you trained on both weeks','Your gym bag knows the schedule by heart.']
}
const portuguese:typeof templates={
  frequency:['O que mudou nesta quinzena?','Dias de treino em duas quinzenas seguidas','Cada semana tem o seu ritmo. O descanso também conta.'],
  weekend:['Mudaste a rotina de fim de semana?','Dias de treino ao fim de semana em duas quinzenas seguidas','Se calhar o calendário precisa de um novo plano.'],
  repeat:['O calendário está em modo repetição?','Dias da semana em que treinaste nas duas semanas','O saco do ginásio já sabe o horário de cor.']
}

export function Discovery({book,lang,seen,remember,explore}:{book:Journal,lang:string,seen:boolean,remember:()=>void,explore:()=>void}){
  const [shown,reveal]=useState(seen)
  const pt=lang.startsWith('pt')
  const finding=discover(book)
  const date=(offset:number)=>formatted(book.current-offset,lang)
  const range=(start:number,end:number)=>date(start)+' – '+date(end)
  const number=(value:number)=>value.toLocaleString(lang)
  const [question,label,aside]=(pt?portuguese:templates)[finding?.kind??'repeat']
  return <section className="objective discovery">
    <small>{pt?'A tua próxima descoberta':'Your next discovery'}</small>
    {!finding?<p>{pt?'Ainda não há um padrão claro nas semanas completas mais recentes.':'No clear pattern yet in your latest completed weeks.'}</p>:<>
      <h2>{question}</h2>
      <button aria-expanded={shown} onClick={()=>{remember();reveal(!shown)}}>
        {shown?(pt?'Ocultar':'Hide'):(pt?'Revelar':'Reveal')}
      </button>
      {shown&&<div>
        <p><b>{label} · {finding.kind!=='repeat'&&number(finding.before)+' → '}{number(finding.after)}</b></p>
        <p>{aside}</p>
        {finding.kind!=='repeat'&&<div>{range(28,15)} · {number(finding.before)}</div>}
        <div>{range(14,1)} · {number(finding.after)}</div>
        <button className="link" onClick={explore}>{pt?'Explorar as missões semanais':'Explore weekly quests'} →</button>
      </div>}
    </>}
  </section>
}
