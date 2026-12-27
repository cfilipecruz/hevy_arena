import type {Lift,SetFact} from '../src/discovery'

// The importer does not request, store or return exercise evidence. These types
// define the boundary for a reviewed source with normalized equipment and units.
type Movement={
  variant:Lift
  unit:'kg'|'lb'
  sets:ReadonlyArray<{kind:'working'|'warmup'|'unknown',weight:number,repetitions:number}>
}
type ExerciseSnapshot={
  consent:'exercise-records-v1'
  settled:true
  version:number
  rows:ReadonlyArray<{day:number,movements:ReadonlyArray<Movement>}>
}

// Missing or ambiguous evidence withholds the affected view. Never fill gaps
// with sample facts, infer variants from text or merge equipment by muscle.
export function exerciseEvidence(input:ExerciseSnapshot|undefined,revision:number,days:ReadonlySet<number>){
  if(!input||input.consent!=='exercise-records-v1'||!input.settled||input.version!==revision)return null
  const best=new Map<string,SetFact>()
  for(const {day,movements} of input.rows){
    if(!Number.isSafeInteger(day)||!days.has(day))return null
    for(const movement of movements){
      if(!['kg','lb'].includes(movement.unit)||!['press','row','squat'].includes(movement.variant))return null
      for(const set of movement.sets){
        if(set.kind==='warmup')continue
        if(set.kind!=='working'||!Number.isFinite(set.weight)||set.weight<=0||
          !Number.isSafeInteger(set.repetitions)||set.repetitions<=0)return null
        const kg=Math.round(set.weight*(movement.unit==='lb'?0.45359237:1)*100)/100
        if(!Number.isFinite(kg)||kg<=0)return null
        const key=day+':'+movement.variant
        const old=best.get(key)
        if(!old||kg>old.kg||(kg===old.kg&&set.repetitions>old.reps)){
          best.set(key,{day,lift:movement.variant,kg,reps:set.repetitions})
        }
      }
    }
  }
  return [...best.values()]
}
