import type {AccountControls} from './account'
import {useState,useMemo} from 'react'
import {useTranslation} from 'react-i18next'
import {formatted,monday,eventFor, type Journal, type Week} from './journal'
import {accountObjectives,countFor, divisions, exercises, objectives, sampleSets, seasons, suggested, themes, type Attempt, type Objective} from './discovery'
import type {Practice} from './team'
import './discovery.css'

export function PersonalQuest({studio:s}:{studio:Studio}){
  const {word:w,date,lang}=useWords()
  const {book,sets,attempts}=s
  const active=s.account?.view.state.attempts.find(a=>a.start===s.book.current)
  const [objective,pick]=useState<Objective>(active?.objective??s.stats.find(x=>!x.quiet)?.lift??'attendance')
  const [difficulty,choose]=useState<'ease'|'match'|'stretch'|'custom'>(active?'custom':'match')
  const [custom,setCustom]=useState(active?.goal??1)
  const [selected,select]=useState<number>()
  const weeks=[...book.history.keys()].reverse().filter(day=>day<book.current)
  const start=selected??book.current
  const ceiling=objective==='weekendDays'?2:3
  const basis=Math.min(ceiling,suggested(book,sets,start,objective))
  const earlier=weeks.filter(day=>day<start)
    .map(day=>({day,count:countFor(book,sets,day,objective)}))
  const reference=earlier.find(q=>q.count>0)
  const personalBest=earlier.reduce((n,q)=>Math.max(n,q.count),0)


  const goal={ease:Math.max(1,basis-1),match:basis,stretch:Math.min(ceiling,basis+1),custom:Math.min(ceiling,custom)}[difficulty]
  const count=countFor(book,sets,start,objective)
  const finished=(day:number)=>!!s.account&&s.attempts.some(a=>a.start===day&&(day!==book.current||s.wins.includes(a)))
  function add(attempt:Attempt){
    if(s.account)return s.account.target(attempt)
    s.save(old=>[attempt,...old.filter(a=>a.start!==attempt.start)])
  }
  return <details className="studio">
    <summary>{w('quest')} · {s.wins.length} ★</summary>
    {!s.account&&<p>{w('trial')}</p>}
    <small>{w(s.account?'trialCredit':'proof')}</small>
    <label>{w(s.account?'historyWeek':'preview')}<select value={start} onChange={e=>select(+e.target.value)}>
      <option value={book.current}>{w('weekly')} · {date(book.current)}</option>
      {weeks.map(day=><option key={day} value={day}>{date(day)}</option>)}
    </select></label>
    <label>{w(s.account?'days':'movement')}<select value={objective} onChange={e=>pick(e.target.value as Objective)}>
      {(s.account?accountObjectives:objectives).map(key=><option key={key} value={key}>{w(key)}</option>)}
    </select></label>
    <p>{w('basis')} · {basis}</p>
    {!!personalBest&&<p>{w('peak')} · {personalBest}</p>}
    {reference!==undefined&&<button className="link" onClick={()=>{
      choose('custom')
      setCustom(Math.min(ceiling,reference.count))
    }}>{w('mirror')} · {date(reference.day)} · {Math.min(ceiling,reference.count)}</button>}
    <div className="choices">{(['ease','match','stretch','custom'] as const).map(key=>
      <button key={key} type="button" aria-pressed={difficulty===key} onClick={()=>choose(key)}>{w(key)}</button>)}</div>
    {difficulty==='custom'&&<label>{w('days')}<select value={Math.min(ceiling,custom)} onChange={e=>setCustom(+e.target.value)}>
      {[1,2,3].slice(0,ceiling).map(n=><option key={n}>{n}</option>)}</select></label>}
    <p aria-live="polite">{w(objective)} · {count}/{goal} {count>=goal?'✓ '+w('won'):''}</p>
    <button disabled={finished(start)} onClick={()=>add({start,objective,goal})}>{w('start')} · {date(start)}</button>
    <div aria-live="polite">
      {s.wins.length>0&&<p>★ {w('stamp')} · {w('unlock')}</p>}
      {s.wins.length>=2&&<b>{w('coach')}</b>}
      {!!attempts.length&&<h3>{w('history')}</h3>}
      {attempts.map(a=><p key={a.start}>{date(a.start)} · {w(a.objective)} · {countFor(book,sets,a.start,a.objective)}/{a.goal}
        {s.wins.includes(a)&&' ✓ '}
        {s.account&&a.source!==undefined&&<small> · {w('replay')} · {date(a.source)}</small>}
        {s.account&&<small> · {w(s.wins.includes(a)?'finalized':a.start===book.current?'pending':'closed')}</small>}
        {a.start!==book.current&&<button disabled={finished(book.current)} onClick={()=>{
          add({...a,start:book.current,source:a.start});select(book.current);pick(a.objective);choose('custom');setCustom(a.goal)
        }}>{w('replay')}</button>}</p>)}
    </div>
  </details>
}

