const path={
  festival:'M-75 -38H75V-12Q44 0 75 13V43H-75V14Q-44 0 -75 -14Z',
  constellation:'M0 -79L23 -24 80 -24 36 11 48 70 0 37 -48 70 -36 11 -80 -24 -23 -24Z',
  metronome:'M-47 64L-17 -68H17L47 64Z',
  shoes:'M-73 26L-38 -52 14 -33 17 5 72 22V47H-72Z',
  hammock:'M-81 -45Q0 24 81 -45Q0 127 -81 -45Z',
  megaphone:'M-69 -20L-19 -22 60 -65V41L-16 17 -2 65H-35L-49 14H-69Z',
  postcard:'M-81 -57H81V57H-81Z',
  film:'M-77 -56H77V56H-77Z',
  yinyang:'M0 -68A68 68 0 1 1 0 68A68 68 0 1 1 0 -68Z',
  cakeSlice:'M-64 -18L31 -57Q58 -43 65 -9V50H-64Z',
  chess:'M-38 43Q-1 35 -17 -11L-42 -23 -62 12 -79 -12 -42 -61 -15 -73 -12 -52Q44 -46 41 43ZM-54 44H56V67H-54Z',
  carousel:'M-75 -15L0 -71 75 -15ZM-61 40H61V58H-61Z',
  origami:'M-88 -10L88 -62 13 67 -8 19 -43 49 -46 7Z',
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
    <path d={path[m]} fill={special?c:['postcard','origami','chess','film'].includes(m)?cream:['festival','cakeSlice','carousel','constellation'].includes(m)?'#ffd15a':['clover','tent','puzzle','kite'].includes(m)?mint:['snowglobe','anchor','hourglass','bookStack'].includes(m)?blue:coral}/>
    {m==='festival'&&<path d="M35 -35V40M-39 -11H12M-39 9H-10" strokeDasharray="9 7"/>}
    {m==='constellation'&&<path d="M-65 -65L-30 -35 10 -54 55 -67M0 -13L-13 22 17 22Z" stroke={blue} fill={cream}/>}
    {m==='metronome'&&<><path d="M-8 43L63 -62" strokeWidth="12"/><path d="M18 -21L35 -42 56 -29 39 -5Z" fill={blue}/></>}
    {m==='shoes'&&<path d="M-72 30H65M-24 -21L4 -25M-28 -4L10 -7" strokeWidth="11" stroke={cream}/>}
    {m==='hammock'&&<><path d="M-77 -62V57M77 -62V57" stroke={mint} strokeWidth="12"/><path d="M-25 -64H4L-25 -33H4M21 -78H39L21 -58H39" stroke={cream} fill="none"/></>}
    {m==='megaphone'&&<path d="M-26 -21V19M35 -42V25" stroke={cream} strokeWidth="12"/>}
    {m==='postcard'&&<><path d="M-74 35L-38 -20 -10 35Z" fill={mint}/><path d="M19 -42H62V-14H19Z" fill={coral}/><path d="M12 9H61M12 28H46"/></>}
    {m==='film'&&<><path d="M-73 -42H75M-73 42H75" strokeWidth="11" strokeDasharray="11 10"/><path d="M-61 -24H-6V23H-61Z" fill={blue}/><path d="M8 -24H61V23H8Z" fill={coral}/></>}
    {m==='yinyang'&&<><path d="M0 -68A34 34 0 0 1 0 0A34 34 0 0 0 0 68A68 68 0 0 0 0 -68Z" fill={blue}/><circle cy="-34" r="13" fill={cream}/><circle cy="33" r="12"/></>}
    {m==='cakeSlice'&&<><path d="M-61 -14H61M-60 21H61" stroke={cream} strokeWidth="12"/><circle cx="11" cy="-47" r="19" fill={coral}/><path d="M10 -62L26 -81"/></>}
    {m==='chess'&&<><circle cx="-38" cy="-35" r="6"/><path d="M24 -26L8 -13M36 -6L16 9" stroke={coral}/></>}
    {m==='carousel'&&<><path d="M-52 -12V40M0 -12V40M52 -12V40"/><path d="M-65 11H-34M-12 25H13M35 10H67" strokeWidth="17" stroke={mint}/></>}
    {m==='origami'&&<path d="M-46 6L87 -60 -9 19 -43 48Z" fill={blue}/>}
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
    {m==='bridge'&&<path d="M-41 -60V-13M0 -74V-8M41 -60V-13" strokeWidth="7" stroke={cream}/>}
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
