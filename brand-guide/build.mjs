// Run with Node from any directory. The book also opens directly from disk.
import {readFileSync, writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve, dirname} from 'node:path'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const read = name => readFileSync(resolve(root, name), 'utf8')
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const [intro, overview, ...chapters] = read('DESIGN.md').replaceAll('\r','').trim().split('\n## ')
const [title, credit] = intro.split('\n')
const [lead, ...topics] = overview.trim().split('\n### ')
const [heading, tagline] = lead.trim().split('\n')
const colours = new Map([...chapters.join('\n').matchAll(/^\| (.+?) \| (#[\da-f]{6}) \|/gim)]
  .map(([,name,hex]) => [name,hex]))

function swatches(line) {
  const samples = line.split(' / ').map(sample => {
    const [name, value = colours.get(sample)] = sample.split(' ')
    if (!/^#[\da-f]{6}$/i.test(value)) throw Error('Unknown colour: ' + sample)
    return `<li><i style="background:${value}"></i>${escape(name)}<code>${value}</code></li>`
  })
  return '<ul>'+samples.join('')+'</ul>'
}

const summary = topics.map(topic => {
  const [label, ...lines] = topic.trim().split('\n')
  const [name, status] = label.split(' · ')
  const samples = lines[0].includes(' / ') ? swatches(lines.shift()) : ''
  const note = status ? `<small>${escape(status)}</small>` : ''
  return `<div><h3>${escape(name)}${note}</h3>${samples}<p>${escape(lines.join(' ').trim())}</p></div>`
}).join('\n')
const contents = []
function table(block) {
  const [head, , ...rows] = block.split('\n')
  function row(line, tag) {
    const cells = line.slice(1,-1).split('|').map(value => value.trim())
    return '<tr>' + cells.map(value => {
      const swatch = /^#[0-9a-f]{6}$/i.test(value) ? '<i style="background:'+value+'"></i>' : ''
      return '<'+tag+'>'+swatch+escape(value)+'</'+tag+'>'
    }).join('') + '</tr>'
  }
  return '<table><thead>'+row(head,'th')+'</thead><tbody>'+rows.map(line=>row(line,'td')).join('')+'</tbody></table>'
}
function format(block) {
  if (block.startsWith('|')) return table(block)
  const end = block.indexOf('\n')
  if (end !== -1) return format(block.slice(0,end)) + format(block.slice(end+1))
  const figure = block.match(/^!\[(.+)\]\(([^#)]+)(?:#(opening|portrait))?\)$/)
  if (figure) {
    const [,caption,path,crop] = figure
    if (!readFileSync(resolve(root,path)).length) throw Error(path)
    const style = crop || (path.endsWith('.svg') ? 'logo' : path.includes('keycap') ? 'key' : 'board')
    return `<figure><a class="${style}" href="${path}"><img loading="lazy" src="${path}" alt="${escape(caption)}"></a><figcaption>${escape(caption)}</figcaption></figure>`
  }
  if (block.startsWith('### ')) return '<h3>'+escape(block.slice(4))+'</h3>'
  return '<p>'+escape(block).replace(/^(Locked|Directional|Exploratory|Superseded) — /,'<strong>$1</strong> ')+'</p>'
}
const body = chapters.map((chapter,index)=>{
  const [name,...lines] = chapter.split('\n')
  const id = name.toLowerCase().replace(/[^a-z]+/g,'-')
  const folio = String(index+1).padStart(2,'0')
  contents.push(`<a href="#${id}"><small>${folio}</small>${escape(name)}</a>`)
  return `<section id="${id}"><h2><small>${folio}</small>${escape(name)}</h2>${lines.join('\n').trim().split(/\n{2,}/).map(format).join('')}</section>`
}).join('\n')
const html = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title.slice(2))} · Living brand guide</title>
<style>${read('brand-guide/book.css')}</style>
<body id="cover"><header><a href="#cover"><img src="public/images/souraverse-logo.svg" alt="Souraverse"></a><a href="#cover">One-pager</a><a href="#contents">Chapters ↓</a></header>
<main><article aria-label="Brand summary"><div class="cover"><div><h1>${escape(heading)}</h1><p>${escape(tagline)}</p></div></div>
<div class="summary">${summary}</div><div class="byline">${escape(credit)}</div></article>
<nav id="contents" aria-label="Contents">${contents.join('')}</nav>
${body}</main><footer><a href="#cover">Back to cover ↑</a><a href="DESIGN.md">Read the source</a></footer></body></html>`
writeFileSync(resolve(root,'brand-guide.html'), html)
console.log('Built',chapters.length,'chapters')
