/** @jsxImportSource hono/jsx */
const ink='#201923', cream='#fff4d8', peach='#ff815c', mint='#bafa62', lilac='#b7a3ff', sky='#79d9ee'

function Face({mood='happy',y=0}:{mood?:string,y?:number}){
  return <g transform={'translate(0 '+y+')'} stroke-width="4">
    {[-1,1].map(side=><g key={side} transform={'scale('+side+' 1)'}>
      <ellipse cx="17" cy="-4" rx="12" ry="15" fill={cream}/>
      <ellipse cx="14" cy="-2" rx="5" ry="9" stroke="none" fill={ink}/>
      {mood==='mad'&&<path d="M3 -6L31 -16" stroke-width="8"/>}
      <ellipse cx="31" cy="12" rx="7" ry="4" fill="#ec5962" stroke="none"/>
    </g>)}
    {mood==='mad'?<path fill="none" d="M-11 20Q-2 10 11 15"/>:mood==='wow'?<ellipse cy="18" rx="6" ry="8" fill={ink}/>:
      <><path d="M-15 10Q0 15 15 9Q13 30 0 29Q-10 29 -15 10Z" fill={ink}/><path d="M-7 23Q0 17 7 22Q1 32 -7 23" fill={peach} stroke="none"/></>}
  </g>
}

function illustration(m:string,c:string){
  if(m==='clover')return <><path d="M0 9C-100 70 -91 -52 -28 -23C-66 -99 61 -93 28 -21C98 -67 100 59 20 24L-1 75 -19 70Z" fill={mint}/>{m==='clover'&&<circle r="14" fill="#ffc650"/>}</>
  if(m==='sunset')return <><path d="M-71 15A71 71 0 0 1 71 15Z" fill={peach}/>{m==='sunset'&&<path d="M-60 33H61M-40 53H35M-20 72H18" stroke={sky} stroke-width="10"/>}</>
  if(m==='slipper')return <>
    <path d="M-75 34L-50 -54 0 -43 4 -14Q83 -16 74 40Z" fill={sky}/>
    <path d="M-75 28L73 29 72 55 -78 51Z" fill={cream}/>
    <path d="M-25 -23L-6 -30M-17 -10L5 -18" stroke={cream} stroke-width="9"/>
    <g transform="translate(36 4) scale(.67)"><Face/></g>
  </>
  if(m==='toast')return <>
    <path d="M-52 -7C-109 -82 94 -94 55 -9V60H-52Z" fill={peach}/>
    <path d="M-40 -9C-84 -61 77 -74 40 -9V46H-40Z" fill={cream}/>
    <Face/><path d="M-8 -44L34 -54 39 -32 -3 -23Z" fill="#ffcd41"/>
    <path d="M-74 17L-54 2M55 8L74 -11" fill="none"/>
  </>
  if(m==='rocket')return <g transform="rotate(32)">
    <path d="M-23 42L0 90 24 42Z" fill={peach}/><path d="M-64 58Q-58 -37 0 7Q56 -37 67 58Z" fill={sky}/>
    <path d="M-35 42Q-54 -33 0 -88Q54 -33 35 42Z" fill={cream}/><path d="M-30 -44L0 -88 30 -44Z" fill={peach}/><Face/>
  </g>
  if(m==='ghost')return <>
    <path d="M-77 45Q-52 23 -56 -15C-54 -90 62 -89 61 -4L74 60 41 45 12 67 -19 44 -49 63Z" fill={cream}/>
    <Face mood="wow"/><path d="M-55 -23Q0 -35 58 -19L54 -39Q0 -54 -53 -42Z" fill={mint}/>
    <path d="M-70 -28L-88 -10M-69 -30L-87 -51" stroke={mint} stroke-width="12"/>
  </>
  if(m==='dragon')return <>
    {[-1,1].map(i=><g key={i} transform={'scale('+i+' 1)'}>
      <path d="M20 24Q63 -62 92 -42L79 -12 90 10 54 13 39 44Z" fill={peach}/>
      <path d="M15 -38L53 -78 48 -22Z" fill={cream}/></g>)}
    <path d="M-56 12Q-53 -55 0 -49Q57 -48 55 18L44 46Q0 77 -46 47Z" fill={lilac}/>
    <Face y={-6} mood="mad"/><rect x="-40" y="14" width="80" height="37" rx="16" fill={mint}/>
    <path d="M-14 25V31M14 25V31M-18 -53L-26 -80 -7 -71 0 -88 10 -71 27 -80 18 -53Z" fill="#ffcf52"/>
    <path d="M-58 52H51M-49 37V65M-63 42V59M48 38V66" stroke-width="12" stroke={cream}/>
  </>
  if(m==='frog')return <g transform="scale(1.48)"><path d="M-41 -6Q-55 -41 -23 -38L-12 -26H12L23 -38Q55 -41 41 -6Q64 39 0 39Q-64 39 -41 -6ZM-26 8Q0 22 26 8Q0 40 -26 8Z" stroke-width="10" stroke={cream} fill={c}/><path d="M-41 -6Q-55 -41 -23 -38L-12 -26H12L23 -38Q55 -41 41 -6Q64 39 0 39Q-64 39 -41 -6ZM-26 8Q0 22 26 8Q0 40 -26 8Z" fill={mint}/><g transform="scale(.73)"><Face mood="wow"/></g></g>
  if(m==='grid'||m==='doors')return <>
    <rect x="-62" y="-53" width="124" height="123" rx="17" fill={c}/>
    <rect x="-62" y="-60" width="124" height="121" rx="17" fill={cream}/>
    <path d="M-61 -24V-47Q-61 -60 -45 -60H46Q62 -60 62 -44V-24Z" fill={peach}/>
    <path d="M-34 -73V-46M33 -73V-46" stroke-width="11"/>
    <Face y={8} mood={'happy'}/>
    <path d="M38 61V36H61Z" fill={sky}/>
  </>
  throw new Error('Missing earned illustration')
}

export function illustrationURI(motif:string){
  const svg=<svg xmlns="http://www.w3.org/2000/svg" viewBox="-110 -110 220 220">
    <g stroke={ink} stroke-width="6" fill={ink} stroke-linejoin="round" stroke-linecap="round">
      {illustration(motif,cream)}
    </g>
  </svg>
  return 'data:image/svg+xml,'+encodeURIComponent(svg.toString())
}