export function IllustratedWeek({studio:s,week}:{studio:Studio,week:Week}){
  const {word:w,date,lang}=useWords()

  const prior=s.book.history.get(week.start-7)?.days.length??0
  const weeklySets=s.sets.filter(set=>week.days.includes(set.day))
  const previousSets=s.sets.filter(set=>set.day<week.start)
  const records=exercises(previousSets.concat(weeklySets),week.start+6)
    .filter(x=>x.record.day>=week.start&&x.improvements>0)
  const event=eventFor(s.book,week.start)
  const success=s.wins.find(a=>a.start===week.start)
  const count=week.days.length

  const restGap=s.account&&week.days.some((day,index)=>index>0&&day-week.days[index-1]!>=3)
  const line=w(restGap?'wellRested':count===1?'solo':count===2?'duo':'many')
  const summary=w('days')+' × '+count+(s.account?' · '+w('badges')+' × '+week.awards.length:' · '+w('newBest')+' × '+records.length)
  const sticker=s.pin==='ticket'&&s.pass?w(s.pin)+' '+seasonName(s.pass.id):w(s.pin)
  const colour={lime:'#c0fa50',ember:'#ff996d',ice:'#91e8ff'}[s.theme]
  const delta=w('delta')+' · '+(count-prior)
  const daysOfWeek=week.days.map(day=>new Intl.DateTimeFormat(lang,{weekday:'short',timeZone:'UTC'}).format(new Date(day*86400000))).join(' · ')
  const pattern=weeklySets.length?objectives.slice(1).map(lift=>({lift,count:weeklySets.filter(x=>x.lift===lift).length}))
    .filter(x=>x.count>0).map(x=>w(x.lift)+' × '+x.count).join(' · '):''
  return <div className="illustrated">
    <svg viewBox="0 0 360 232" role="img" aria-label={[date(week.start),week.xp+' XP',w(s.title),s.pin==='none'?'':sticker,summary,delta,line].join('. ')}>
      <rect width="360" height="232" fill="#17191c" rx="14"/>
      <g fill={colour} fontFamily="sans-serif" fontWeight="bold" fontSize="13">
        <text x="16" y="26">ARENA / {date(week.start)} · {week.xp} XP</text>
        <text x="16" y="54" fontSize="11">{w(s.title)} {s.pin!=='none'?'· '+sticker:''}</text>
        <g transform="translate(180 107)" stroke="#17191c" strokeWidth="4">
          <path d="M-104 -7H104V7H-104Z M-92 -28H-72V28H-92Z M72 -28H92V28H72Z"/>
          {week.days.map((day,i)=><rect key={day} x={-70+i*20} y="-35" width="18" height="70" rx="7"/>)}
          <circle cx="112" cy="-13" r="22"/>
          <path d="M102 -18v5m14 -5v5m-13 6q6 7 12 0" fill="none" strokeLinecap="round"/>
        </g>
        <text x="16" y="166">{summary}</text>
        {s.account&&<text x="16" y="146" fontSize="11">{daysOfWeek}</text>}
        <text x="16" y="190">{delta}</text>
        <text x="16" y="214" fontSize="11">{line}</text>
      </g>
    </svg>
    {s.account?<p>{w('weekPattern')} · {daysOfWeek}</p>:<p>{w('pattern')} · {pattern}</p>}
    {!!records.length&&<p>★ {w('newBest')} · {records.map(x=>w(x.lift)+' '+x.record.kg+' kg × '+x.record.reps).join(', ')}</p>}
    {success&&<p>★ {w('won')} · {w(success.objective)} × {success.goal}</p>}
    {event.hits!==undefined&&<p>★ {w('event')} · {w('earned')}</p>}
    {s.account&&<small>{w('privateFile')}</small>}
    <button onClick={e=>{
      const svg=e.currentTarget.parentElement!.querySelector('svg')!
      const source=new XMLSerializer().serializeToString(svg)
      const link=document.createElement('a')
      link.href='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(source)
      link.download='arena-'+week.start+'.svg'
      link.click()
    }}>{w('print')}</button>

  </div>
}

