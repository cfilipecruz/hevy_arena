import {SceneArt,isScene,type Scene} from './Scenes'


export function Mark() {
  return <strong className="mark"><svg width="44" height="36" viewBox="0 0 60 42" aria-hidden="true">
    <path fill="currentColor" d="M0 39 27 3h16l14 36H42l-3-9H24l8-10h4l-2-6-19 25z"/>
  </svg>ARENA</strong>
}

const glyphs = {
  siesta:'M-49 14A49 49 0 0 1 49 14ZM-53 24H53V34H-53ZM-30 43H30V49H-30ZM-5 -54H5V-42H-5Z',
  bookends:'M-52 -34H-36V32H-12V45H-52ZM52 -34H36V32H12V45H52ZM-26 -45H-8V22H-26ZM3 -40L20 -44 30 18 13 22Z',
  pitStop:'M-45 47V-50H-30V-45H46L28 -20 46 7H-30V47ZM-28 -33V-20H-15V-33ZM-15 -20V-7H-2V-20ZM-2 -33V-20H11V-33Z',
  matinee:'M-50 -40L40 -54 45 -33 -46 -18H46V43H-46ZM-12 -6V30L19 12Z',
  piano:'M-54 -37H54V37H-54ZM-35 -31V8H-25V-31ZM-5 -31V8H5V-31ZM25 -31V8H35V-31Z',
  lifeboat:'M0 -51A51 51 0 1 0 0 51A51 51 0 1 0 0 -51ZM0 -25A25 25 0 1 0 0 25A25 25 0 1 0 0 -25ZM-10 -45H10V-32H-10ZM-10 45H10V32H-10Z',
  valentine:'M0 50L-46 6C-79 -39 -23 -64 0 -30C23 -64 79 -39 46 6Z',
  pumpkin:'M-6 -33L-10 -49 8 -55 6 -33C63 -55 77 53 0 44C-77 53 -63 -55 -6 -33Z',
  boomerang:'M-55 23L-6 -46Q0 -53 6 -46L55 23Q53 49 33 37L0 5 -33 37Q-53 49 -55 23Z',
  turntable:'M0 -51A51 51 0 1 0 0 51A51 51 0 1 0 0 -51ZM0 -20A20 20 0 1 0 0 20A20 20 0 1 0 0 -20ZM50 -48H61V-5L33 24 24 14 50 -11Z',
  calendar:'M-45 -34H-28V-46H-17V-34H17V-46H28V-34H45V42H-45ZM-34 -12V31H34V-12ZM-24 -2H-4V19H-24ZM4 -2H24V19H4Z',
  star:'M0 -51 14 -16 51 -13 22 11 31 48 0 27 -31 48 -22 11 -51 -13 -14 -16Z',
  bolt:'M8 -55 40 -55 13 -9 42 -9 -25 56 -10 12 -41 12Z',
  summit:'M-59 35 -17 -44 4 -9 21 -34 59 35H29L19 12 3 34 -16 -3 -34 35Z',
  sun:'M-35 -45H-13V-5H9V-38H32V-5H43V15H32V44H9V15H-35Z',
  crown:'M-51 -31 -22 -12 0 -43 22 -12 51 -31 39 20H-39ZM-38 28H38V39H-38Z',
  encore:'M-51 -40V5L-9 -12 -26 -20A31 31 0 1 1 0 31V49A49 49 0 1 0 -40 -31Z',
  year:'M0 -55 48 0 0 55 -48 0ZM0 -25 -21 0 0 25 21 0Z',
  century:'M-55 -17L-40 -32H-30V32H-44V-12L-55 -4ZM-21 -31H11V31H-21ZM-10 -18V18H0V-18ZM20 -31H52V31H20ZM31 -18V18H41V-18Z',
  rise:'M-37 12A37 37 0 0 1 37 12ZM-51 18H51V27H-51ZM-28 33H28V40H-28ZM-4 -46H4V-32H-4ZM-44 -29 -31 -18 -36 -12 -49 -23ZM44 -29 31 -18 36 -12 49 -23Z',
  moon:'M12 -49A50 50 0 1 0 48 17Q-5 24 12 -49ZM34 -37 39 -24 51 -20 39 -16 34 -4 30 -16 18 -20 30 -24Z',
  fork:'M-43 -42H-36V-14H-29V-42H-22V-14H-15V-42H-8V-6L-19 6V46H-32V6L-43 -6ZM32 -44Q5 -30 11 9H22V46H35V-44Z',
  cup:'M-44 -14H27V-9H49V6Q49 24 19 24L9 35H-27Q-44 19 -44 -14ZM27 0V14Q40 14 40 0ZM-29 -22Q-42 -34 -21 -48L-25 -22ZM-3 -22Q-16 -34 5 -48L1 -22ZM-43 40H26V46H-43Z',
  alarm:'M0 -37A42 42 0 1 0 .1 -37ZM-5 -24H5V2L24 12 19 21 -5 9ZM-49 -21Q-52 -52 -20 -48ZM49 -21Q52 -52 20 -48Z',
  compass:'M-46 46 -16 -16 46 -46 16 16ZM-5 -5L22 -22 5 5Z',
  prism:'M0 -54 54 39H-54ZM0 -20 -24 23H24ZM0 0 10 17H-10Z',
  mirror:'M-9 -46V46L-47 16V-16ZM9 -46V46L47 16V-16Z',
  shuffle:'M-51 -33H-31L24 18V4L51 26 24 48V35H16L-40 -17H-51ZM-50 18H-34L-20 6 -8 18 -28 35H-50ZM-2 -18L14 -34H23V-48L51 -26 23 -4V-17H19L10 -7Z',
  cake:'M-40 0H40V37H-40ZM-34 12H34V20H-34ZM-6 -24H6V-6H-6ZM0 -53Q-20 -30 0 -29Q16 -30 0 -53Z',
  book:'M-47 -37Q-24 -42 -5 -29V39Q-24 26 -47 31ZM47 -37Q24 -42 5 -29V39Q24 26 47 31Z',
  loop:'M0 -12C55 -74 83 63 0 12C-55 74 -83 -63 0 -12ZM13 0Q41 -23 41 0Q41 23 13 0ZM-13 0Q-41 -23 -41 0Q-41 23 -13 0Z',
  flag:'M-33 -46H-22V-39Q-4 -50 12 -36L44 -36 32 -16 44 6Q24 12 4 5L-22 4V48H-33Z',
  link:'M-54 -7H54V7H-54ZM-42 -30H-28V30H-42ZM28 -30H42V30H28ZM-23 -40H-11V40H-23ZM11 -40H23V40H11Z',
  steps:'M-50 33V14H-19V-10H10V-35H45V33Z',
  frog:'M-41 -6Q-55 -41 -23 -38L-12 -26H12L23 -38Q55 -41 41 -6Q64 39 0 39Q-64 39 -41 -6ZM-26 8Q0 22 26 8Q0 40 -26 8Z',
  doors:'M-44 -43H44V40H26V-26H-26V40H-44ZM-17 -18 16 -9V46L-17 37Z',
  grid:'M-42 -42H42V42H-42ZM-30 -30H-5V-5H-30ZM5 -30H30V-5H5ZM5 5H30V30H5ZM-30 5H-5V30H-30Z',
  mystery:'M-30 -20C-29 -64 41 -53 29 -15Q27 -6 9 5V15H-9V-4Q29 -31 1 -31Q-10 -31 -11 -20ZM-9 24H9V42H-9Z',
  dawn:'M-36 1A36 36 0 0 1 36 1ZM-57 8H57V17H-57ZM-32 24H32V34H-32ZM-5 -56H5V-41H-5ZM-45 -39 -33 -28 -39 -22 -51 -33ZM45 -39 33 -28 39 -22 51 -33Z',
  night:'M8 -50A48 48 0 1 0 49 7Q-8 26 8 -50ZM33 -40 37 -28 50 -24 37 -20 33 -7 29 -20 16 -24 29 -28Z',
}
export type Motif = Scene | keyof typeof glyphs | 'daylight' | 'bag' | 'locker' | 'dragon' | 'tortoise' | 'toast' | 'rocket' | 'bear' | 'planet' | 'ghost' | 'cassette' | 'mammoth' | 'slipper'
const ink='#201923', cream='#fff4d8', peach='#ff815c', mint='#bafa62', lilac='#b7a3ff', sky='#79d9ee'
const metals=['#ef965f','#b9d8fa','#ffd451','#b47aff']

