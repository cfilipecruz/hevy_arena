import {monday,stamp,type Snapshot} from '../src/journal'

// This module must never be imported by the UI. Return only completed discoveries.
export function discoveries(snapshot:Snapshot,pt:boolean){
  const found=new Map<string,{
    id:string,tier:number,version:number,date:number,value:number,goal:number,title:string,rule:string
  }>()
  const first=snapshot.calendar[0]?.day
  if(first===undefined)return []
  const fiveYears=stamp(first)
  fiveYears.setUTCFullYear(fiveYears.getUTCFullYear()+5)
  const weeks=new Set<number>(), years=new Map<number,Set<number>>()
  const starts=new Map<number,number>(), hours=new Set<number>()
  let previous:number|undefined
  for(const {day,hour} of snapshot.calendar){
    function discover(id:string,tier:number,goal:number,title:string,rule:string){
      if(!found.has(id))found.set(id,{id,tier,version:1,date:day,value:goal,goal,title,rule})
    }
    const d=stamp(day), year=d.getUTCFullYear(), week=monday(day)
    weeks.add(week)
    const months=years.get(year)??new Set<number>()
    months.add(d.getUTCMonth())
    years.set(year,months)
    const oldHour=starts.get(day-7)
    if(oldHour!==undefined && (oldHour<9&&hour>=18||oldHour>=18&&hour<9)){
      discover('clock-swap',0,1,pt?'Turnos trocados':'Trading shifts',
        pt?'No mesmo dia da semana, com sete dias de intervalo, trocaste um início antes das 9 h por outro a partir das 18 h ou vice-versa.':
        'Seven days apart, your first starts switched between before 9 am and 6 pm or later.')
    }
    starts.set(day,hour)
    hours.add(hour)
    if(previous!==undefined && day-previous>=30 && starts.get(previous)===hour){
      discover('saved-seat',1,1,pt?'Lugar reservado':'Your seat was still warm',
        pt?'Voltaste após pelo menos 30 dias, à mesma hora do relógio que na última visita.':
        'You returned after at least 30 days in the same clock hour as your previous visit.')
    }
    if(d.getUTCDate()===31 && d.getUTCMonth()===11 && starts.has(day-364)){
      discover('last-page',2,1,pt?'Calendário de bolso':'Paperback calendar',
        pt?'O arquivo inclui 31 de dezembro e o mesmo dia da semana 52 semanas antes.':
        'Your archive includes 31 December and that same weekday exactly 52 weeks earlier.')
    }
    if(d>=fiveYears){
      if(weeks.size>=200 && hours.size>=12){
        discover('long-orbit',3,200,pt?'Relógio de avô':'Grandfather clock',
          pt?'Cinco anos desde a estreia, 200 semanas ativas e inícios em 12 horas diferentes do relógio.':
          'Five years since your debut, 200 active weeks and first starts across 12 different clock hours.')
      }
      if([...years.values()].filter(m=>m.size>=9).length>=6){
        discover('almanac',3,6,pt?'Biblioteca de calendários':'Calendar librarian',
          pt?'Ao longo de pelo menos cinco anos, somaste nove meses ativos em cada um de seis anos civis.':
          'Across at least five years, you logged nine active months in each of six calendar years.')
      }
    }
    previous=day
  }
  return [...found.values()]
}