const copy={
  wellRested:['Two days off. Then the sequel.','Dois dias de pausa. Depois, a sequela.'],
  weekdays:['Monday to Friday','Segunda a sexta-feira'],
  weekendDays:['Saturday and Sunday','Sábado e domingo'],
  accountTitle:['My private progress','O meu progresso privado'],
  withdrawal:['Changes to your history can change unlocks.','As correções ao histórico podem alterar os desbloqueios.'],
  requirement:['Unlock condition','Condição de desbloqueio'],
  oneTheme:['Complete a weekly challenge','Completa um desafio semanal'],
  twoThemes:['Complete challenges in two different weeks','Completa desafios em duas semanas diferentes'],
  festival:['Collect four event designs','Reúne quatro desenhos de eventos'],
  fourWeeks:['Complete four active weeks in one quarter','Completa quatro semanas ativas num trimestre'],
  trialCredit:['Training days from your settled history. Replays use the same target.','Dias de treino do histórico reconciliado. As desforras usam a mesma meta.'],
  historyWeek:['Target week','Semana do objetivo'],
  badges:['Medals','Medalhas'],weekPattern:['Training dates','Datas de treino'],
  privateFile:['Private download. This file includes your dates and weekly totals.','Transferência privada. O ficheiro inclui as tuas datas e totais semanais.'],
  inventory:['Reward inventory','Inventário de prémios'],equipped:['Equipped','Em uso'],
  available:['Available','Disponível'],lockedItem:['Locked','Bloqueado'],
  saveInfo:['Private account · Sync enabled','Conta privada · Sincronização ativa'],
  unavailable:['Exercise comparisons need additional permission. Your card uses qualifying days.','As comparações de exercícios exigem autorização adicional. O cartão usa dias elegíveis.'],
  finalized:['Target completed','Objetivo cumprido'],
  pending:['In progress','Em curso'],closed:['Week closed','Semana encerrada'],
  liftWeeks:['Active weeks with the same exercise','Semanas ativas com o mesmo exercício'],
  tied:['Tied favourites','Favoritos empatados'],

  proof:['Different days in the selected sample week','Dias distintos na semana do exemplo'],
  movement:['Choose an exercise','Escolhe um exercício'],
  mirror:['Match the last active week','Igualar a última semana ativa'],
  peak:['Best earlier week in days','Melhor semana anterior em dias'],
  seasonPrize:['Choose an earned quarter','Escolhe um trimestre conquistado'],

  reps:['reps','repetições'],
  event:['Weekly event','Evento semanal'],

  discover:['Find your favourite exercise','Descobre o teu exercício favorito'],
  tryQuest:['Try an exercise challenge','Experimenta um desafio de exercício'],
  equip:['Equip your new sticker','Usa o teu novo autocolante'],
  replayCard:['See your styled recap','Vê o teu resumo personalizado'],
  progress:['Weeks left to earn','Semanas que faltam'],
  liftStar:['Record keeper','Guardião de recordes'],
  rotation:['Event collector','Colecionador de eventos'],
  styles:['Different events won','Eventos distintos ganhos'],
  divisionHold:['Current placement','Divisão atual'],
  lastDay:['Latest appearance','Última presença'],
  studio:['My locker','O meu cacifo'], training:['Exercise log','Registo de exercícios'],
  press:['Bench press','Supino'], squat:['Squat','Agachamento'], row:['Cable row','Remada na polia'],
  early:['Building a baseline','A criar uma referência'], steady:['Same best set on three visits','Melhor série igual em três visitas'],
  rising:['New best set','Novo recorde'], mixed:['Variable results','Resultados variáveis'],
  quiet:['28+ days since last appearance','Há pelo menos 28 dias sem aparecer'],
  favourite:['Most frequent','Mais frequente'], record:['Record by load, then reps','Recorde por carga e depois por repetições'],
  compare:['Compare with','Comparar com'], last:['Latest','Última'], repeat:['Regular at one station','Cliente habitual de uma máquina'],
  variety:['Circuit tourist','Turista de circuito'], reason:['Appearances in the last 12 sessions','Presenças nas últimas 12 sessões'],
  season:['Division history','Histórico de divisões'], rules:['Weeks belong to the quarter of their Monday. One point per active week. Returning divisions above Bronze get one point. At quarter end, meet the goal to move up or retain the top spot. One or two active weeks drop one division. Resting the whole quarter freezes placement.','Cada semana conta no trimestre da segunda-feira. Cada semana ativa vale um ponto. Acima de Bronze recebes um ponto de regresso. No fim do trimestre, cumpre a meta para subir ou manter o topo. Uma ou duas semanas ativas fazem descer uma divisão. Um trimestre de pausa preserva a divisão.'],
  bronze:['Bronze','Bronze'],silver:['Silver','Prata'],gold:['Gold','Ouro'],legend:['Legend','Lenda'],
  credit:['Return credit','Crédito de regresso'], title:['Display title','Título em destaque'], theme:['Profile colours','Cores do perfil'],
  lime:['Lime','Lima'],ember:['Ember','Brasa'],ice:['Ice','Gelo'], pin:['Showcase sticker','Autocolante em destaque'],
  rookie:['Locker rookie','Estreante do balneário'],regular:['Barbell barista','Barista da barra'],coach:['Rematch captain','Capitão da desforra'],
  plates:['Plate collector','Colecionador de discos'],crew:['Team anchor','Pilar da equipa'], ticket:['Season pass','Passe de época'],
  stamp:['Goal stamp','Selo de objetivo'],none:['None','Nenhum'],days:['Training days','Dias de treino'],
  attendance:['Any exercise','Qualquer exercício'], quest:['My weekly challenge','O meu desafio semanal'],
  ease:['Easy','Fácil'],match:['Match','Igualar'],stretch:['Stretch','Exigente'], custom:['Custom','À medida'],
  basis:['Based on the previous four weeks. Count each day once, up to three.','Com base nas quatro semanas anteriores. Cada dia conta uma vez, até três.'],
  start:['Set target','Definir meta'], replay:['Replay','Repetir'], history:['Attempts','Tentativas'],won:['Completed','Concluído'],
  trial:['Sample only · Choices last this visit','Exemplo · As escolhas duram esta visita'],
  print:['Save illustrated card (SVG)','Guardar cartão ilustrado (SVG)'],
  solo:['One day. The calendar has a witness.','Um dia. O calendário tem uma testemunha.'],
  duo:['Two days. The sequel made it to the gym.','Dois dias. A sequela chegou ao ginásio.'],
  many:['Three credits in the bag. The rest is an encore.','Três créditos no saco. O resto é um bis.'],
  delta:['Days vs previous week','Dias face à semana anterior'], next:['Next unlock','Próximo desbloqueio'],
  unlock:['Choose a prize in your profile','Escolhe um prémio no perfil'], earned:['Unlocked','Desbloqueado'],
  level:['Level','Nível'],
  pattern:['Exercise days this week','Dias por exercício esta semana'],
  hint:['Open the exercise log to reveal your training style.','Abre o registo de exercícios para descobrir o teu estilo.'],
  preview:['Preview results from a sample week','Ver resultados de uma semana de exemplo'],
  complete:['Completed team rounds','Rondas de equipa concluídas'], newBest:['Record improvements','Recordes superados'],
  customize:['Style my weekly card','Personalizar o cartão semanal'],
  active:['Active weeks','Semanas ativas'], nextDivision:['Target division','Divisão a alcançar'],
  weekly:['Current week','Semana atual'], rest:['No sessions recorded','Sem sessões registadas']
} as const
type Key=keyof typeof copy
function useWords(){
  const {i18n}=useTranslation()
  const lang=i18n.language
  return {lang,word:(key:Key)=>copy[key][lang==='pt-PT'?1:0],date:(day:number)=>formatted(day,lang)}
}

