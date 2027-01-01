'use strict'
const fs = require('node:fs')
const assert = require('node:assert/strict')

// This example compares the same month of AECI across two releases.
// Check the keys before constructing a Map, which would hide duplicates.
function read(file) {
  const rows = JSON.parse(fs.readFileSync(file, 'utf8'))
  assert.equal(rows.length, 720, 'Expected the entire UTC month')
  rows.sort((a, b) => a.t.localeCompare(b.t))
  rows.forEach(({t, actual, forecast}, i) => {
    const expected = new Date(Date.UTC(2025, 8, 1, i)).toISOString().replace('.000Z', 'Z')
    assert.equal(t, expected, 'Missing, duplicate or off-hour timestamp')
    assert.ok(Number.isFinite(actual) && Number.isFinite(forecast), 'Missing reading')
  })
  return {byRegion: new Map([['AECI', rows]])}
}

function counts(data) {
  const hours = data.byRegion.get('AECI')
  return {
    exact: hours.filter(r => r.forecast === r.actual).length,
    belowDemand: hours.filter(r => r.forecast < r.actual).length
  }
}

// Compare observations, not the physical order of the Parquet rows.
const before = read(process.argv[2])
const after = read(process.argv[3])
const changed = revisions(before, after)
console.log(JSON.stringify({
  before: counts(before),
  after: counts(after),
  changed: changed.length,
  demandUpOne: changed.filter(r => r.actualB === r.actualA + 1).length,
  forecastChanged: changed.filter(r => r.forecastA !== r.forecastB).length,
  exactToBelow: changed.filter(r => r.actualA === r.forecastA && r.actualB > r.forecastB)
    .map(r => r.t)
}, null, 2))

// Gridshift's small comparison function is included so the example can run
// offline without an npm install. Source and license are recorded below.
  function revisions(a,b){
    const changes=[]
    for(const region of new Set([...a.byRegion.keys(),...b.byRegion.keys()])){
      const before=new Map((a.byRegion.get(region)||[]).map(r=>[r.t,r]))
      const after=new Map((b.byRegion.get(region)||[]).map(r=>[r.t,r]))
      const times=new Set([...before.keys(),...after.keys()])
      for(const t of [...times].sort()){
        const x=before.get(t), y=after.get(t)
        if(!x || !y || x.actual!==y.actual || x.forecast!==y.forecast)
          changes.push({region,t,status:!x?'Only in B':!y?'Only in A':'Changed',actualA:x?.actual??null,actualB:y?.actual??null,forecastA:x?.forecast??null,forecastB:y?.forecast??null})
      }
    }
    return changes
  }

// https://github.com/hussain2324252-ui/grid-evidence-lab-hourly-audit/blob/5b17cc94b600703fab915f266f198bb1ed5a1eec/gridchecks-v1/grid-checks.cjs#L116-L129
/*
MIT License

Copyright (c) 2027 Grid Evidence Lab

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
