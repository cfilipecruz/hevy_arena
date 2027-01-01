import {monday,stamp,type Snapshot} from '../src/journal'

// This module must never be imported by the UI. Return only completed discoveries.
const translated:Record<string,Record<string,[string,string]>>={
  es:{
    'clock-swap':['Cambio de turno','Con siete días de diferencia pasaste de antes de las 9 a las 18 o más tarde, o al revés.'],
    'saved-seat':['Asiento reservado','Volviste tras al menos 30 días a la misma hora del reloj.'],
    'last-page':['Calendario de bolsillo','31 de diciembre y el mismo día semanal 52 semanas antes.'],
    'long-orbit':['Reloj de pie','Cinco años, 200 semanas activas y 12 horas de inicio distintas.'],
    almanac:['Biblioteca de calendarios','Al menos cinco años con nueve meses activos en cada uno de seis años naturales.']
  },
  fr:{
    'clock-swap':['Changement de service','À sept jours d’écart, tu es passé d’avant 9 h à partir de 18 h ou inversement.'],
    'saved-seat':['Place réservée','Retour après au moins 30 jours à la même heure.'],
    'last-page':['Calendrier de poche','31 décembre et le même jour de semaine 52 semaines plus tôt.'],
    'long-orbit':['Horloge ancienne','Cinq ans, 200 semaines actives et 12 heures de début différentes.'],
    almanac:['Bibliothèque de calendriers','Sur au moins cinq ans, neuf mois actifs dans chacune de six années civiles.']
  },
  de:{
    'clock-swap':['Schichtwechsel','Sieben Tage später wechselte der Start von vor 9 auf ab 18 Uhr oder umgekehrt.'],
    'saved-seat':['Reservierter Platz','Nach mindestens 30 Tagen zur selben Stunde zurück.'],
    'last-page':['Taschenkalender','31. Dezember und derselbe Wochentag genau 52 Wochen zuvor.'],
    'long-orbit':['Standuhr','Fünf Jahre, 200 aktive Wochen und 12 verschiedene Startstunden.'],
    almanac:['Kalenderbibliothek','Über mindestens fünf Jahre je neun aktive Monate in sechs Kalenderjahren.']
  }
}
export function discoveries(snapshot:Snapshot,pt:boolean|string){
  const words=typeof pt==='string'&&Object.hasOwn(translated,pt)?translated[pt]:undefined
  pt=typeof pt==='string'?pt==='pt-PT'||pt==='pt-BR':pt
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
      if(found.has(id))return
      const copy=words?.[id]
      found.set(id,{id,tier,version:1,date:day,value:goal,goal,title:copy?.[0]??title,rule:copy?.[1]??rule})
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
