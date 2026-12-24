import { useId } from 'react'

export function Mark() {
  return <strong className="mark"><svg width="44" height="36" viewBox="0 0 60 42" aria-hidden="true">
    <path fill="currentColor" d="M0 39 27 3h16l14 36H42l-3-9H24l8-10h4l-2-6-19 25z"/>
  </svg>ARENA</strong>
}

const glyphs = {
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
export type Motif = keyof typeof glyphs
const finishes = [
  ['#491e17','#b36143','#ffbd97','#ffe0c9'],
  ['#382514','#977048','#deb27a','#fff2cc'],
  ['#53300b','#c78719','#ffda64','#fff9d6'],
  ['#14191c','#384043','#687070','#9ba0a2'],
]
export function Medal({motif, tier=2, locked=false}: { motif:Motif, legend?:string, tier?:number, locked?:boolean }) {
  const id = useId()
  const paint = (name:string) => 'url(#' + id + name + ')'
  const palette=finishes[locked?3:tier]!
  const path=glyphs[motif]
  return <svg className="medal" viewBox="-104 -104 208 214" aria-hidden="true">
    <defs>
      {Object.entries({rim:[0,2,3,1,0,2,3,1,0], face:[2,1,0,1], relief:[3,2,1,2,3]}).map(([key,stops])=>
        <linearGradient key={key} id={id+key} x1={key==='face'?'100%':'10%'} x2={key==='face'?'0%':'85%'} y2="100%">
          {stops.map((n,i)=><stop key={i} offset={i/(stops.length-1)} stopColor={palette[n]}/>)}
        </linearGradient>)}
    </defs>
    <circle cy="5" r="99" fill={palette[0]}/>
    <circle cy="3" r="97" stroke={palette[1]} strokeWidth="4" strokeDasharray="1 2"/>
    <circle r="99" fill={paint('rim')} stroke={palette[2]}/>
    <circle r="91" fill={paint('face')} stroke={palette[0]} strokeWidth="2"/>
    <circle r="87" fill="#100d0b" fillOpacity=".42" stroke={paint('rim')}/>
    <circle r="81" fill="none" stroke={palette[3]} strokeDasharray=".6 2.4" opacity=".27"/>
    <g fillRule="evenodd">
      <path d={path} transform="translate(0 3)" fill={palette[0]} stroke={palette[0]} strokeWidth="3"/>
      <path d={path} fill={paint('relief')} stroke={palette[3]} strokeWidth=".8" strokeLinejoin="round"/>
    </g>
    {!locked && Array.from({length:tier+1},(_,i)=><path key={i} transform={'translate('+((i-tier/2)*12)+' 67)'} d="M0 -4 4 0 0 4 -4 0Z" fill={palette[3]}/>)}
    {locked && <g transform="translate(0 64)" fill="#ddd"><rect x="-9" y="-2" width="18" height="13" rx="3"/><path d="M-5 0V-6A5 5 0 0 1 5 -6V0" fill="none" stroke="#ddd" strokeWidth="3"/></g>}
  </svg>
}
