// Serves this folder's member-portal.html at http://localhost:5179 so the prototype can be opened in a browser
// tab or shown to someone on the same network. Usage: node prototype/serve.cjs
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')

const file = path.join(__dirname, 'member-portal.html')
http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
  fs.createReadStream(file).pipe(res)
}).listen(5179, () => console.log('Member portal prototype on http://localhost:5179'))
