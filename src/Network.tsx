import {useEffect,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {Medal} from './Medal'

const labels={
  network:['Shared inbox','Caixa partilhada'],manual:['Manual codes','Códigos manuais'],
  account:['Choose an Arena username','Escolhe um nome Arena'],
  explain:['Only your chosen name and badge are shared. Search starts off. This local test account lasts 30 days in this browser. Losing the cookie loses access. No Hevy data or automatic workout scores.','Só partilhas o nome e o emblema que escolheres. A pesquisa começa desativada. A conta de teste local dura 30 dias neste navegador. Se perderes o cookie, perdes o acesso. Sem dados do Hevy ou pontuação de treinos.'],
  name:['Username','Nome de utilizador'],format:['3–20 letters, digits or underscores. Start with a letter.','3–20 letras, algarismos ou sublinhados. Começa com uma letra.'],
  register:['Create local account','Criar conta local'],refresh:['Refresh inbox','Atualizar caixa'],find:['Find by username','Procurar por nome'],send:['Send request','Enviar pedido'],
  missing:['No available match. Try an invitation.','Sem resultados disponíveis. Experimenta um convite.'],
  search:['Search','Pesquisar'],requests:['Requests','Pedidos'],pending:['Sent','Enviado'],incoming:['Incoming','Recebido'],
  byCode:['Use invitation code','Usar código de convite'],newCode:['Create invitation','Criar convite'],revoke:['Revoke invite','Revogar convite'],
  once:['One use. A new code replaces the last. Expires within seven days.','Uso único. Um código novo substitui o anterior. Expira no máximo em sete dias.'],
  findable:['Allow exact username search','Permitir pesquisa pelo nome exato'],appearance:['Badge for friends','Emblema para amigos'],
  failure:['Unavailable. Check your invitation, username or permissions and refresh.','Indisponível. Confirma o convite, nome ou permissões e atualiza.'],
  quest:['Team quest','Missão de equipa'],friendsOnly:['Select up to six friends. Everyone makes one contribution before time runs out. Declining ends the round for the group.','Escolhe até seis amigos. Cada um contribui uma vez antes do prazo. Uma recusa termina a ronda para todos.'],
  questAction:['Invite team','Convidar equipa'],duration:['Duration in days','Duração em dias'],objective:['Objective','Objetivo'],
  highFive:['High five relay','Corrente de mais cinco'],gratitude:['Thank a teammate','Agradece a um colega'],resetBreak:['Take a quiet minute','Faz uma pausa de um minuto'],
  highFiveDo:['Send a high five','Enviar mais cinco'],gratitudeDo:['Send my thanks','Enviar agradecimento'],resetBreakDo:['I took a minute','Fiz a pausa'],
  deadline:['Ends','Termina'],result:['Team pin earned','Emblema de equipa ganho'],saved:['Updated','Atualizado'],removeInfo:['Removing or blocking deletes all shared rounds for everyone. Only group totals and the host name appear to guests.','Remover ou bloquear apaga as rondas em comum para todos. Os convidados só veem os totais do grupo e o nome de quem convidou.'],
  closed:['Closed','Encerrada'],contributed:['Contribution counted','Contribuição registada'],newQuest:['New quest','Nova missão'],
  pin0:['Kettlebell','Kettlebell'],pin1:['Night owl','Coruja'],pin2:['Space cadet','Astronauta'],pin3:['Toast','Torrada'],
  buddy:['Official spotter','Ajudante oficial'],alerts:['Invitations','Convites'],access:['Device access ends','O acesso termina']
} as const
type Key=keyof typeof labels
const pins=['bag','moon','planet','toast'] as const
const objectives=['highFive','gratitude','resetBreak'] as const
type Person={id:string,name:string,badge:number}
type Quest={id:string,name:string,host:string,status:string,started:number,deadline:number,total:number,progress:number,declined:number,objective:typeof objectives[number]}
type State={me:Person&{discover:number,expires:number},peers:(Person&{outgoing:number,accepted:number})[],blocked:Person[],quests:Quest[],members:{round_id:string,member:string}[]}
async function call<T>(action:string,fields:object={}):Promise<T>{
  const response=await fetch('/api/social',{method:'POST',headers:{'X-Arena-Social':'1','Content-Type':'application/json'},body:JSON.stringify({action,...fields}),redirect:'error'})
  if(!response.ok)throw Error()
  return response.json()
}
export function Network({initial}:{initial:string}){
  const {t,i18n}=useTranslation()
  const l=(k:Key)=>labels[k][i18n.language==='pt-PT'?1:0]
  const [state,set]=useState<State>()
  const [busy,wait]=useState(true)
  const [notice,report]=useState<Key>()
  const [code,display]=useState('')
  const [value,write]=useState(initial)
  const [result,found]=useState<Person|null>()
  const [team,pick]=useState<string[]>([])
  const [objective,aim]=useState<Quest['objective']>('highFive')
  const [days,length]=useState(7)
  const [view,change]=useState<'inbox'|'quest'|'privacy'>('inbox')
  const date=(n:number)=>new Date(n*1000).toLocaleString(i18n.language,{dateStyle:'medium',timeStyle:'short'})
  const refresh=async()=>{
    const s=await call<State>('state')
    set(s.me?s:undefined);pick([]);found(undefined)
  }
  async function run(task:()=>Promise<void>){
    report(undefined);wait(true)
    try{await task();if(task!==refresh)report('saved')}catch{report('failure')}finally{wait(false)}
  }
  useEffect(()=>{void run(refresh)},[])
  useEffect(()=>{
    function handle(){
      if(location.hash.startsWith('#friend=net-')){
        write(location.hash.slice(12,60));change('inbox')
        history.replaceState(null,'',location.pathname+'?circle')
      }
    }
    window.addEventListener('hashchange',handle)
    return ()=>window.removeEventListener('hashchange',handle)
  },[])
  const act=(action:string,data:object={})=>run(async()=>{
    await call(action,data)
    if(['revoke','erase'].includes(action))display('')
    if(action==='request')write('')
    await refresh()
    if(action==='start')change('quest')
  })
  const nameInput=<input required aria-label={l('name')} placeholder={l('name')} name="username" pattern="[a-zA-Z][a-zA-Z0-9_]{2,19}" maxLength={20} autoComplete="off"/>
  const me=state?.me
  const contacts=state?.peers.filter(p=>p.accepted)??[]
  const requests=state?.peers.filter(p=>!p.accepted)??[]
  const waiting=state?.quests.filter(q=>q.status==='waiting'&&Date.now()<q.deadline*1000&&!q.declined).length??0
  return <section className="network circle">
    <div className="circleHead"><div><small>{l('network')}</small><h1>{me?'@'+me.name:t('friends')}</h1>
      {me&&<b>{l('alerts')} · {waiting+requests.filter(p=>!p.outgoing).length}</b>}</div><Medal motif={pins[me?.badge??0]!}/></div>
    <div role="status">{busy?t('readLocal'):notice&&l(notice)}</div>
    <fieldset disabled={busy}>
      {!state?<><h2>{l('account')}</h2><p>{l('explain')}</p>
        <form className="exchange" onSubmit={e=>{e.preventDefault();void act('create',{name:String(new FormData(e.currentTarget).get('username')).toLowerCase()})}}>
          {nameInput}<span>{l('format')}</span><button>{l('register')}</button>
        </form></>:<>
        <div className="pills">
          <button aria-pressed={view==='inbox'} onClick={()=>change('inbox')}>{t('friends')}</button>
          <button aria-pressed={view==='quest'} onClick={()=>change('quest')}>{l('quest')} · {waiting}</button>
          <button aria-pressed={view==='privacy'} onClick={()=>change('privacy')}>{t('settings')}</button>
          <button onClick={()=>run(refresh)}>{l('refresh')} ↻</button>
        </div>
        {view==='privacy'?<>
          <label><input type="checkbox" checked={!!state.me.discover} onChange={()=>act('profile',{discover:!state.me.discover,badge:state.me.badge})}/>{l('findable')}</label>
          <label>{l('appearance')}<select value={state.me.badge} onChange={e=>act('profile',{discover:!!state.me.discover,badge:+e.target.value})}>
            {pins.map((pin,i)=><option key={pin} value={i}>{l(('pin'+i) as Key)}</option>)}</select></label>
          <p>{l('removeInfo')}</p>
          {state.blocked.map(p=><button key={p.id} onClick={()=>act('unblock',{id:p.id})}>{t('unban')} @{p.name}</button>)}
          <p>{l('access')} · {date(state.me.expires)}</p>
          <button onClick={()=>{if(confirm(t('eraseConfirm')))void act('erase')}}>{t('eraseFriends')}</button>
        </>:view==='inbox'?<>
          {!!requests.length&&<h2>{l('requests')}</h2>}
          {requests.map(p=><div className="member" key={p.id}>
            <strong>@{p.name} · {l(p.outgoing?'pending':'incoming')}</strong>
            {!p.outgoing&&<button onClick={()=>act('accept',{id:p.id})}>{t('acceptAsk')}</button>}
            <button className="link" onClick={()=>act('remove',{id:p.id})}>{p.outgoing?t('backOut'):t('declineAsk')}</button>
            <button className="link" onClick={()=>act('block',{id:p.id})}>{t('ban')}</button>
          </div>)}
          <form className="exchange" onSubmit={e=>{
            e.preventDefault()
            const name=String(new FormData(e.currentTarget).get('username')).toLowerCase()
            void run(async()=>found((await call<{found:Person|null}>('find',{name})).found))
          }}>{nameInput}<button>{l('search')}</button></form>
          {result===null?<p>{l('missing')}</p>:result&&<button onClick={()=>act('request',{id:result.id})}>{l('send')} @{result.name}</button>}
          <details open={!!value||!!code}><summary>{l('byCode')}</summary>
            <form className="exchange" onSubmit={e=>{e.preventDefault();void act('request',{code:value.split('net-').at(-1)})}}>
              <input required placeholder={t('pasteFriend')} aria-label={t('pasteFriend')} value={value} onChange={e=>write(e.target.value)} maxLength={320}/>
              <button>{l('send')}</button>
            </form>
            <button onClick={()=>run(async()=>display((await call<{code:string}>('invite')).code))}>{l('newCode')}</button>
            <button className="link" onClick={()=>act('revoke')}>{l('revoke')}</button>
            {code&&<div className="exchange">
              <input aria-label={t('copyCode')} readOnly value={code} onFocus={e=>e.target.select()}/>
              <input aria-label={t('copyURL')} readOnly value={location.origin+'/?circle#friend=net-'+code} onFocus={e=>e.target.select()}/>
            </div>}
            <p>{l('once')}</p>
          </details>
          {!!contacts.length&&<><h2>{t('friends')} · {contacts.length}</h2><button onClick={()=>change('quest')}>{l('newQuest')} →</button></>}
          {contacts.map(p=><div className="member" key={p.id}>
            <div className="mini"><Medal motif={pins[p.badge]!}/><b>@{p.name}</b></div>
            <details><summary>{t('settings')}</summary><p>{l('removeInfo')}</p>
              <button onClick={()=>act('remove',{id:p.id})}>{t('dropFriend')}</button>
              <button className="link" onClick={()=>act('block',{id:p.id})}>{t('ban')}</button>
            </details></div>)}
          {!!contacts.length&&<div className="mini"><Medal motif="link" tier={0}/>{l('buddy')}</div>}
        </>:<>
          {!contacts.length?<button onClick={()=>change('inbox')}>{l('find')}</button>:<details open={!state.quests.length}>
            <summary>{l('newQuest')}</summary>
            <p>{l('friendsOnly')}</p>
            <label>{l('objective')}<select value={objective} onChange={e=>aim(e.target.value as Quest['objective'])}>
              {objectives.map(k=><option value={k} key={k}>{l(k)}</option>)}</select></label>
            <label>{l('duration')}<select value={days} onChange={e=>length(+e.target.value)}>
              {[1,3,7,14].map(n=><option key={n}>{n}</option>)}</select></label>
            {contacts.map(p=><label key={p.id}><input type="checkbox" checked={team.includes(p.id)} disabled={team.length>=6&&!team.includes(p.id)} onChange={()=>pick(team.includes(p.id)?team.filter(k=>k!==p.id):[...team,p.id])}/>@{p.name}</label>)}
            <button disabled={!team.length} onClick={()=>act('start',{objective,days,team})}>{l('questAction')} · {team.length}</button>
          </details>}
          {!!state.quests.length&&<h2>{t('roundHistory')}</h2>}
          {state.quests.map(q=>{
            const won=q.total===q.progress, closed=won||!!q.declined||q.deadline*1000<=Date.now()
            return <article key={q.id} className="chain">
              <small>@{q.name} · {q.progress} / {q.total}</small><h2>{l(q.objective)}</h2>
              <progress aria-label={l(q.objective)} value={q.progress} max={q.total}/>
              <p>{l('deadline')} · {date(q.deadline)}</p>
              {won?<div className="mini"><Medal motif="crown"/>{l('result')}</div>:closed?<b>{l('closed')}</b>:q.status==='waiting'?<>
                <button onClick={()=>act('join',{id:q.id})}>{t('acceptAsk')}</button>
                <button className="link" onClick={()=>act('decline',{id:q.id})}>{t('declineAsk')}</button>
              </>:q.status==='joined'?<button onClick={()=>act('done',{id:q.id})}>{l((q.objective+'Do') as Key)}</button>:<b>{l('contributed')}</b>}
              {closed&&q.host===state.me.id&&<button onClick={()=>act('start',{objective:q.objective,days:(q.deadline-q.started)/86400,team:state.members.filter(m=>m.round_id===q.id).map(m=>m.member)})}>{t('rematch')}</button>}
            </article>
          })}
        </>}
      </>}
    </fieldset>
  </section>
}

export function FriendModes({initial,children}:{initial:string,children:React.ReactNode}){
  const {i18n}=useTranslation()
  const [invite,change]=useState(initial)
  const online=invite.startsWith('net-')
  const enabled=['http://127.0.0.1:8787','http://localhost:8787'].includes(location.origin)
  useEffect(()=>{
    function choose(){if(location.hash.startsWith('#friend='))change(location.hash.slice(8,658))}
    window.addEventListener('hashchange',choose,true)
    return ()=>window.removeEventListener('hashchange',choose,true)
  },[])
  if(!enabled)return children
  return <>
    <div className="pills">{(['manual','network'] as const).map((k,i)=><button key={k} aria-pressed={online===!!i} onClick={()=>change(i?'net-':'')}>{labels[k][i18n.language==='pt-PT'?1:0]}</button>)}</div>
    {online?<Network initial={invite.replace(/^net-/,'')}/>:children}
  </>
}
