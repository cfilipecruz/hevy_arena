import {useEffect,useState} from 'react'
import {useTranslation} from 'react-i18next'

export function GuestQR({reference}:{reference:string}){
  const {t}=useTranslation()
  const [opened,show]=useState<string>()
  const visible=opened===reference
  const [image,set]=useState<{size:number;path:string}|'error'>()
  useEffect(()=>{
    if(!visible)return
    let active=true
    const timer=setTimeout(()=>{active=false;set('error')},12000)
    void import('uqr').then(({encode})=>{
      if(!active)return
      const {data,size}=encode(location.origin+'/?verify#receipt='+reference,{ecc:'M',border:4})
      const rows=data.map((row,y)=>row.map((ink,x)=>ink?'M'+x+' '+y+'h1v1h-1Z':'').join(''))
      set({size,path:rows.join('')})
    }).catch(()=>{if(active)set('error')}).finally(()=>clearTimeout(timer))
    return ()=>{active=false;clearTimeout(timer)}
  },[visible,reference])
  return <>
    <button type="button" aria-expanded={visible} onClick={()=>{set(undefined);show(visible?undefined:reference)}}>{t(visible?'closeQR':'showQR')}</button>
    {visible&&<div>
      {image==='error'?<p role="alert">{t('inspectionManual')}</p>:image?
        <svg className="guestQR" role="img" aria-label={t('guestQRLabel')}
          shapeRendering="crispEdges" viewBox={'0 0 '+image.size+' '+image.size}>
          <rect fill="white" width={image.size} height={image.size}/>
          <path fill="black" d={image.path}/>
        </svg>:<p role="status">{t('qrLoading')}</p>}
      <p>{t('guestQRScope')}</p>
    </div>}
  </>
}