export function useStudio(book:Journal|undefined,level:number,practice?:Practice,account?:AccountControls){
  const [theme,paint]=useState<Key>('lime')
  const [title,wear]=useState<Key>('rookie')
  const [pin,display]=useState<Key>('none')
  const [period,setPeriod]=useState<number>()
  const [discovered,discover]=useState(false)
  const [localAttempts,save]=useState<Attempt[]>([])
  const attempts=account?.view.state.attempts??localAttempts
  const facts=useMemo(()=>{
    if(!book)return
    const sets=account?[]:sampleSets([...book.history.values()].flatMap(w=>w.days))
    const designs=new Set([...book.history.keys()].map(start=>eventFor(book,start)).filter(e=>e.hits!==undefined).map(e=>e.key))
    return {designs,sets,stats:exercises(sets,book.today),archive:seasons(book)}
  },[book,!!account])
  if(!facts||!book)return
  const {sets,stats,designs}=facts
  const proof=account?.view.evidence
  const archive=proof?.archive??facts.archive


  const wins=attempts.filter(a=>proof
    ? proof.completed.some(q=>q.start===a.start&&q.completed!==null)
    : countFor(book,sets,a.start,a.objective)>=a.goal)
  const team=account?0:practice?.rounds.filter(q=>q.progress===q.total).length??0
  let titles:Key[]=['rookie']
  let pins:Key[]=['none']
  if(level>=2)titles.push('regular')
  const exerciseWeeks=Math.max(0,...stats.map(item=>new Set(item.log.map(set=>monday(set.day))).size))
  if(exerciseWeeks>=2)titles.push('plates')
  if(wins.length)pins.push('stamp')
  if(wins.length>=2)titles.push('coach')
  if(team) pins.push('crew')
  if(exerciseWeeks>=4)pins.push('liftStar')
  if(designs.size===4)pins.push('rotation')
  const passes=archive.filter(s=>proof?proof.passes.includes(s.id):s.active>=4)
  const pass=passes.find(q=>q.id===(account?.view.state.period??period))??passes[0]
  if(passes.length)pins.push('ticket')
  const colours=proof?.colours??themes.slice(0,level>=4?3:level>=2?2:1)
  if(proof){
    titles=titles.filter(key=>proof.titles.includes(key))
    pins=pins.filter(key=>proof.pins.includes(key))
  }
  const persisted=account?.view.state
  return {account,exerciseWeeks,pass,setPeriod:account?(id:number)=>account.set('period',id):setPeriod,
    discovered:account?persisted!.seen.includes('locker'):discovered,
    discover:account?()=>account.set('seen','locker'):discover,designs,book,level,stats,sets,archive,team,passes,attempts,save,wins,
    colours,theme:colours.find(c=>c===(persisted?.theme??theme))??'lime',paint:account?(key:Key)=>account.set('theme',key):paint,
    titles,title:titles.find(key=>key===(persisted?.title??title))??'rookie',wear:account?(key:Key)=>account.set('title',key):wear,
    pins,pin:pins.find(key=>key===(persisted?.pin??pin))??'none',display:account?(key:Key)=>account.set('pin',key):display}
}
export type Studio=NonNullable<ReturnType<typeof useStudio>>

