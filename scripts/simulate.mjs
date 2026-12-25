import { evaluate } from '../src/lab/progression.ts'
const day = i => new Date(Date.UTC(2026,0,5+i)).toISOString().slice(0,10)
const profiles = {
  beginner: [[0], 10], dawn: [[0,2], 7], night: [[0,2,4], 20],
  weekend: [[5,6], 12], frequent: [[0,1,2,3,4,5], 13],
  returning: [[1,3], 12], split: [[0,0,0,0], 12], empty: [[1], 12],
}
const rows = []
for (const [name,[days,hour]] of Object.entries(profiles)) {
  const events = []
  for (let w=0; w<52; w++) {
    if (name !== 'returning' || w < 4 || w >= 8) {
      for (const d of days) events.push({ id:String(events.length), day:day(w*7+d), hour,
        sets:name === 'empty' ? [] : [{seconds:60}] })
    }
    if ([0,11,51].includes(w)) {
      const result = evaluate(events,day(w*7+6))
      rows.push({ name, elapsed:w+1, flat:50*result.sessions, ...result })
    }
  }
}
if (process.argv.includes('--json')) console.log(JSON.stringify(rows))
else console.table(rows, ['name','elapsed','weeks','flat','xp','level','rank','personality','returns'])