function Face({mood='happy',y=0}:{mood?:string,y?:number}){
  return <g transform={'translate(0 '+y+')'} strokeWidth="4">
    {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
      <ellipse cx="17" cy="-4" rx="12" ry="15" fill={cream}/>
      <ellipse cx="14" cy="-2" rx="5" ry="9" stroke="none" fill={ink}/>
      {mood==='mad'&&<path d="M3 -6L31 -16" strokeWidth="8"/>}
      <ellipse cx="31" cy="12" rx="7" ry="4" fill="#ec5962" stroke="none"/>
    </g>)}
    {mood==='mad'?<path fill="none" d="M-11 20Q-2 10 11 15"/>:mood==='wow'?<ellipse cy="18" rx="6" ry="8" fill={ink}/>:
      <><path d="M-15 10Q0 15 15 9Q13 30 0 29Q-10 29 -15 10Z" fill={ink}/><path d="M-7 23Q0 17 7 22Q1 32 -7 23" fill={peach} stroke="none"/></>}
  </g>
}
function Letter(){
  return <g fill={cream}><rect x="-32" y="-19" width="64" height="40" rx="4"/><path d="M-31 -16L0 6 31 -16" fill="none" strokeWidth="4"/><circle cy="6" r="6" fill={peach} strokeWidth="3"/></g>
}
function Drawing({m,c,tier}:{m:Motif,c:string,tier:number}){
  if(isScene(m))return <SceneArt m={m} tier={tier} c={c}/>
  if(m==='mammoth')return <>
    {[-1,1].map(i=><g key={i} transform={'scale('+i+' 1)'}>
      <ellipse cx="57" cy="-8" rx="29" ry="43" fill={peach}/>
      <path d="M22 18Q71 72 83 11Q88 84 21 51Z" fill={cream}/></g>)}
    <circle r="57" fill={lilac}/><Face y={-9}/>
    <path d="M-19 8Q0 -7 18 7L15 43Q42 29 44 57Q42 79 9 77Q-24 77 -19 8Z" fill={lilac}/>
    <path d="M-17 20H-4M-16 36H-2M-52 -29L-63 -65 -27 -50 -17 -83 9 -55 49 -68 43 -29Z" fill={mint}/>
  </>
  if(m==='slipper')return <>
    <path d="M-75 34L-50 -54 0 -43 4 -14Q83 -16 74 40Z" fill={sky}/>
    <path d="M-75 28L73 29 72 55 -78 51Z" fill={cream}/>
    <path d="M-25 -23L-6 -30M-17 -10L5 -18" stroke={cream} strokeWidth="9"/>
    <g transform="translate(36 4) scale(.67)"><Face/></g>
  </>
  if(m==='tortoise')return <>
    <path d="M-83 33Q-78 -75 -14 -66Q45 -64 49 36Z" fill={lilac}/>
    <path d="M-82 14L-41 -8 -29 -60M-41 -8L-22 31M-41 -8L12 -22 38 5" fill="none"/>
    <path d="M-68 30V61H-33L-39 34M-16 33V64H19L15 34" fill={mint}/>
    <rect x="-89" y="21" width="132" height="22" rx="11" fill={cream}/>
    <g transform="translate(38 1)"><circle r="45" fill={mint}/><Face/>
      <path d="M-44 -19Q0 -33 42 -19V-33Q3 -50 -42 -33Z" fill={peach}/></g>
  </>
  if(m==='dragon')return <>
    {[-1,1].map(i=><g key={i} transform={'scale('+i+' 1)'}>
      <path d="M20 24Q63 -62 92 -42L79 -12 90 10 54 13 39 44Z" fill={peach}/>
      <path d="M15 -38L53 -78 48 -22Z" fill={cream}/></g>)}
    <path d="M-56 12Q-53 -55 0 -49Q57 -48 55 18L44 46Q0 77 -46 47Z" fill={lilac}/>
    <Face y={-6} mood="mad"/><rect x="-40" y="14" width="80" height="37" rx="16" fill={mint}/>
    <path d="M-14 25V31M14 25V31M-18 -53L-26 -80 -7 -71 0 -88 10 -71 27 -80 18 -53Z" fill="#ffcf52"/>
    <path d="M-58 52H51M-49 37V65M-63 42V59M48 38V66" strokeWidth="12" stroke={cream}/>
  </>
  if(m==='toast')return <>
    <path d="M-52 -7C-109 -82 94 -94 55 -9V60H-52Z" fill={peach}/>
    <path d="M-40 -9C-84 -61 77 -74 40 -9V46H-40Z" fill={cream}/>
    <Face/><path d="M-8 -44L34 -54 39 -32 -3 -23Z" fill="#ffcd41"/>
    <path d="M-74 17L-54 2M55 8L74 -11" fill="none"/>
  </>
  if(m==='bear')return <>
    {[-41,41].map(x=><circle key={x} cx={x} cy="-41" r="24" fill={peach}/>)}
    <circle r="59" fill={peach}/><Face y={-3} mood="wow"/>
    <path d="M-63 -15Q0 -30 62 -15V-37Q0 -55 -63 -37Z" fill={sky}/>
    <path d="M-77 42Q-31 13 9 44L66 34 47 68H-64Z" fill={lilac}/>
  </>
  if(m==='ghost')return <>
    <path d="M-77 45Q-52 23 -56 -15C-54 -90 62 -89 61 -4L74 60 41 45 12 67 -19 44 -49 63Z" fill={cream}/>
    <Face mood="wow"/><path d="M-55 -23Q0 -35 58 -19L54 -39Q0 -54 -53 -42Z" fill={mint}/>
    <path d="M-70 -28L-88 -10M-69 -30L-87 -51" stroke={mint} strokeWidth="12"/>
  </>
  if(m==='rocket')return <g transform="rotate(32)">
    <path d="M-23 42L0 90 24 42Z" fill={peach}/><path d="M-64 58Q-58 -37 0 7Q56 -37 67 58Z" fill={sky}/>
    <path d="M-35 42Q-54 -33 0 -88Q54 -33 35 42Z" fill={cream}/><path d="M-30 -44L0 -88 30 -44Z" fill={peach}/><Face/>
  </g>
  if(m==='planet')return <>
    <circle r="61" fill={sky}/><path d="M-49 -30L-17 -55 4 -39 -16 -22Z" fill={mint}/><Face y={-5}/>
    <path d="M-62 -14Q-119 25 -42 23Q44 21 65 -9L58 -20C168 3 -125 107 -84 3Z" fill={peach}/>
  </>
  if(m==='cassette')return <>
    <rect x="-78" y="-55" width="156" height="113" rx="13" fill={peach}/>
    <rect x="-65" y="-42" width="130" height="69" rx="9" fill={cream}/>
    <g transform="translate(0 -10) scale(1.55 1.15)"><Face/></g>
    <path d="M-50 57L-42 34H41L49 57Z" fill={lilac}/><path d="M-20 45H20"/>
  </>
  if(m==='dawn'||m==='rise'||m==='cup')return <>
    <path d="M-26 -45C-54 -64 -10 -60 -26 -84M5 -49C-13 -70 27 -61 14 -81" stroke={cream} strokeWidth="8" fill="none"/>
    <path d="M38 -21C103 -45 92 42 39 36" strokeWidth="24" fill="none"/>
    <path d="M38 -21C103 -45 92 42 39 36" strokeWidth="12" stroke={peach} fill="none"/>
    <ellipse cy="59" rx="75" ry="16" fill={sky}/>
    <path d="M-56 -30H51L43 38Q38 64 3 62H-13Q-47 62 -50 31Z" fill={m==='cup'?mint:peach}/>
    <ellipse cx="-2" cy="-30" rx="54" ry="13" fill={cream}/><ellipse cx="-2" cy="-27" rx="43" ry="7" fill="#63392d" strokeWidth="3"/>
    <Face mood={m==='cup'?'happy':'mad'} y={11}/>
    <path d="M-42 -9L-39 16" stroke={cream} strokeWidth="5"/>
  </>
  if(m==='daylight'||m==='night'||m==='moon')return <>
    {m==='daylight'&&Array.from({length:10},(_,i)=><path key={i} transform={'rotate('+36*i+')'} d="M-12 -54L0 -84 12 -54" fill={peach}/>)}
    <circle r="60" fill={m==='daylight'?'#ffcf41':lilac}/>
    {m!=='daylight'&&<path d="M-65 -13Q-44 -95 36 -55L77 -25 47 -21 -52 1Z" fill={sky}/>}
    <path d="M-54 -13Q0 -21 54 -13L46 10Q28 29 9 10L0 -5 -9 10Q-29 28 -46 10Z" fill={ink}/>
    <path d="M-39 2L-29 -8M-26 5L-16 -5M20 3L30 -7M32 5L41 -4" stroke={cream} strokeWidth="4"/>
    <path d="M-14 27Q3 45 22 21" fill="none"/>
    <path d="M48 -54L52 -39 67 -34 52 -28 48 -13 42 -28 28 -34 42 -39Z" fill={cream} strokeWidth="3"/>
  </>
  if(m==='crown'||m==='bag'||m==='locker')return <>
    <path d="M-34 -25Q-34 -87 19 -68Q37 -62 35 -24" strokeWidth="19" fill="none"/>
    <path d="M-34 -25Q-34 -87 19 -68Q37 -62 35 -24" strokeWidth="9" stroke={peach} fill="none"/>
    <path fill={lilac} d="M-84 34L-74 -17Q-71 -40 -45 -40H49Q70 -40 76 -14L84 41Q85 61 48 61H-57Q-86 61 -84 34Z"/>
    <path d="M-50 -37L-58 55M51 -37L56 60M-44 -24H43" fill="none"/>
    <path d="M-41 -21V-9" stroke={cream}/>
    <Face y={9}/>
    <g transform="translate(52 30) rotate(17) scale(.93)"><Letter/></g>
    <g transform="translate(-49 -45) rotate(-17) scale(.82)"><Letter/></g>
  </>
  if(m==='encore'||m==='book')return <>
    <path d="M-68 45L61 70M-60 72L67 45" strokeWidth="19" stroke={cream}/>
    <path d="M-39 22C-106 -4 -49 -87 3 -77C75 -79 88 8 40 22L37 53H-35Z" fill={cream}/>
    <path d="M-63 -36Q6 -50 61 -36V-19Q6 -32 -63 -19Z" fill={peach}/>
    <ellipse cx="-24" cy="2" rx="14" ry="16"/><path d="M14 4Q26 -7 38 6" fill="none"/>
    <path d="M-20 39V51M0 39V51M20 39V51M0 17L-4 23H5Z"/>
  </>
  if(m==='calendar'||m==='alarm'||m==='grid'||m==='doors')return <>
    <rect x="-62" y="-53" width="124" height="123" rx="17" fill={c}/>
    <rect x="-62" y="-60" width="124" height="121" rx="17" fill={cream}/>
    <path d="M-61 -24V-47Q-61 -60 -45 -60H46Q62 -60 62 -44V-24Z" fill={peach}/>
    <path d="M-34 -73V-46M33 -73V-46" strokeWidth="11"/>
    <Face y={8} mood={m==='alarm'?'mad':'happy'}/>
    <path d="M38 61V36H61Z" fill={sky}/>
  </>
  if(m==='link'||m==='bolt')return <>
    <rect x="-85" y="-10" width="170" height="24" rx="9" fill={cream}/>
    {[-1,1].map(i=><g key={i} transform={'scale('+i+' 1)'}><rect x="50" y="-37" width="22" height="78" rx="9" fill={sky}/><rect x="27" y="-54" width="26" height="112" rx="10" fill={lilac}/></g>)}
    <circle r="36" fill={m==='link'?peach:mint}/><Face y={-3}/>
    <path d="M-16 -42L-24 -57 -11 -52 0 -70 11 -52 24 -57 16 -42Z" fill={c}/>
  </>
  return <g>
    <g transform="scale(1.48)" fillRule="evenodd"><path d={glyphs[m]} strokeWidth="10" stroke={cream} fill={c}/><path d={glyphs[m]} strokeWidth="4" fill={['lifeboat','piano','boomerang','cake','flag','frog','loop'].includes(m)?mint:['pumpkin','valentine','siesta','steps','star','fork','mystery'].includes(m)?peach:sky}/></g>
    {['pumpkin','siesta','valentine','star','frog','prism','century','fork'].includes(m)&&<g transform="translate(0 3) scale(.73)"><Face mood={['frog','prism','century'].includes(m)?'wow':'happy'}/></g>}
  </g>
}
export function Medal({motif,tier=2,locked=false}:{motif:Motif,legend?:string,tier?:number,locked?:boolean}){
  const c=metals[tier]!
  return <svg className={'medal pin tier'+tier+' '+(locked?'dormant':'')} viewBox="-110 -110 220 225" aria-hidden="true">
    <g stroke={ink} strokeWidth="6" fill={ink} strokeLinejoin="round" strokeLinecap="round">
      {tier===3&&<g className="orbit">
        <path d="M0 -105L50 -75 91 -62 87 4 100 48 0 105 -100 48 -87 4 -91 -62 -50 -75Z" fill="#532ba2" stroke={c}/>
        {[-1,1].map(i=><path key={i} transform={'scale('+i+' 1)'} d="M72 -85L79 -67 96 -61 79 -54 72 -35 65 -54 48 -61 65 -67Z" fill="#fff2b0" strokeWidth="3"/>)}
      </g>}
      <g transform={tier===3?'scale(.85)':'rotate(-7)'}><Drawing tier={tier} m={motif} c={c}/></g>
      {tier>0&&<g className="honours" strokeWidth="3" fill={c}>
        {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
          <path d="M79 -50L84 -35 97 -31 84 -26 79 -11 73 -26 60 -31 73 -35Z"/>
          {tier>=2&&<path d="M-89 34Q-98 17 -83 5Q-71 21 -89 34M-77 56Q-94 48 -96 34Q-73 34 -77 56M-62 74Q-79 74 -85 60Q-65 53 -62 74Z"/>}
          {tier===3&&<path d="M0 -80L-10 -91 -27 -86 -24 -102 -9 -98 0 -107Z" fill="#ffdd86"/>}
        </g>)}
      </g>}
      <g transform="translate(52 64)">
        <path d={['M-23 0A23 23 0 1 0 23 0A23 23 0 1 0 -23 0','M-27 -12L0 -25 27 -12 22 13 0 26 -22 13Z','M-29 -19L-12 -10 0 -27 12 -10 29 -19 21 20H-21Z','M0 -31L33 0 0 32 -33 0Z'][tier]} fill={c} strokeWidth="5"/>
        {locked?<><rect x="-9" y="-1" width="18" height="11" rx="2"/><path d="M-6 -2V-8A6 6 0 0 1 6 -8V-2" fill="none" strokeWidth="4"/></>:
          tier===3?<path d="M0 -17L5 -5 16 0 5 5 0 17 -5 5 -16 0 -5 -5Z" fill={cream} strokeWidth="3"/>:Array.from({length:tier+1},(_,i)=><path key={i} transform={'translate('+((i-tier/2)*12)+' 0)'} d="M0 -6V7" strokeWidth="6"/>)}
      </g>
    </g>
  </svg>
}
