import { useId } from 'react'

export function Mark() {
  return <strong className="mark"><svg width="44" height="36" viewBox="0 0 60 42" aria-hidden="true">
    <path fill="currentColor" d="M0 39 27 3h16l14 36H42l-3-9H24l8-10h4l-2-6-19 25z"/>
  </svg>ARENA</strong>
}

export type Motif = 'dawn' | 'night' | 'star' | 'summit' | 'bolt' | 'crown' | 'sun' | 'encore' | 'century' | 'year'
const glyphs = {
  encore: 'M-70 -55V9L-4 -15 -31 -27A40 40 0 1 1 4 25L-6 49A65 65 0 1 0 -52 -38Z',
  century: 'M-74 -50H-45V34H-74ZM-28 -50H15V34H-28ZM30 -50H73V34H30Z',
  year: 'M0 -80 62 -15 0 49 -62 -15ZM0 -42 -26 -15 0 12 26 -15Z',
  star: 'M0 -83 22 -36 76 -27 36 10 46 58 0 33 -46 58 -36 10 -76 -27 -22 -36Z',
  bolt: 'M4 -85H64L18 -22H55L-45 68 -17 0H-58Z',
  crown: 'M-76 -49 -33 -14 0 -71 33 -14 76 -49 56 26H-56ZM-54 35H54V48H-54Z',
  summit: 'M-84 39 -24 -54 -4 -24 17 -70 85 39H44L17 -10 0 22 -21 -7 -50 39Z',
  sun: 'M-54 -76H-22V-22H9V-61H40V-22H60V7H40V42H9V7H-54Z',
}
export function Medal({motif, legend}: {motif: Motif, legend: string}) {
  const id = useId()
  const paint = (name:string) => 'url(#' + id + name + ')'
  const sky = motif === 'dawn' || motif === 'night'
  return <svg className="medal" viewBox="-200 -200 400 410" aria-hidden="true">
    <defs>
      <linearGradient id={id+'metal'} x2="85%" y2="100%">
        {['#ffffdc','#d0ff60','#738c30','#efffbf','#a6dc35','#49601f','#d4ff76'].map((color,i)=>
          <stop key={color} offset={i/6} stopColor={color}/>)}
      </linearGradient>
      <linearGradient id={id+'sky'} x2="0%" y2="100%">
        <stop stopColor={motif==='night'?'#ffebc1':'#ffce75'}/><stop offset="1" stopColor="#ff6842"/>
      </linearGradient>
      <path id={id+'top'} d="M-139 0A139 139 0 0 1 139 0"/>
      <path id={id+'base'} d="M-155 0A155 155 0 0 0 155 0"/>
    </defs>
    <circle cy="7" r="189" fill="#455127"/>
    <circle r="189" fill={paint('metal')}/>
    <circle r="182" fill="#161c16"/>
    <circle r="177" fill="none" stroke={paint('metal')} strokeWidth="7" strokeDasharray="2 4.18"/>
    <circle r="168" fill="none" stroke={paint('metal')} strokeWidth="2"/>
    <circle r="125" fill="#101412" stroke={paint('metal')} strokeWidth="5"/>
    <g fill={paint('metal')} textAnchor="middle" fontSize="22" fontWeight="900" letterSpacing="5">
      <text><textPath href={'#'+id+'top'} startOffset="50%">★ ARENA ★</textPath></text>
      <text fontSize="18" letterSpacing="3"><textPath href={'#'+id+'base'} startOffset="50%">{legend.toUpperCase()}</textPath></text>
      {[-146,146].map(x=><path key={x} transform={'translate('+x+' 0)'} d="M0 -18 5 -5 15 0 5 5 0 18 -5 5 -15 0 -5 -5Z"/>)}
    </g>
    {sky ? <>
      {Array.from({length:15},(_,i)=><path key={i} transform={'translate(0 -10) rotate('+(i-7)*12+')'} d="M-2 -67 -1 -102 2 -67Z" fill="#cee787"/>)}
      {motif==='dawn' ? <circle cy="-11" r="58" fill={paint('sky')}/> :
        <path d="M12 -74A59 59 0 1 0 61 -6Q-5 -5 12 -74" fill={paint('sky')}/>}
      <path fill="#101412" d="M-110 8 -67 -35 -39 -5 5 -44 39 -10 56 -26 110 11 90 53H-90Z"/>
      <path fill={paint('metal')} d="M-110 15 -67 -29 -40 0 -68 -14 -60 0ZM-79 43 5 -38 67 21 29 1 6 -21 19 9 2 -2 -38 29 -21 6ZM39 -3 56 -20 108 16 56 -6 65 7Z"/>
    </> : <path fill={paint('sky')} d={glyphs[motif]}/>}
    <g stroke={paint('metal')} strokeWidth="10" strokeLinecap="round" fill="none">
      <path d="M-89 59Q0 45 89 59M-72 38V75M72 38V75M-85 49V67M85 49V67"/>
    </g>
    <path fill="#ff9562" d="M-27 90 0 82 27 90 0 99Z"/>
  </svg>
}
