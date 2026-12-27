import {useState} from 'react'
import {useTranslation} from 'react-i18next'

const choices={
  goal:['autoPace','gentle','regularity'],
  style:['soloStyle','pastStyle','eventStyle','teamStyle']
}
export function useIntent(sample:boolean){
  const prefix=sample?'arena.demo.':'arena.personal.'
  function read(k:keyof typeof choices){
    try{
      const value=localStorage.getItem(prefix+k)
      if(value&&choices[k].includes(value))return value
    }catch{ /* device storage unavailable */ }
    return choices[k][0]!
  }
  const [values,set]=useState(()=>({goal:read('goal'),style:read('style')}))
  function update(k:keyof typeof choices,v:string){
    set(previous=>({...previous,[k]:v}))
    try{localStorage.setItem(prefix+k,v)}catch{ /* tab only */ }
  }
  return {...values,update}
}
export type Intent=ReturnType<typeof useIntent>

export function IntentFields({intent}:{intent:Intent}){
  const {t}=useTranslation()
  return <div className="intent">
    {(['goal','style'] as const).map(k=><label key={k}>{t(k+'Prompt')}
      <select value={intent[k]} onChange={e=>intent.update(k,e.target.value)}>
        {choices[k].map(value=><option key={value} value={value}>{t(value)}</option>)}
      </select>
    </label>)}
    <p>{t('intentNote')}</p>
  </div>
}
