import {eventFor,type Journal} from './journal'
import type {portrait} from './portrait'

export function totals(data:ReturnType<typeof portrait>,book:Journal){
  let quests=0,rewards=0
  const seasons=new Map<number,Set<string>>()
  for(const [week,record] of book.history){
    quests+=Math.min(3,record.days.length)
    const event=eventFor(book,week)
    if(event.hits===undefined)continue
    rewards++
    const date=new Date(week*86400000)
    const season=date.getUTCFullYear()*4+Math.floor(date.getUTCMonth()/3)
    const designs=seasons.get(season)??new Set<string>()
    designs.add(event.key)
    seasons.set(season,designs)
  }

  return {
    xp:data.xp,level:data.level,rank:data.rank,identity:data.sample>=4?data.personality:"forming",
    medals:book.earned.length,discoveries:data.achievements.length,quests,rewards,
    seasons:[...seasons.values()].filter(set=>set.size>=3).length
  }
}

type Totals=ReturnType<typeof totals>
export function changes(stats:Totals,previous:Totals,recent:number,adjusted:boolean){
  return {recent,adjusted,xp:stats.xp-previous.xp,level:stats.level-previous.level,
        rank:stats.rank!==previous.rank,identity:stats.identity!==previous.identity,
        discoveries:stats.discoveries-previous.discoveries,medals:stats.medals-previous.medals,quests:stats.quests-previous.quests,
        rewards:stats.rewards-previous.rewards,seasons:stats.seasons-previous.seasons}
}