function Inventory({studio:s}:{studio:Studio}){
  const {word:w}=useWords()
  const items:[Key,boolean,boolean,string][]=[
    ['regular',s.titles.includes('regular'),s.title==='regular',w('level')+' 2'],
    ['ember',s.colours.includes('ember'),s.theme==='ember',w('level')+' 2'],
    ['ice',s.colours.includes('ice'),s.theme==='ice',w('level')+' 4'],
    ['stamp',s.pins.includes('stamp'),s.pin==='stamp',w('oneTheme')],
    ['coach',s.titles.includes('coach'),s.title==='coach',w('twoThemes')],
    ['rotation',s.pins.includes('rotation'),s.pin==='rotation',w('festival')],
    ['ticket',s.pins.includes('ticket'),s.pin==='ticket',w('fourWeeks')]
  ]
  return <details onToggle={e=>{if(e.currentTarget.open&&!s.discovered)s.discover(true)}}>
    <summary>{w('inventory')} · {items.filter(item=>item[1]).length}/{items.length}</summary>
    <p>{w('withdrawal')}</p>
    {items.map(([id,available,on,rule])=><details key={id}>
      <summary>{w(id)} · {w(on?'equipped':available?'available':'lockedItem')}</summary>
      <p>{w('requirement')} · {rule}</p>
      {available&&<button aria-pressed={on} onClick={()=>{
        if(s.titles.includes(id))s.wear(on?'rookie':id)
        else if(s.pins.includes(id))s.display(on?'none':id)
        else s.paint(on?'lime':id)
      }}>{w(on?'none':'equip')} · {w(id)}</button>}
    </details>)}
  </details>
}
function seasonName(id:number){
  return Math.floor(id/4)+' · Q'+(id%4+1)
}

