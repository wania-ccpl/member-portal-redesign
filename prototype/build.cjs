// Builds member-portal.html (single file, logo embedded) from src/member-portal.html. Usage: node prototype/build.cjs
// (.cjs because the repo's package.json is "type": "module")
const fs = require('node:fs')
const path = require('node:path')

const src = fs.readFileSync(path.join(__dirname, 'src/member-portal.html'), 'utf8')
const png = fs.readFileSync(path.join(__dirname, '../public/assets/images/ccpl-mark.png')).toString('base64')
const out = src.replace('__LOGO__', 'data:image/png;base64,' + png)
new Function(out.slice(out.indexOf('<script>') + 8, out.lastIndexOf('</script>'))) // throws on a syntax error
fs.writeFileSync(path.join(__dirname, 'member-portal.html'), out)
console.log('built member-portal.html')
