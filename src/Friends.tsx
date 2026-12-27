import {useEffect,useRef,useState} from 'react'
import {useTranslation} from 'react-i18next'
import {alias,challenge,cheer,durations,rematch,socialPins,circleStore,createCircle,decide,forget,invite,pack,unpack,type Circle,type Message} from './circle'
import {Medal} from './Medal'
import {badges,prompts,type Objective} from './team'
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
  const [objective,aim]=useState<Objective>('highFive')
  const [days,setDays]=useState(7)
  const [expires,expire]=useState(0)
  const [,tick]=useState(0)
  const now=Date.now()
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
  const settings=useRef<HTMLDetailsElement>(null)
  useEffect(()=>{
    if(privacy&&state)settings.current?.querySelector('summary')?.focus()
  },[privacy,!!state])
  useEffect(()=>{
    if(!state)return
    const refresh=()=>tick(n=>n+1)
    const upcoming=[...state.rounds,...state.invitations,...state.replies].map(m=>m.expires)
    upcoming.push(expires,pending?.expires??0)
    const delay=upcoming.reduce((ms,time)=>time>now?Math.min(time-now,ms):ms,Infinity)
    if(!Number.isFinite(delay))return
    const timer=setTimeout(refresh,Math.min(delay,60000))
    document.addEventListener('visibilitychange',refresh)
    return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',refresh)}
  },[state,pending,expires,now])
  const date=(n:number)=>new Date(n).toLocaleString(i18n.language,{dateStyle:'medium',timeStyle:'short'})
  function left(n:number){
    const minutes=Math.ceil((n-now)/60000)
    if(minutes>1440)return t('manualDay',{count:Math.ceil(minutes/1440)})
    if(minutes>60)return t('manualHour',{count:Math.ceil(minutes/60)})
    return t('manualMinute',{count:Math.max(1,minutes)})
  }
  async function run(work:()=>Promise<void>,problem='localFail'){
    if(busy)return
    wait(true);warn('');report('')
    try{await work()}catch{warn(problem)}finally{wait(false)}
  }
  async function show(s:Circle,m:Message){
    display(await pack(s,m));expire(m.expires)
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
  const pins=state?socialPins(state):[]
  const prompt=prompts[objective]
  const task=pending?.action==='cheer'?pending.objective??'highFive':undefined
  const replyTo=state?.rounds.find(r=>r.id===pending?.id)
  return <section className="circle">
    <div className="circleHead"><div><small>{t('circleStep')}</small><h1>{t('friends')}</h1>
      {state?<b>{alias(state.me)}</b>:<p>{t('circleIntro')}</p>}</div><div className="friendsArt"><Medal motif="toast" tier={1}/><Medal motif="link"/></div></div>
    {error&&<p role="alert">{t(error)}</p>}
    {!state?busy?<p>{t('readLocal')}</p>:<div className="firstContact">
      <div><h2>{t('invitePeople')}</h2><p>{t(privacy?'activationNote':'firstContactStep')}</p>
        <button onClick={()=>run(async()=>set(await circleStore(await createCircle())))}>{t('createCircle')} <span aria-hidden="true">→</span></button></div>
      <div><p>{t('manualSummary')}</p>
        <details><summary>{t('codeSafety')}</summary><p>{t('sendTip')}</p><p>{t('circlePrivacy')}</p></details></div>
    </div>:<fieldset disabled={busy}>
      {!state.friends.length&&<div className="contactHint"><Medal motif="postcard"/><b>{t('friendEmpty')}</b></div>}
      <div className="exchange">
        <button onClick={()=>change(invite)}>{t('makeInvite')} <span aria-hidden="true">＋</span></button>
        <form onSubmit={e=>{e.preventDefault();void run(async()=>{display('');review(await unpack(state,input))},'badCode')}}>
          <input required maxLength={650} autoComplete="off" spellCheck={false} aria-label={t('pasteFriend')} placeholder={t('pasteFriend')} value={input} onChange={e=>{write(e.target.value);review(undefined)}}/>
          <button>{t('readCode')}</button>
        </form>
      </div>
      {(pending&&pending.expires<=now||code&&expires<=now)&&<p role="status">{t('manualExpired')}</p>}
      {pending&&pending.expires>now&&<article className="sendCode">
        <h2>{t(({friend:'friendAsk',cheer:'cheerAsk',yes:'replyYes',no:'replyNo'})[pending.action])}</h2>
        <div className="mini"><Medal motif="postcard"/><b>{alias(pending.from)} · {t('circleExpiry')} {date(pending.expires)}</b></div>
        {replyTo&&<b>{t(prompts[replyTo.objective??'highFive'].name)}</b>}
        {task&&<><b>{t(prompts[task].name)}</b>
          <p>{t(({highFive:'manualFive',gratitude:'manualThanks',resetBreak:'manualRest'})[task])} {t('manualCredit')}</p></>}
        <div className="pills">
          <button onClick={()=>change(s=>decide(s,pending,true))}>{t(task&&task!=='highFive'?prompts[task].action:['yes','no'].includes(pending.action)?'recordReply':'acceptAsk')}</button>
          {pending.action!=='no'&&<button onClick={()=>change(s=>decide(s,pending,false))}>{t('declineAsk')}</button>}
          <button onClick={()=>change(s=>forget(s,pending.from,true))}>{t('ban')}</button>
        </div></article>}
      {code&&expires>now&&<article className="sendCode"><h2>{recipient?t('sendTo')+' '+recipient:t('outgoing')}</h2><p>{t(kind==='cheerHelp'?'manualDelivery':kind)}</p>
        <textarea readOnly value={code} aria-label={t('outgoing')} onFocus={e=>e.target.select()}/>
        <div className="pills"><button onClick={()=>copy(code)}>{t('copyCode')}</button>
        {location.protocol!=='file:'&&<button onClick={()=>copy(link)}>{t('copyURL')}</button>}
        <button onClick={()=>{display('');report('')}}>{t('closeCode')}</button></div></article>}
      <span role="status">{notice&&t(notice)}</span>
      {!!state.friends.length&&<>
        <h2>{t('cheerTitle')}</h2><details><summary>{t('proof')}</summary><p>{t('cheerHelp')}</p></details>
        <div className="manualPlan">
          <label>{t('roundGoal')}<select value={objective} onChange={e=>aim(e.target.value as Objective)}>
            {Object.entries(prompts).map(([k,p])=><option key={k} value={k}>{t(p.name)}</option>)}
          </select></label>
          <label>{t('roundLength')}<select value={days} onChange={e=>setDays(Number(e.target.value))}>
            {durations.map(n=><option key={n}>{n}</option>)}
          </select></label>
          <div className="manualPrize"><Medal motif={prompt.art}/><div><small>{t('roundPrize')}</small><b>{t(prompt.prize)}</b></div></div>
        </div>
        {state.friends.map(id=><div className="member" key={id}>
          <label><input type="checkbox" checked={team.includes(id)} disabled={team.length>=6&&!team.includes(id)} onChange={()=>pick(team.includes(id)?team.filter(k=>k!==id):[...team,id])}/><Medal motif={badges[id.charCodeAt(0)%badges.length]!}/>{alias(id)}</label>
          <details><summary>{t('settings')}</summary>
            <p>{t('forgetHelp')}</p>
            <button onClick={()=>change(s=>forget(s,id,false))}>{t('dropFriend')}</button>
            <button onClick={()=>change(s=>forget(s,id,true))}>{t('ban')}</button>
          </details></div>)}
        <button disabled={!team.length} onClick={()=>change(s=>{const r=challenge(s,team,objective,days);return cheer(s,r,team[0]!)})}>{t('startRound')} · {team.length}</button>
        <details><summary><span>{t('badgeLabel')}</span> · {pins.filter(p=>p.earned).length}/{pins.length}</summary>
          <p>{t('manualAwards')}</p>
          <div className="manualPins">{pins.map(p=><div key={p.key} className="manualPrize">
            <Medal motif={p.motif} tier={p.earned?2:0} locked={!p.earned}/>
            <div><small>{p.earned?'✓ ':''}{t(p.earned?'unlocked':'locked')}</small><b>{t(p.key)}</b><p>{t(p.key+'Rule')}</p></div>
          </div>)}</div>
        </details>
      </>}
      {!!state.rounds.length&&<h2>{t('roundHistory')}</h2>}
      {state.rounds.map(r=>{
        const complete=r.yes.length===r.team.length
        const ended=r.expires<=now||r.no.length>0
        const definition=prompts[r.objective??'highFive']
        return <article className="chain" key={r.id}>
          <div className="manualPrize"><Medal motif={definition.art} locked={!complete}/>
            <div><small>{t('manualTeam')}</small><h3>{t(definition.name)}</h3>
              {complete&&<><b>✓ {t(definition.prize)}</b><p>{t(definition.quip)}</p></>}
            </div>
          </div>
          <b>{t(complete?'chainWon':ended?'roundEnd':'awaitReply')} · {r.yes.length}/{r.team.length}</b>
          <progress aria-label={t(definition.name)} value={r.yes.length} max={r.team.length}/>
          <p>{!complete&&!ended&&<strong>{left(r.expires)} · </strong>}{t('roundEnded',{date:date(r.expires)})}</p>
          {r.team.map(id=>r.yes.includes(id)||ended?<p key={id}>{r.yes.includes(id)?'✓':'–'} {alias(id)}</p>:
            <button className="link" key={id} onClick={()=>run(()=>show(state,cheer(state,r,id)))}>{t('sendTo')} {alias(id)}</button>)}
          {(complete||ended)&&<button onClick={()=>change(s=>{const next=rematch(s,r.id);return cheer(s,next,r.team[0]!)})}>{t('rematch')}</button>}
        </article>})}
      <details><summary>{t('codesList')} · {[...state.invitations,...state.replies].filter(m=>m.expires>now).length}</summary>
        {[...state.invitations,...state.replies].filter(m=>m.expires>now).map(m=><div key={m.id}>
          <button className="link" onClick={()=>run(()=>show(state,m))}>{m.action==='friend'?t('requestSent')+' '+m.id.slice(0,6):t('replySent')+' '+alias(m.to)} · {date(m.expires)}</button>
          {m.action==='friend'&&<button onClick={()=>change(s=>{s.invitations=s.invitations.filter(i=>i.id!==m.id)})}>{t('cancelInvite')}</button>}</div>)}
      </details>
      <details ref={settings} open={privacy}><summary>{t('friendHelp')}</summary><p>{t('circlePrivacy')}</p>
        <label><input type="checkbox" checked={state.paused} onChange={()=>change(s=>{s.paused=!s.paused})}/>{t('pauseFriends')}</label>
        <p>{t('forgetHelp')}</p>
        {!!state.blocked.length&&<h2>{t('blockedUsers')}</h2>}
        {state.blocked.map(id=><button key={id} onClick={()=>change(s=>{s.blocked=s.blocked.filter(k=>k!==id)})}>{t('unban')} {alias(id)}</button>)}
        <button className="danger" onClick={()=>{if(confirm(t('eraseConfirm')))void run(async()=>{
          await circleStore(state,true);set(undefined);display('');review(undefined);pick([]);write('')
        })}}>{t('eraseFriends')}</button>
      </details>
    </fieldset>}
  </section>
}
