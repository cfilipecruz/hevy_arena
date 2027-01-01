import {codeResults,socialAwards} from './socialAwards'
import {SocialShelf} from './SocialShelf'
import {useEffect,useRef,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {alias,challenge,cheer,circleStore,createCircle,decide,forget,invite,pack,unpack,type Circle,type Message} from './circle'
import {Medal} from './Medal'
import {badges} from './team'
import {FriendModes} from './Network'
import './friends.css'

export function Friends({initial='',privacy}:{initial?:string,privacy?:'manual'|'shared'}){
  return <FriendModes initial={initial} privacy={privacy==='shared'}><ManualFriends initial={initial} privacy={privacy==='manual'}/></FriendModes>
}

function ManualFriends({initial,privacy}:{initial:string,privacy:boolean}){
  const {t,i18n}=useTranslation()
  const [state,set]=useState<Circle>()
  const [busy,wait]=useState(true)
  const [error,warn]=useState('')
  const [input,write]=useState(initial)
  const [pending,review]=useState<Message>()
  const [code,display]=useState('')
  const [recipient,address]=useState('')
  const [kind,describe]=useState('')
  const [notice,report]=useState('')
  const [team,pick]=useState<string[]>([])
  const [attempt,retry]=useState(0)
  const [unread,failRead]=useState(false)
  const locked=useRef(false)
  useEffect(()=>{
    let active=true
    wait(true)
    failRead(false)
    circleStore().then(value=>{if(active)set(value)}).catch(()=>{if(active)failRead(true)})
      .finally(()=>{if(active)wait(false)})
    return ()=>{active=false}
  },[attempt])
  useEffect(()=>{
    function incoming(){
      if(!location.hash.startsWith('#friend='))return
      write(location.hash.slice(8,658));review(undefined);display('');report('');warn('')
      history.replaceState(null,'',location.pathname+'?circle')
    }
    window.addEventListener('hashchange',incoming)
    return ()=>window.removeEventListener('hashchange',incoming)
  },[])
  const settings=useRef<HTMLDetailsElement>(null)
  useEffect(()=>{
    if(privacy&&state)settings.current?.querySelector('summary')?.focus()
  },[privacy,!!state])
  const date=(n:number)=>new Date(n).toLocaleDateString(i18n.language,{dateStyle:'medium'})
  async function run(work:()=>Promise<void>,problem='localFail'){
    if(busy||locked.current||unread)return
    locked.current=true
    wait(true);warn('');report('')
    try{await work()}catch{warn(problem)}finally{locked.current=false;wait(false)}
  }
  async function show(s:Circle,m:Message){
    display(await pack(s,m))
    address(m.to==='any'?'':alias(m.to))
    describe(m.action==='friend'?'firstContactStep':m.action==='cheer'?'cheerHelp':'returnCode')
    requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('.sendCode textarea')?.focus())
  }
  function change(edit:(s:Circle)=>Message|void){
    void run(async()=>{
      if(!state)return
      const next=structuredClone(state)
      const msg=edit(next)
      await circleStore(next)
      set(next);review(undefined);write('');display('');pick([])
      if(msg)await show(next,msg)
      else if(next.invitations.length<state.invitations.length&&!pending)report('inviteCancelled')
      else if(next.blocked.length>state.blocked.length)report('contactBlocked')
      else if(next.friends.length<state.friends.length)report('contactRemoved')
      else if(pending?.action==='yes'||pending?.action==='no')report('savedReply')
    })
  }
  async function copy(value:string){
    try{await navigator.clipboard.writeText(value);report('copiedCode')}catch{report('manualCopy')}
  }
  const link=location.origin+location.pathname+'?circle#friend='+code
  const awards=state&&socialAwards(state.friends.length,codeResults(state))
  const answered=state?.rounds.filter(r=>r.yes.length||r.no.length)??[]
  const latest=answered[0]
  const update=answered.map(r=>[r.id,r.yes.length,r.no.length].join('.')).join('|')
  function focusRound(id:string){
    const row=document.getElementById('private-'+id)
    row?.focus()
    row?.scrollIntoView({block:'center'})
  }
  const activeCodes=state?[...state.invitations,...state.replies].filter(m=>m.expires>Date.now()):[]
  async function checkCode(){
    const current=state??await createCircle()
    display('');review(undefined)
    let message:Message
    try{message=await unpack(current,input.trim())}catch{warn('badCode');return}
    if(!state)set(await circleStore(current))
    review(message)
    requestAnimationFrame(()=>document.querySelector<HTMLElement>('.sendCode h2')?.focus())
  }
  return <section className="circle">
    <div className="circleHead"><div><small>{t('circleStep')}</small><h1>{t('friends')}</h1>
      {state?<b>{alias(state.me)}</b>:<p>{t('circleIntro')}</p>}</div><div className="friendsArt"><Medal motif="toast" tier={1}/><Medal motif="link"/></div></div>
    {unread?<><p role="alert">{t('visitStorage')}</p>
      <button onClick={()=>retry(n=>n+1)}>{t('retry')}</button></>:
      !state&&busy?<p role="status">{t('readLocal')}</p>:<fieldset disabled={busy}>
      {!state&&privacy?<div className="firstContact"><div><p>{t('activationNote')}</p>
        <button onClick={()=>run(async()=>set(await circleStore(await createCircle())))}>{t('createCircle')}</button></div></div>:<>
      <h2>{t('myContacts')}</h2>
      {!state?.friends.length&&!pending&&<div className="contactHint"><Medal motif="postcard"/><b>{t(activeCodes.some(m=>m.action==='friend')?'waitingInvite':'friendEmpty')}</b></div>}
      {!!state?.friends.length&&<>
        <p>{t('pickTeamHint')}</p>
        {state.friends.map(id=><div className="member" key={id}>
          <label><input type="checkbox" checked={team.includes(id)} disabled={team.length>=6&&!team.includes(id)} onChange={()=>pick(team.includes(id)?team.filter(k=>k!==id):[...team,id])}/><Medal motif={badges[id.charCodeAt(0)%badges.length]!}/>{alias(id)}</label>
          <details><summary>{t('settings')}</summary>
            <p>{t('forgetHelp')}</p>
            <button onClick={()=>change(s=>forget(s,id,false))}>{t('dropFriend')}</button>
            <button onClick={()=>change(s=>forget(s,id,true))}>{t('ban')}</button>
          </details></div>)}
      </>}
      <h2>{t('invitationDesk')}</h2>
      {!state?.friends.length?<ol className="inviteSteps">
          <li>{t('makeInvite')}</li><li>{t('inviteGuide')}</li><li>{t('inviteFinish')}</li>
        </ol>:<p>{t('exchangeSteps')}</p>}
      <div className="exchange">
        <button onClick={()=>run(async()=>{
          const next=state?structuredClone(state):await createCircle()
          const message=invite(next)
          await circleStore(next)
          set(next);review(undefined);write('')
          await show(next,message)
        })}>{t('makeInvite')} <span aria-hidden="true">＋</span></button>
        <form onSubmit={e=>{e.preventDefault();void run(checkCode)}}>
          <label htmlFor="friend-code"><strong>{t('acceptInvitation')}</strong><br/>{t('enterInvite')}</label>
          <input id="friend-code" required maxLength={650} autoComplete="off" spellCheck={false} aria-label={t('pasteFriend')} placeholder={t('pasteFriend')} value={input} onChange={e=>{write(e.target.value);review(undefined);warn('');display('');report('')}}/>
          <button>{t('readCode')}</button>
        </form>
      </div>
      </>}

      {busy&&<progress aria-label={t('workingLocal')}/>}
      {!code&&<span role="status">{notice&&t(notice)}</span>}
      {error&&<p role="alert">{t(error)}</p>}
      {!state&&!privacy&&<><h2>{t('cooperative')}</h2><p>{t('needContact')}</p></>}
      {!state?<><p>{t('manualSummary')}</p><details><summary>{t('codeSafety')}</summary><p>{t('circlePrivacy')}</p></details></>:<>
      {pending&&<article className="sendCode">
        <h2 tabIndex={-1}>{t(({friend:'friendAsk',cheer:'cheerAsk',yes:'replyYes',no:'replyNo'})[pending.action])}</h2>
        <div className="mini"><Medal motif="postcard"/><b>{alias(pending.from)} · {t('circleExpiry')} {date(pending.expires)}</b></div>
        <div className="pills">
          <button onClick={()=>change(s=>decide(s,pending,true))}>{t(['yes','no'].includes(pending.action)?'recordReply':'acceptAsk')}</button>
          {pending.action!=='no'&&<button onClick={()=>change(s=>decide(s,pending,false))}>{t('declineAsk')}</button>}
          <button onClick={()=>change(s=>forget(s,pending.from,true))}>{t('ban')}</button>
        </div></article>}
      {code&&<article className="sendCode"><h2>{recipient?t('sendTo')+' '+recipient:t('outgoing')}</h2><p>{t(kind)}</p>
        <span role="status">{notice&&t(notice)}</span>
        <textarea readOnly value={code} aria-label={t('outgoing')} onFocus={e=>e.target.select()}/>
        <div className="pills"><button onClick={()=>run(()=>copy(code))}>{t('copyCode')}</button>
        {location.protocol!=='file:'&&<button onClick={()=>run(()=>copy(link))}>{t('copyURL')}</button>}
        {typeof navigator.share==='function'&&<button onClick={()=>run(async()=>{
          try{await navigator.share({text:link})}
          catch(error){if(!(error instanceof DOMException&&error.name==='AbortError'))report('manualCopy')}
        })}>{t('shareInvite')}</button>}
        <button onClick={()=>{display('');report('')}}>{t('closeCode')}</button></div></article>}
      {!!activeCodes.length&&<details className="openInvites"><summary>{t('codesList')} · {activeCodes.length}</summary>
        {activeCodes.map(m=><div key={m.id}>
          <button className="link" onClick={()=>run(()=>show(state,m))}>{m.action==='friend'?t('waitingStatus')+' '+m.id.slice(0,6):t('replySent')+' '+alias(m.to)} · {date(m.expires)}</button>
          {m.action==='friend'&&<button onClick={()=>change(s=>{s.invitations=s.invitations.filter(i=>i.id!==m.id)})}>{t('cancelInvite')}</button>}</div>)}
      </details>}
      <h2>{t('cooperative')}</h2>
      {!state.friends.length?<p>{t('needContact')}</p>:<>
        <h3>{t('cheerTitle')}</h3><p>{t('cheerHelp')}</p>
        <button disabled={!team.length} onClick={()=>change(s=>{const r=challenge(s,team);return cheer(s,r,team[0]!)})}>{t('startRound')} · {team.length}</button>
        {latest&&update!==state.readSummary&&<div role="status">
          <button className="link" onClick={()=>focusRound(latest.id)}>{t('newReplies',{count:answered.reduce((n,r)=>n+r.yes.length+r.no.length,0)})}</button>
          <button onClick={()=>change(s=>{s.readSummary=update})}>{t('readUpdates')}</button>
        </div>}
        {awards&&<SocialShelf awards={awards} inspect={focusRound}/>}
      </>}
      {!!state.rounds.length&&<h2>{t('roundHistory')}</h2>}
      {state.rounds.map(r=>{
        const complete=r.yes.length===r.team.length
        const ended=r.expires<=Date.now()||r.no.length>0
        return <article className="chain" id={'private-'+r.id} tabIndex={-1} key={r.id}>
          <b>{t(complete?'chainWon':ended?'roundEnd':'awaitReply')} · {r.yes.length}/{r.team.length}</b>
          <progress aria-label={t('cheerTitle')} value={r.yes.length} max={r.team.length}/>
          <p>{t('circleExpiry')} · {date(r.expires)}</p>
          {r.team.map(id=>r.yes.includes(id)||ended?<p key={id}>{r.yes.includes(id)?'✓':'–'} {alias(id)}</p>:
            <button className="link" key={id} onClick={()=>run(()=>show(state,cheer(state,r,id)))}>{t('sendTo')} {alias(id)}</button>)}
          {(complete||ended)&&<button onClick={()=>change(s=>{const next=challenge(s,r.team);return cheer(s,next,r.team[0]!)})}>{t('rematch')}</button>}
        </article>})}
      <details ref={settings} open={privacy}><summary>{t('friendHelp')}</summary><p>{t('circlePrivacy')}</p>
        <label><input type="checkbox" checked={state.paused} onChange={()=>change(s=>{s.paused=!s.paused})}/>{t('pauseFriends')}</label>
        <p>{t('forgetHelp')}</p>
        {!!state.blocked.length&&<h2>{t('blockedUsers')}</h2>}
        {state.blocked.map(id=><button key={id} onClick={()=>change(s=>{s.blocked=s.blocked.filter(k=>k!==id)})}>{t('unban')} {alias(id)}</button>)}
        <button className="danger" onClick={()=>{if(confirm(t('eraseConfirm')))void run(async()=>{
          await circleStore(state,true);set(undefined);display('');review(undefined);pick([]);write('')
        })}}>{t('eraseFriends')}</button>
      </details>
    </>}
    </fieldset>}
  </section>
}
