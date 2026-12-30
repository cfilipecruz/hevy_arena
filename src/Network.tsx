import {SocialShelf} from './SocialShelf'
import {inboxResults,socialAwards} from './socialAwards'
import {useEffect,useRef,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {badges as pins,finished,prompts,type Person,type Round} from './team'
import {useInbox,call,autoUpdates,sharedAvailable,sortTurns,type Jump,type InboxState as State} from './Inbox'
import {Composer,TeamCard,useRoundClock} from './TeamRounds'
import {Medal} from './Medal'

const labels={
  network:['Shared inbox','Caixa partilhada'],manual:['Manual codes','Códigos manuais'],
  handle:['You can choose the same name you use on Hevy. Arena names are self-chosen and unverified. Confirm with your friend before accepting.','Podes usar o mesmo nome que usas no Hevy. Os nomes Arena são escolhidos por cada pessoa, sem verificação. Confirma com o teu amigo antes de aceitar.'],
  exact:['Search by exact Arena name. Only people who allow search appear.','Procura pelo nome Arena exato. Só aparecem pessoas que permitem a pesquisa.'],
  active:['Open rounds','Rondas abertas'],copied:['Copied','Copiado'],
  inviteNote:['Local test only. Use a second browser profile on this computer.','Teste local. Usa outro perfil de navegador neste computador.'],
  account:['Choose an Arena username','Escolhe um nome Arena'],
  explain:['Only your chosen name and badge are shared. Search starts off. This local test account lasts 30 days in this browser. Losing the cookie loses access. No Hevy data or automatic workout scores.','Só partilhas o nome e o emblema que escolheres. A pesquisa começa desativada. A conta de teste local dura 30 dias neste navegador. Se perderes o cookie, perdes o acesso. Sem dados do Hevy ou pontuação de treinos.'],
  name:['Username','Nome de utilizador'],format:['3–20 letters, digits or underscores. Start with a letter.','3–20 letras, algarismos ou sublinhados. Começa com uma letra.'],
  register:['Set up test inbox','Configurar caixa de teste'],refresh:['Refresh inbox','Atualizar caixa'],find:['Find by username','Procurar por nome'],send:['Send request','Enviar pedido'],
  missing:['No available match. Try an invitation.','Sem resultados disponíveis. Experimenta um convite.'],
  search:['Search','Pesquisar'],requests:['Requests','Pedidos'],pending:['Sent','Enviado'],incoming:['Incoming','Recebido'],
  byCode:['Use invitation code','Usar código de convite'],newCode:['Create invitation','Criar convite'],revoke:['Revoke invite','Revogar convite'],
  once:['One use. A new code replaces the last. Expires within seven days.','Uso único. Um código novo substitui o anterior. Expira no máximo em sete dias.'],
  findable:['Allow exact username search','Permitir pesquisa pelo nome exato'],appearance:['Badge for friends','Emblema para amigos'],
  failure:['Unavailable. Check your invitation, username or permissions and refresh.','Indisponível. Confirma o convite, nome ou permissões e atualiza.'],
  quest:['Team quest','Missão de equipa'],saved:['Updated','Atualizado'],removeInfo:['Removing or blocking deletes all shared rounds for everyone. Only group totals and the host name appear to guests.','Remover ou bloquear apaga as rondas em comum para todos. Os convidados só veem os totais do grupo e o nome de quem convidou.'],
  pin0:['Kettlebell','Kettlebell'],pin1:['Night owl','Coruja'],pin2:['Space cadet','Astronauta'],pin3:['Toast','Torrada'],
  buddy:['Official spotter','Ajudante oficial'],alerts:['Invitations','Convites'],access:['Device access ends','O acesso termina']
} as const
type Key=keyof typeof labels
export function Network({initial,embedded=false,entry}:{initial:string,embedded?:boolean,entry?:Jump|'privacy'}){
  const session=useInbox()
  const {t,i18n}=useTranslation()
  const l=(k:Key)=>labels[k][i18n.language==='pt-PT'?1:0]
  const [state,set]=useState<State>()
  const submitting=useRef(false)
  const [busy,wait]=useState(true)
  const [notice,report]=useState<Key>()
  const [code,display]=useState('')
  const [value,write]=useState(initial)
  const [result,found]=useState<Person|null>()
  const [team,pick]=useState<string[]>([])
  const [view,change]=useState<'inbox'|'quest'|'privacy'>(entry==='privacy'?'privacy':entry==='requests'?'inbox':embedded?'quest':'inbox')
  const [updates,notify]=useState(autoUpdates)
  const [composer,show]=useState(false)
  const [archive,review]=useState(entry==='roundArchive')
  const [historyFirst,prioritize]=useState(entry==='roundArchive')
  const inviteURL=location.origin+'/?circle#friend=net-'+code
  async function copy(text:string){
    try{await navigator.clipboard.writeText(text);report('copied')}catch{report(undefined);document.querySelector<HTMLInputElement>('.network input[readonly][value="'+text+'"]')?.select()}
  }
  function challenge(id?:string){
    pick(id?[id]:[]);show(true);change('quest')
    requestAnimationFrame(()=>document.querySelector<HTMLElement>('.network .compose summary')?.focus())
  }
  const date=(n:number)=>new Date(n*1000).toLocaleString(i18n.language,{dateStyle:'medium',timeStyle:'short'})
  const refresh=async()=>{
    const s=await call<State>('state')
    session?.authorize(s.me?.id)
    set(s.me?s:undefined);found(undefined)
    pick(ids=>ids.filter(id=>s.me&&s.peers.some(p=>p.accepted&&p.id===id)))
  }
  async function run(task:()=>Promise<void>){
    if(submitting.current)return
    submitting.current=true
    report(undefined);wait(true)
    try{await task();if(task!==refresh)report('saved')}catch{report('failure')}finally{submitting.current=false;wait(false)}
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
  const identity=state?.me.id
  useEffect(()=>{
    if(!identity||busy||!updates)return
    let cancelled=false,checking=false
    async function check(){
      if(document.hidden||checking)return
      checking=true
      try{
        const next=await call<State>('state')
        if(cancelled)return
        if(next.me?.id!==identity){session?.authorize(undefined);set(undefined);display('');found(undefined);pick([]);return}
        set(next)
        pick(ids=>ids.filter(id=>next.peers.some(p=>p.accepted&&p.id===id)))
      }catch{if(!cancelled)report('failure')}
      finally{checking=false}
    }
    const timer=setInterval(check,20000)
    document.addEventListener('visibilitychange',check)
    return ()=>{cancelled=true;clearInterval(timer);document.removeEventListener('visibilitychange',check)}
  },[identity,busy,updates])
  const act=(action:string,data:object={})=>run(async()=>{
    await call(action,data)
    if(['revoke','erase'].includes(action))display('')
    if(action==='request')write('')
    if(action==='decline')review(true)
    await refresh()
    if(action==='start'){prioritize(false);pick([]);show(false);change('quest')}
    if(action==='erase'){write('');change('inbox');pick([]);show(false)}
  })
  const nameInput=<input required aria-label={l('name')} placeholder={l('name')} name="username" pattern={state?'@?[a-zA-Z][a-zA-Z0-9_]{2,19}':'[a-zA-Z][a-zA-Z0-9_]{2,19}'} maxLength={state?21:20} onChange={()=>found(undefined)} autoComplete="off"/>
  const me=state?.me
  const contacts=state?.peers.filter(p=>p.accepted)??[]
  const requests=state?.peers.filter(p=>!p.accepted)??[]
  const incoming=requests.filter(p=>!p.outgoing).length
  const rounds=state?.quests??[]
  const now=useRoundClock(rounds)
  const past=rounds.filter(q=>finished(q,now))
  const active=rounds.filter(q=>!finished(q,now)).sort(sortTurns)
  const waiting=active.filter(q=>q.status==='waiting').length
  const awards=socialAwards(contacts.length,inboxResults(rounds))
  function inspectCup(id:string){
    review(true)
    requestAnimationFrame(()=>document.getElementById('shared-'+id)?.focus())
  }
  const latest=past[0]
  const Title=embedded?'h2':'h1'
  return <section className="network circle">
    <div className="circleHead"><div><small>{l('network')}</small><Title>{me?'@'+me.name:t('friends')}</Title>
      {me&&<div aria-live="polite">{l('alerts')} · {waiting+incoming}</div>}</div><Medal motif={pins[me?.badge??0]!}/></div>
    <div role="status">{busy?t('readLocal'):notice&&l(notice)}</div>
    {notice==='failure'&&!busy&&<button className="link" onClick={()=>void run(refresh)}>{t('retry')}</button>}
    <fieldset disabled={busy||notice==='failure'} hidden={!state&&(busy||notice==='failure')}>
      {!state?<><h2>{l('account')}</h2><p>{l('explain')}</p><p>{l('handle')}</p>
        <form className="exchange" onSubmit={e=>{e.preventDefault();void act('create',{name:String(new FormData(e.currentTarget).get('username')).toLowerCase()})}}>
          {nameInput}<span>{l('format')}</span><button>{l('register')}</button>
        </form></>:<>
        <div className="pills">
          <button aria-pressed={view==='inbox'} onClick={()=>change('inbox')}>{t('friends')}{incoming?' · '+incoming:''}</button>
          <button aria-pressed={view==='quest'} onClick={()=>{prioritize(false);change('quest')}}>{l('quest')} · {active.length}</button>
          <button aria-pressed={view==='privacy'} onClick={()=>change('privacy')}>{t('settings')}</button>
          <button onClick={()=>run(refresh)}>{l('refresh')} ↻</button>
        </div>
        {state.notice&&!state.notice.read&&(rounds.length>0||requests.length>0||contacts.length>0)&&<div role="status">
          <p>{t('friendChanges',{invitations:incoming,active:active.length,closed:past.length})}</p>
          <button onClick={()=>act('readUpdates',{key:state.notice?.key})}>{t('readUpdates')}</button>
        </div>}
        {view==='privacy'?<>
          <h2>{t('updatesLabel')}</h2>
          {session&&<label><input type="checkbox" checked={session.visible} onChange={()=>session.show(!session.visible)}/>{t('boardInbox')}</label>}
          <label><input type="checkbox" checked={updates} onChange={()=>{notify(!updates);try{sessionStorage.setItem('arena.inbox.poll',updates?'off':'on')}catch{ /* current visit only */ }}}/>{t('boardUpdates')}</label>
          <h2>{t('privacyLabel')}</h2><p>{l('handle')}</p>
          <label><input type="checkbox" checked={!!state.me.discover} onChange={()=>act('profile',{discover:!state.me.discover,badge:state.me.badge})}/>{l('findable')}</label>
          <label>{l('appearance')}<select value={state.me.badge} onChange={e=>act('profile',{discover:!!state.me.discover,badge:+e.target.value})}>
            {pins.map((pin,i)=><option key={pin} value={i}>{l(('pin'+i) as Key)}</option>)}</select></label>
          <p>{l('removeInfo')}</p>
          {!!state.blocked.length&&<h2>{t('blockedUsers')}</h2>}
          {state.blocked.map(p=><button key={p.id} onClick={()=>act('unblock',{id:p.id})}>{t('unban')} @{p.name}</button>)}
          <p>{l('access')} · {date(state.me.expires)}</p>
          <button className="danger" onClick={()=>{if(confirm(t('eraseConfirm')))void act('erase')}}>{t('eraseFriends')}</button>
        </>:view==='inbox'?<>
          {!!requests.length&&<h2>{l('requests')}</h2>}
          {requests.map(p=><div className="member" key={p.id}>
            <div className="requestName"><Medal motif={pins[p.badge]!}/><strong>@{p.name} · {l(p.outgoing?'pending':'incoming')}</strong></div>
            {!p.outgoing&&<button onClick={()=>act('accept',{id:p.id})}>{t('acceptAsk')}</button>}
            <button className="link" onClick={()=>act('remove',{id:p.id})}>{p.outgoing?t('backOut'):t('declineAsk')}</button>
            <button className="link" onClick={()=>act('block',{id:p.id})}>{t('ban')}</button>
          </div>)}
          <div className="friendSearch">
          <div className="contactHint"><Medal motif="postcard"/><div><h2>{t(!contacts.length?'emptyContacts':'invitePeople')}</h2><p>{l('exact')}</p></div></div>
          <form className="exchange" onSubmit={e=>{
            e.preventDefault()
            const name=String(new FormData(e.currentTarget).get('username')).trim().replace(/^@/,'').toLowerCase()
            found(undefined)
            void run(async()=>found((await call<{found:Person|null}>('find',{name})).found))
          }}>{nameInput}<button>{l('search')}</button></form>
          {result===null?<p>{l('missing')}</p>:result&&<button onClick={()=>act('request',{id:result.id})}>{l('send')} @{result.name}</button>}
          <details open={!!value||!!code}><summary>{l('byCode')}</summary>
            <form className="exchange" onSubmit={e=>{e.preventDefault();void act('request',{code:value.trim().split('net-').at(-1)})}}>
              <input required placeholder={t('pasteFriend')} aria-label={t('pasteFriend')} value={value} onChange={e=>write(e.target.value)} maxLength={320}/>
              <button>{l('send')}</button>
            </form>
            <button onClick={()=>run(async()=>display((await call<{code:string}>('invite')).code))}>{l('newCode')}</button>
            <button className="link" onClick={()=>act('revoke')}>{l('revoke')}</button>
            {code&&<div className="exchange">
              <input aria-label={t('copyCode')} readOnly value={code} onFocus={e=>e.target.select()}/>
              <button onClick={()=>copy(code)}>{t('copyCode')}</button>
              <input aria-label={t('copyURL')} readOnly value={inviteURL} onFocus={e=>e.target.select()}/>
              <button onClick={()=>copy(inviteURL)}>{t('copyURL')}</button>
            </div>}
            <p>{l('once')} {l('inviteNote')}</p>
          </details>
          </div>
          {!!contacts.length&&<><h2>{t('friends')} · {contacts.length}</h2><button onClick={()=>challenge()}>{t('roundNew')} →</button></>}
          {contacts.map(p=><div className="member" key={p.id}>
            <div className="mini"><Medal motif={pins[p.badge]!}/><b>@{p.name}</b></div>
            <button onClick={()=>challenge(p.id)}>{t('roundInviteLabel',{name:p.name})}</button>
            <details><summary>{t('settings')}</summary><p>{l('removeInfo')}</p>
              <button onClick={()=>act('remove',{id:p.id})}>{t('dropFriend')}</button>
              <button className="link" onClick={()=>act('block',{id:p.id})}>{t('ban')}</button>
            </details></div>)}
          {!!contacts.length&&<div className="mini"><Medal motif="link" tier={0}/>{l('buddy')}</div>}
        </>:<>
          {historyFirst?<button onClick={()=>{prioritize(false);review(false)}}>← {t('boardMore')}</button>:!contacts.length?<button onClick={()=>change('inbox')}>{l('find')}</button>:
            <Composer contacts={contacts} team={team} pick={pick} open={composer} show={show}
              start={setup=>act('start',setup)}/>}
          <div aria-live="polite">
            {latest&&!archive&&<div className="mini"><Medal motif={latest.progress===latest.total?'crown':'moon'}/>
              <b>{t(prompts[latest.objective].name)} · {t(latest.progress===latest.total?'roundWon':latest.declined?'roundDeclined':'roundTime')}</b></div>}
          </div>
          <SocialShelf awards={awards} inspect={inspectCup}/>
          {historyFirst?<h2>{t('boardArchive')} · {past.length}</h2>:!!past.length&&<button className="link" aria-expanded={archive} onClick={()=>review(!archive)}>{t('roundHistory')} · {past.length} {archive?'−':'+'}</button>}
          {historyFirst&&!past.length&&<p>{t('roundEmpty')}</p>}
          {!historyFirst&&!!active.length&&<h2>{l('active')} · {active.length}</h2>}
          {[...(historyFirst?[]:active),...(archive?past:[])].map(q=>
            <div key={q.id} tabIndex={-1} id={'shared-'+q.id}><TeamCard q={q} now={now} replay={q.host===state.me.id} move={action=>{
              if(action==='rematch'){
                const team=state.members.filter(m=>m.round_id===q.id).map(m=>m.member)
                void act('start',{objective:q.objective,days:(q.deadline-q.started)/86400,team})
              }else void act(action,{id:q.id})
            }}/></div>)}
        </>}
      </>}
    </fieldset>
  </section>
}

export function FriendModes({initial,children,privacy}:{initial:string,children:React.ReactNode,privacy:boolean}){
  const {t,i18n}=useTranslation()
  const [invite,change]=useState(privacy?'net-':initial)
  const online=invite.startsWith('net-')
  const enabled=sharedAvailable()
  useEffect(()=>{
    function choose(){if(location.hash.startsWith('#friend='))change(location.hash.slice(8,658))}
    window.addEventListener('hashchange',choose,true)
    return ()=>window.removeEventListener('hashchange',choose,true)
  },[])
  if(!enabled)return children
  return <>
    <div className="pills pageTabs friendModes" role="group" aria-label={t('connectChoice')}>{(['manual','network'] as const).map((k,i)=><button key={k} aria-pressed={online===!!i} onClick={()=>change(i?'net-':'')}>{labels[k][i18n.language==='pt-PT'?1:0]}</button>)}</div>
    {online&&<p className="modeNote">{t('testInboxNote')}</p>}
    {online?<Network entry={privacy&&invite==='net-'?'privacy':undefined} initial={invite.replace(/^net-/,'')}/>:children}
  </>
}