export function Locker({studio:s}:{studio:Studio}){
  const {word:w,date,lang}=useWords()


  const [lift,select]=useState(0)
  const [past,compare]=useState<number>()

  const {discovered:opened,discover:reveal}=s
  const item=s.stats[lift]??s.stats[0]
  const baseline=item?.log.find(set=>set.day===past)??item?.log.at(-2)
  const current=s.archive[0]!

  const favourites=s.stats.filter(item=>item.log.length===s.stats[0]?.log.length)
  const favourite=favourites[0]
  const recent=[...s.book.history.values()].flatMap(week=>week.days).slice(-12)
  const variety=new Set(s.sets.filter(set=>recent.includes(set.day)).map(set=>set.lift))

  const showSet=(set:typeof s.sets[number])=>date(set.day)+' · '+set.kg.toLocaleString(lang)+' kg × '+set.reps.toLocaleString(lang)
  return <section className="studio">
    <small>{w(s.account?'saveInfo':'trial')}</small>
    <Ribbon studio={s}/>
    {s.account?<><p>{w('unavailable')}</p><Inventory studio={s}/></>:<>
    <details onToggle={e=>{if(e.currentTarget.open)reveal(true)}}>
      <summary>{w('training')}</summary>
      {item&&favourite?<div>
        <p>{w(favourites.length>1?'tied':'favourite')} · {favourites.map(f=>w(f.lift)).join(' / ')} ({favourite.log.length})</p>
        <label>{w('training')}<select value={item.lift} onChange={e=>{
          select(s.stats.findIndex(x=>x.lift===e.target.value));compare(undefined)
        }}>{s.stats.map(x=><option key={x.lift} value={x.lift}>{w(x.lift)} · {x.log.length} {x.quiet?'· '+w('quiet'):''}</option>)}</select></label>
        <p>{w('record')} · {showSet(item.record)}</p>
        <b>{w(item.trend)} · {w('newBest')} × {item.improvements}</b>
        <p>{w('last')} · {showSet(item.log.at(-1)!)}</p>
        {baseline&&<p aria-live="polite">{w('compare')} {date(baseline.day)} · {item.log.at(-1)!.kg-baseline.kg} kg · Δ {item.log.at(-1)!.reps-baseline.reps} {w('reps')}</p>}
        {item.log.length>1&&<label>{w('compare')}<select value={past??item.log.at(-2)!.day}
          onChange={e=>compare(+e.target.value)}>
          {item.log.slice(0,-1).reverse().map(set=><option value={set.day} key={set.day}>{showSet(set)}</option>)}
        </select></label>}
      </div>:<p>{w('rest')}</p>}
    </details>
    {favourite&&<p aria-live="polite">{opened?
      w(variety.size===3?'variety':'repeat')+' · '+w('reason')+' · '+[...variety].map(id=>w(id)+' × '+s.sets.filter(set=>set.lift===id&&recent.includes(set.day)).length).join(', '):w('hint')}</p>}
    </>}
    <details><summary>{w('season')} · {w(divisions[current.placement]!)}</summary>
      <p>{w('rules')}</p>
      <b>{w(current.placement===3?'divisionHold':'nextDivision')} · {w(divisions[Math.min(3,current.placement+1)]!)}</b>
      <p>{w('progress')} · {Math.max(0,current.target-current.active)}</p>
      <progress aria-label={w('active')} value={Math.min(current.target,current.active)} max={current.target}/>
      {s.archive.map(q=><p key={q.id}>{seasonName(q.id)} · {w(divisions[q.placement]!)}{q.id!==current.id?' → '+w(divisions[q.division]!):''}
        {' · '}{w('active')} {q.active}/{q.target} · {w('credit')} +{q.credit} {q.active>=4?'★ '+w('ticket'):''}</p>)}
    </details>
    <details><summary>{w('customize')}</summary>
      {([[w('title'),s.titles,s.title,s.wear],[w('theme'),s.colours,s.theme,s.paint],
        [w('pin'),s.pins,s.pin,s.display]] as const).map(([label,choices,value,change])=>
        <label key={label}>{label}<select value={value} onChange={e=>change(e.target.value as Key)}>
          {choices.map(key=><option key={key} value={key}>{w(key)}</option>)}
        </select></label>)}
      {s.pin==='ticket'&&s.pass&&<label>{w('seasonPrize')}<select value={s.pass.id} onChange={e=>s.setPeriod(+e.target.value)}>
        {s.passes.map(pass=><option key={pass.id} value={pass.id}>{seasonName(pass.id)}</option>)}
      </select></label>}
      <p>{w('level')} 2 · {w('regular')} + {w('ember')} / {w('level')} 4 · {w('ice')}</p>
      {!s.account&&<p>{w('liftWeeks')} × 2 · {w('plates')} / {w('won')} × 1 · {w('stamp')} / × 2 · {w('coach')}</p>}
      {!s.account&&<p>{w('complete')} {s.team} · {w('crew')} / {w('active')} × 4 · {w('ticket')}</p>}
      {!s.account&&<p>{w('styles')} {s.designs.size}/4 · {w('rotation')} / {w('liftWeeks')} {s.exerciseWeeks}/4 · {w('liftStar')}</p>}
    </details>
  </section>
}

export function Ribbon({studio:s,visit}:{studio:Studio,visit?:(page:'missions'|'profile')=>void}){
  const {word:w}=useWords()
  const destination=(s.account||s.discovered)&&(!s.wins.length||s.pin!=='none'&&s.book.history.size>0)?'missions':'profile'
  return <div className={'lockerBand '+s.theme}>
    <strong>{w(s.title)}</strong>
    {visit&&(s.account||s.stats.length>0)&&<button className="link" onClick={()=>visit(destination)}>
      {w(!s.account&&!s.discovered?'discover':!s.wins.length?'tryQuest':s.pin==='none'?'equip':'replayCard')} →
    </button>}
    {s.pin!=='none'&&<span><i aria-hidden="true">{s.pin==='crew'?'✦':s.pin==='ticket'?'♛':'★'}</i> {w(s.pin)}
    {s.pin==='ticket'&&s.pass?' · '+seasonName(s.pass.id):''}</span>}
  </div>
}
