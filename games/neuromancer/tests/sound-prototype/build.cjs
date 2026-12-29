// node build.cjs out.html : the page as one file.
const fs = require('fs'), r = f => fs.readFileSync(`${__dirname}/${f}`, 'utf8');
fs.writeFileSync(process.argv[2], r('page.html').replace('/*CODE*/', () => ['kit', 'network', 'foundry', 'biomech', 'simple', 'seven', 'player', 'app'].map(f => r(f + '.js')).join('\n')));
