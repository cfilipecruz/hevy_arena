import {useState} from 'react'
import {useTranslation} from 'react-i18next'
import {rankFor,scores,threshold} from './lab/progression'
import {formatted,type Journal} from './journal'

export function ledger(book:Journal){
  let total=0,level=1
  const lines=[]
  for(const week of book.history.values()){
    for(const [index,day] of week.days.entries()){
      const gain=scores[index]??0
      const previous=level
      total+=gain
      while(total>=threshold(level+1))level++
      lines.push({day,index,gain,total,level,advanced:previous!==level,
        promotion:rankFor(level)!==rankFor(previous)?rankFor(level):null})
    }
  }
  return lines.reverse()
}

export function Ledger({book}:{book:Journal}){
  const {t,i18n}=useTranslation()
  const [count,more]=useState(7)
  const [only,filter]=useState(false)
  const [visible,show]=useState(false)
  const rows=visible?ledger(book).filter(row=>!only||row.advanced):[]
  return <details onToggle={e=>show(e.currentTarget.open)}>
    <summary>{t('ledger')}</summary>
    <label><input type="checkbox" checked={only} onChange={e=>{filter(e.target.checked);more(7)}}/>{t('levelOnly')}</label>
    {!rows.length&&<p>{t('noArchive')}</p>}
    {rows.slice(0,count).map(row=><div key={row.day} className="audit">
      <span>{formatted(row.day,i18n.language)}</span><strong className="xp">+{row.gain} XP</strong>
      <div>{row.gain?t('creditDay',{day:row.index+1}):t('capped')} · {row.total.toLocaleString(i18n.language)} XP</div>
      {row.advanced&&<small>{t('current',{level:row.level})}{row.promotion?' · '+t(row.promotion):''}</small>}
    </div>)}
    {count<rows.length&&<button className="link" onClick={()=>more(count+14)}>{t('older')}</button>}
  </details>
}
