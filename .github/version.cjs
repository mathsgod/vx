const fs = require('node:fs')
const { execFileSync } = require('node:child_process')
const stable = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
const pkg = require('../package.json')
const lock = require('../package-lock.json')
const tags = (...args) => execFileSync('git', ['tag', '--sort=-version:refname', ...args],
  { encoding: 'utf8' }).split('\n').filter(tag => stable.test(tag))
const latest = tags()[0] || '0.0.0'
const current = tags('--points-at', 'HEAD')[0]
let version = pkg.version
if (!stable.test(version)) throw Error('Expected a stable numeric package version')
const previous = latest.split('.').map(Number)
const delta = version.split('.').map((n, i) => Number(n) - previous[i]).find(n => n !== 0)
if (current) {
  if (current !== version) throw Error('Tag and package version disagree')
} else if (!(delta > 0)) {
  previous[2]++
  version = previous.join('.')
}
pkg.version = lock.version = lock.packages[''].version = version
for (const [file, data] of [['package.json', pkg], ['package-lock.json', lock]]) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n')
}
console.log(version)
