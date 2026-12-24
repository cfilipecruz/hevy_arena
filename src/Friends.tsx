import {useEffect,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {alias,challenge,cheer,circleStore,createCircle,decide,forget,invite,pack,unpack,type Circle,type Message} from './circle'
import {Medal} from './Medal'
import {FriendModes} from './Network'
import './friends.css'

export function Friends({initial=''}:{initial?:string}){
  return <FriendModes initial={initial}><ManualFriends initial={initial}/></FriendModes>
}

function ManualFriends({initial}:{initial:string}){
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
  useEffect(()=>{circleStore().then(set).catch(()=>warn('localFail')).finally(()=>wait(false))},[])
  useEffect(()=>{
    function incoming(){
      if(!location.hash.startsWith('#friend='))return
      write(location.hash.slice(8,658));review(undefined);display('');report('');warn('')
      history.replaceState(null,'',location.pathname+'?circle')
    }
    window.addEventListener('hashchange',incoming)
    return ()=>window.removeEventListener('hashchange',incoming)
  },[])
  const date=(n:number)=>new Date(n).toLocaleDateString(i18n.language,{dateStyle:'medium'})
  async function run(work:()=>Promise<void>,problem='localFail'){
    if(busy)return
    wait(true);warn('');report('')
    try{await work()}catch{warn(problem)}finally{wait(false)}
  }
  async function show(s:Circle,m:Message){
    display(await pack(s,m))
    address(m.to==='any'?'':alias(m.to))
    describe(m.action==='friend'?'codeHelp':m.action==='cheer'?'cheerHelp':'returnCode')
    requestAnimationFrame(()=>document.querySelector<HTMLTextAreaElement>('.sendCode textarea')?.focus())
  }
  function change(edit:(s:Circle)=>Message|void){
    void run(async()=>{
      const next=structuredClone(state!)
      const msg=edit(next)
      await circleStore(next)
      set(next);review(undefined);write('');display('');pick([])
      if(msg)await show(next,msg)
      else if(pending)report('savedReply')
    })
  }
  async function copy(value:string){
    try{await navigator.clipboard.writeText(value);report('copiedCode')}catch{report('manualCopy')}
  }
  const link=location.origin+location.pathname+'?circle#friend='+code
  const won=state?.rounds.some(r=>r.team.length>1&&r.yes.length===r.team.length)
  return <section className="circle">
    <div className="circleHead"><div><small>{t('circleStep')}</small><h1>{t('friends')}</h1>
      {state?<b>{alias(state.me)}</b>:<p>{t('circleIntro')}</p>}</div><Medal motif="bag" tier={1}/></div>
    {error&&<p role="alert">{t(error)}</p>}
    {!state?busy?<p>{t('readLocal')}</p>:<><p>{t('circlePrivacy')}</p>
      <button onClick={()=>run(async()=>set(await circleStore(await createCircle())))}>{t('createCircle')}</button>
    </>:<fieldset disabled={busy}>
      <div className="exchange">
        <button onClick={()=>change(invite)}>{t('makeInvite')} <span aria-hidden="true">＋</span></button>
        <form onSubmit={e=>{e.preventDefault();void run(async()=>{display('');review(await unpack(state,input))},'badCode')}}>
          <input required maxLength={650} autoComplete="off" spellCheck={false} aria-label={t('pasteFriend')} placeholder={t('pasteFriend')} value={input} onChange={e=>{write(e.target.value);review(undefined)}}/>
          <button>{t('readCode')}</button>
        </form>
      </div>
      {pending&&<article className="sendCode">
        <h2>{t(({friend:'friendAsk',cheer:'cheerAsk',yes:'replyYes',no:'replyNo'})[pending.action])}</h2>
        <b>{alias(pending.from)} · {t('circleExpiry')} {date(pending.expires)}</b>
        <div className="pills">
          <button onClick={()=>change(s=>decide(s,pending,true))}>{t(['yes','no'].includes(pending.action)?'recordReply':'acceptAsk')}</button>
          {pending.action!=='no'&&<button onClick={()=>change(s=>decide(s,pending,false))}>{t('declineAsk')}</button>}
          <button onClick={()=>change(s=>forget(s,pending.from,true))}>{t('ban')}</button>
        </div></article>}
      {code&&<article className="sendCode"><h2>{recipient?t('sendTo')+' '+recipient:t('outgoing')}</h2>{kind!=='cheerHelp'&&<p>{t(kind)}</p>}
        <textarea readOnly value={code} aria-label={t('outgoing')} onFocus={e=>e.target.select()}/>
        <div className="pills"><button onClick={()=>copy(code)}>{t('copyCode')}</button>
        {location.protocol!=='file:'&&<button onClick={()=>copy(link)}>{t('copyURL')}</button>}
        <button onClick={()=>{display('');report('')}}>{t('closeCode')}</button></div></article>}
      <span role="status">{notice&&t(notice)}</span>
      {!state.friends.length?<p>{t('friendEmpty')}</p>:<>
        <h2>{t('cheerTitle')}</h2><details><summary>{t('proof')}</summary><p>{t('cheerHelp')}</p></details>
        {state.friends.map(id=><div className="member" key={id}>
          <label><input type="checkbox" checked={team.includes(id)} disabled={team.length>=6&&!team.includes(id)} onChange={()=>pick(team.includes(id)?team.filter(k=>k!==id):[...team,id])}/>{alias(id)}</label>
          <details><summary>{t('settings')}</summary>
            <p>{t('forgetHelp')}</p>
            <button onClick={()=>change(s=>forget(s,id,false))}>{t('dropFriend')}</button>
            <button onClick={()=>change(s=>forget(s,id,true))}>{t('ban')}</button>
          </details></div>)}
        <button disabled={!team.length} onClick={()=>change(s=>{const r=challenge(s,team);return cheer(s,r,team[0]!)})}>{t('startRound')} · {team.length}</button>
        <details><summary>{t("badgeLabel")}</summary><div className="mini"><Medal motif="link" tier={0}/>{t('socialPin')}</div>
        {won&&<div className="mini"><Medal motif="crown"/>{t('chainPin')}</div>}</details>
      </>}
      {!!state.rounds.length&&<h2>{t('roundHistory')}</h2>}
      {state.rounds.map(r=>{
        const complete=r.yes.length===r.team.length
        const ended=r.expires<=Date.now()||r.no.length>0
        return <article className="chain" key={r.id}>
          <b>{t(complete?'chainWon':ended?'roundEnd':'awaitReply')} · {r.yes.length}/{r.team.length}</b>
          <p>{t('circleExpiry')} · {date(r.expires)}</p>
          {r.team.map(id=>r.yes.includes(id)||ended?<p key={id}>{r.yes.includes(id)?'✓':'–'} {alias(id)}</p>:
            <button className="link" key={id} onClick={()=>run(()=>show(state,cheer(state,r,id)))}>{t('sendTo')} {alias(id)}</button>)}
          {(complete||ended)&&<button onClick={()=>change(s=>{const next=challenge(s,r.team);return cheer(s,next,r.team[0]!)})}>{t('rematch')}</button>}
        </article>})}
      <details><summary>{t('codesList')}</summary>
        {[...state.invitations,...state.replies].filter(m=>m.expires>Date.now()).map(m=><div key={m.id}>
          <button className="link" onClick={()=>run(()=>show(state,m))}>{m.action==='friend'?t('requestSent')+' '+m.id.slice(0,6):t('replySent')+' '+alias(m.to)} · {date(m.expires)}</button>
          {m.action==='friend'&&<button onClick={()=>change(s=>{s.invitations=s.invitations.filter(i=>i.id!==m.id)})}>{t('cancelInvite')}</button>}</div>)}
      </details>
      <details><summary>{t('friendHelp')}</summary><p>{t('circlePrivacy')}</p>
        <label><input type="checkbox" checked={state.paused} onChange={()=>change(s=>{s.paused=!s.paused})}/>{t('pauseFriends')}</label>
        <p>{t('forgetHelp')}</p>
        {state.blocked.map(id=><button key={id} onClick={()=>change(s=>{s.blocked=s.blocked.filter(k=>k!==id)})}>{t('unban')} {alias(id)}</button>)}
        <button onClick={()=>{if(confirm(t('eraseConfirm')))void run(async()=>{
          await circleStore(state,true);set(undefined);display('');review(undefined);pick([]);write('')
        })}}>{t('eraseFriends')}</button>
      </details>
    </fieldset>}
  </section>
}
