const path={
  odometer:'M-70 40V5A70 70 0 0 1 70 5V40Z',
  rings:'M-82 -9H78V9H-82Z',
  helm:'M0 -66L65 0 0 66 -65 0Z',
  stampBook:'M-62 -72H50L67 -52V68H-62Z',
  echoDeck:'M-76 -40H-32L22 -72V72L-32 40H-76Z',
  compassRose:'M0 -84L18 -20 68 -38 28 4 74 40 14 24 0 84 -16 26 -68 38 -27 -1 -70 -42 -18 -21Z',
  bridge:'M-85 38V-46H-63V-12Q0 28 63 -12V-46H85V38H64V12H-63V38Z',
  sundial:'M-79 26L0 -77 79 26 0 63Z',
  relay:'M-65 61L-43 -74 -20 -70 -24 -52Q11 -84 69 -46L52 9Q22 -11 -34 11L-42 68Z',
  mixTape:'M-76 -50H76V56H-76Z',
  confetti:'M-70 70L-41 -42 42 39Z',
  parcel:'M-63 -16H62V66H-63ZM-72 -36H72V-8H-72Z',
  lantern:'M-34 -62H34Q91 0 34 62H-34Q-91 0 -34 -62Z',
  clover:'M0 9C-100 70 -91 -52 -28 -23C-66 -99 61 -93 28 -21C98 -67 100 59 20 24L-1 75 -19 70Z',
  hourglass:'M-53 -68H53Q55 -22 14 0Q52 21 55 68H-53Q-52 21 -14 0Q-55 -22 -53 -68Z',
  tent:'M-84 56L-14 -64 24 -64 83 56Z',
  sunset:'M-71 15A71 71 0 0 1 71 15Z',
  bookStack:'M-63 -62H65V-22H-63ZM-76 -18H56V20H-76ZM-58 24H72V63H-58Z',
  rainbow:'M-80 32A80 80 0 0 1 80 32H41A41 41 0 0 0 -41 32Z',
  bell:'M-67 38Q-43 21 -45 -12A45 45 0 0 1 45 -12Q43 21 67 38Z',
  kite:'M0 -81L63 -23 0 56 -64 -23Z',
  switchback:'M-90 53L-38 -46 -12 -3 20 -70 88 53Z',
  puzzle:'M-55 -55H-14A19 19 0 1 1 14 -55H55V-12A18 18 0 1 0 55 12V55H-55Z',
  snowglobe:'M-38 44A62 62 0 1 1 38 44L57 70H-57Z',
  firefly:'M-7 0C-108 -100 -93 50 -22 21L0 72 22 21C93 50 108 -100 7 0Z',
  anchor:'M-9 -32H9V35L55 7 40 -3 77 -13 71 32 61 24 0 72 -61 24 -72 33 -78 -13 -40 -3 -55 7 -9 35Z'
}
export type Scene=keyof typeof path
export function isScene(m:string):m is Scene{return Object.hasOwn(path,m)}
const cream='#fff4d8',coral='#ff815c',mint='#bafa62',blue='#6ddcf6'
export function SceneArt({m,tier,c}:{m:Scene,tier:number,c:string}){
  const special=['rings','helm','stampBook','bridge','sundial','relay','mixTape','echoDeck','compassRose','odometer'].includes(m)
  return <>
    {special&&tier>=1&&<path d="M-65 46L-79 80 -46 72 -30 91 -12 48M65 46L79 80 46 72 30 91 12 48" fill={c}/>}
    {special&&tier>=2&&<path d="M-65 -43L-80 -79 -51 -70 -36 -92 -20 -60M32 -65L45 -88 53 -67 80 -73 65 -46" fill="#ffdb58"/>}
    <path d={path[m]} fill={special?c:['clover','tent','puzzle','kite'].includes(m)?mint:['snowglobe','anchor','hourglass','bookStack'].includes(m)?blue:coral}/>
    {m==='rings'&&<>
      {[-1,1].map(i=><g key={i} transform={'scale('+i+' 1)'}><rect x="44" y="-48" width="21" height="96" rx="8" fill={blue}/><rect x="65" y="-31" width="16" height="62" rx="6" fill={c}/></g>)}
      <ellipse cx="-5" cy="3" rx="25" ry="48" stroke="#ffe05e" fill="none" strokeWidth="13" transform="rotate(22)"/>
      <path d="M-7 -50L5 -69H28L40 -49 15 -29Z" fill={cream}/></>}
    {m==='odometer'&&<><path d="M-51 3L-38 6M-32 -36L-24 -22M3 -50V-31M46 -28L35 -15M52 5H43" strokeWidth="9"/><path d="M-12 23L32 -24 9 23Z" fill={coral}/><circle cy="20" r="13" fill={cream}/></>}
    {m==='anchor'&&<circle cy="-53" r="22" fill="none" stroke={cream} strokeWidth="13"/>}
    {m==='bell'&&<><path d="M0 -68V-59M-32 56H32" strokeWidth="14" stroke={cream}/><circle cy="53" r="13" fill="#ffda59"/></>}
    {m==='kite'&&<path d="M0 -78V52Q-60 39 -56 80M-60 -23H59" fill="none"/>}
    {m==='helm'&&<><circle r="49" fill={blue}/><path d="M-72 0H72M0 -72V72M-49 -49L49 49M49 -49L-49 49"/><circle r="22" fill={c}/></>}
    {m==='stampBook'&&<><path d="M-44 -49H24M-44 -26H36"/>{[-31,18].map(x=><circle key={x} cx={x} cy="23" r="18" fill={mint}/>)}</>}
    {m==='sundial'&&<path d="M-43 24L0 -47V34L50 22Z" fill={cream}/>}
    {m==='echoDeck'&&<path d="M40 -39Q70 0 40 39M59 -56Q103 0 59 56" stroke={mint} strokeWidth="11" fill="none"/>}
    {m==='mixTape'&&<><rect x="-62" y="-35" width="124" height="55" rx="13" fill={cream}/>{[-32,32].map(x=><circle key={x} cx={x} cy="-8" r="17" fill={coral}/>)}<path d="M-41 51L-28 31H28L41 51Z" fill={blue}/></>}
    {m==='compassRose'&&<path d="M-28 43L-14 -4 28 -43 13 8Z" fill={coral}/>}
    {m==='relay'&&<path d="M-14 -35Q14 -58 43 -36L37 -17Q14 -32 -19 -15Z" fill={cream}/>}
    {m==='bridge'&&<path d="M-79 -39Q0 -115 79 -39M-76 58H56" fill="none" stroke={blue} strokeWidth="11"/>}
    {m==='hourglass'&&<path d="M-34 -38H34L0 0 -36 57H36L0 0Z" fill="#ffdc68"/>}
    {m==='snowglobe'&&<path d="M-46 25L-5 -31 14 -1 21 -12 43 23ZM-36 45H37" fill={cream}/>}
    {m==='clover'&&<circle r="14" fill="#ffc650"/>}
    {m==='bookStack'&&<path d="M-51 -41H51M-61 1H43M-45 44H60" strokeWidth="14" stroke={cream}/>}
    {m==='tent'&&<path d="M-56 54L-13 -26 19 54ZM-14 -64L45 54" fill={coral}/>}
    {m==='switchback'&&<path d="M-29 54L12 21 -7 5 17 -31" fill="none" strokeWidth="13" stroke={cream}/>}
    {m==='rainbow'&&<path d="M-60 32A60 60 0 0 1 60 32" stroke={blue} fill="none" strokeWidth="12"/>}
    {m==='sunset'&&<path d="M-60 33H61M-40 53H35M-20 72H18" stroke={blue} strokeWidth="10"/>}
    {m==='parcel'&&<path d="M0 65V-33C-82 -95 3 -90 0 -33C-2 -90 82 -95 0 -33" stroke={cream} strokeWidth="15" fill="none"/>}
    {m==='lantern'&&<path d="M-24 -69H24M-24 69H24M-12 -49Q-39 0 -12 49M12 -49Q39 0 12 49" stroke={cream} fill="none"/>}
    {m==='firefly'&&<ellipse rx="23" ry="41" fill="#f3ff64"/>}
    {m==='puzzle'&&<path d="M-38 2L-15 26 22 -21" strokeWidth="12" stroke={coral} fill="none"/>}
    {m==='confetti'&&<path d="M-30 -55L-46 -79M0 -33L17 -76M24 -15L66 -58M42 8L78 3" stroke={mint} strokeWidth="12"/>}
  </>
}
