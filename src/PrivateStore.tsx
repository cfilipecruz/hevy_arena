import {useTranslation} from 'react-i18next'
import {formatted} from './journal'
import {frames,type ShopAction,type rewards} from './rewardBook'

export type StoreProps={state:ReturnType<typeof rewards>,select:(action:ShopAction)=>void,busy:boolean}

export function PrivateStore({state,select,busy}:StoreProps){
  const {t,i18n}=useTranslation()
  const {credits,balance,purchases,enabled,worn}=state
  return <details>
    <summary>{t('reviewShop')} · {t('arenaBalance',{amount:Math.max(0,balance)})}</summary>
    <p>{t('cosmeticRule')}</p>
    {balance<0&&<p role="status">{t('correctedCoins',{amount:-balance})}</p>}
    <fieldset disabled={busy}>
      <legend>{t('portraitFrames')}</legend>
      {frames.map(frame=>{
        const owned=purchases.some(receipt=>receipt.item===frame.id)
        const wearing=worn?.id===frame.id
        return <div key={frame.id}>
          <b style={{borderInlineStart:'5px '+frame.edge+' '+frame.color,paddingInlineStart:8}}>{t(frame.id)}</b>
          {owned?<button disabled={!enabled.has(frame.id)} aria-pressed={wearing}
            onClick={()=>select({kind:'wearFrame',item:wearing?'':frame.id})}>
            {t(!enabled.has(frame.id)?'framePaused':wearing?'unframe':'wearFrame')}</button>:
            <button disabled={balance<frame.cost} onClick={()=>select({kind:'redeem',item:frame.id})}>
              {t('redeemFrame',{cost:frame.cost})}</button>}
        </div>
      })}
    </fieldset>
    <details>
      <summary>{t('coinHistory')}</summary>
      {!credits.length&&!purchases.length&&<p>{t('noCoins')}</p>}
      <ol>{purchases.map(row=><li key={row.item}>{formatted(row.week,i18n.language)} · {t(row.item)} −{frames.find(f=>f.id===row.item)!.cost}</li>)}</ol>
      <ol>{[...credits].reverse().map(week=><li key={week}>{formatted(week,i18n.language)} · {t('weeklyCoin')} +1</li>)}</ol>
    </details>
  </details>
}
