// Screen-printed kettlebell sprinter. The week number on the bib is the target.
export function Sprint({goal,won}:{goal:number,won:boolean}){
  const ink='#201833',cream='#fff9df',orange='#ff8750',green='#c0fa50'
  return <svg className="sprinter" viewBox="0 0 380 280" aria-hidden="true" fill={cream} stroke={ink} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
    <g stroke="none">
      <path d="M5 210 119 141 26 156 120 118 44 108 163 89 109 34 202 68 257 6 258 72 346 35 314 102 380 88 324 144 367 175 282 183 315 230 219 205Z" fill="#946ae9"/>
      <path d="M32 237 176 174 7 191 191 115 56 136 304 43 198 139 361 103 217 217Z" fill={green}/>
      <ellipse cx="187" cy="254" rx="119" ry="9" fill={ink} opacity=".35"/>
      <path d="M50 72 157 55 145 63ZM6 101 105 85 105 91ZM264 234 358 227 277 241Z"/>
    </g>
    <g strokeWidth="3" className="sparks">
      {[[89,40,1],[336,61,.85],[308,152,1],[53,198,.7],[121,229,.48]].map(([x,y,r],i)=>
        <path key={i} transform={'translate('+x+' '+y+') scale('+r+')'} fill={i%2?green:cream} d="M0 -20Q2 -2 17 0Q2 3 0 20Q-2 2 -17 0Q-3 -2 0 -20Z"/>)}
    </g>
    <g className="stride">
      <path d="M167 164Q138 229 84 164M213 160Q259 172 227 204L264 214M230 135Q278 158 294 103" fill="none" strokeWidth="17"/>
      <path fill={orange} d="M91 141 106 162 89 190 62 183 30 147Q21 129 47 128L72 144Z"/>
      <path d="M31 135Q16 145 37 167L64 197 79 183ZM79 138 99 127 119 152 98 170Z"/>
      <path fill="none" strokeWidth="4" d="M63 145 59 155M75 151 71 161M93 133 110 155"/>
      <path d="M268 101Q264 84 278 85Q280 62 297 73Q309 60 315 77Q333 79 322 98Q314 119 291 114L280 118Z"/>
      <path fill="none" strokeWidth="4" d="M278 85Q309 82 299 98L291 101M297 73 296 84M314 78 310 88"/>
      <path d="M273 110 298 119 292 130 267 121Z" fill={orange}/>
      <path d="M240 191 267 199 260 226 227 217Z"/>
      <path d="M251 205Q272 212 283 186Q300 163 316 184Q331 208 304 225L260 248Q228 239 251 205Z" fill={orange}/>
      <path d="M247 238Q319 209 316 182Q337 196 313 222L261 252Z"/>
      <path d="M266 207 273 216M279 199 286 208M235 201 250 207" fill="none" strokeWidth="4"/>
      <g transform="rotate(10 198 120)">
        <path d="M142 94Q132 7 200 11Q265 8 255 92L229 101Q243 34 200 34Q155 31 171 99Z" fill={green}/>
        <path d="M126 156Q106 70 194 59Q274 53 273 140Q269 184 238 192H160Q134 188 126 156Z" fill={green}/>
        <path d="M131 124Q138 181 192 179L252 175 236 189H164Q131 184 131 124" stroke="none" fill="#86c438"/>
        <path d="M118 103Q167 61 268 80L272 103Q181 89 121 126Z" fill={orange}/>
        <path d="M124 111Q91 117 67 86Q101 76 129 99ZM124 116Q89 147 80 114Z" fill={orange}/>
        <path d="M207 74H221L214 82H223L202 98 207 86H199Z" stroke="none"/>
        <g fill={ink} stroke="none">
          <ellipse cx="198" cy="123" rx="7" ry="13"/><ellipse cx="242" cy="119" rx="7" ry="13"/>
          <path d="M207 141Q223 143 240 134Q238 153 226 156Q211 157 207 141Z"/>
        </g>
        <path d="M185 138H194M247 134H254" stroke={orange} strokeWidth="7"/>
        <path d="M163 164H199V196H163Z" strokeWidth="4"/>
        <text x="181" y="188" textAnchor="middle" fill={ink} stroke="none" fontFamily="Arial" fontSize="23" fontWeight="900">{won?'★':goal}</text>
      </g>
      <path d="M156 136Q109 129 108 168" fill="none" strokeWidth="17"/>
      <path d="M91 151 120 149 124 162 92 166Z" fill={orange}/>
      <path d="M90 164Q76 178 90 186Q90 204 107 199Q125 207 128 191Q145 183 130 171L120 161Z"/>
      <path d="M106 198 104 189M126 191 113 180Q110 170 120 172" strokeWidth="4" fill="none"/>
    </g>
  </svg>
}
