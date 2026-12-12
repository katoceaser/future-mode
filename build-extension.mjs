import {build} from 'esbuild';
import {readFile,writeFile,copyFile} from 'node:fs/promises';
let html=await readFile('static/index.html','utf8');
html=html.replace('href="/style.css"','href="style.css"').replace('src="/app.js"','src="app.js"');
html=html.replace('</head>','<link rel="stylesheet" href="frame.css"><script type="module" src="frame.js"></script><script type="module" src="forecast.js"></script></head>');
html=html.replace('href="/"','href="#"');
html=html.replace('<div class="mode-control">','<div class="mode-control"><button id="tools" aria-expanded="false">Research tools</button><button id="ambient" aria-pressed="true">Motion on</button>');
html=html.replace('<form id="navigation"','<p id="source-context" class="source-context"></p><form id="navigation"');
html=html.replace('<html lang="en">','<html lang="en" class="portal-opening">');
html=html.replace('<body>','<body><div class="edge-atmosphere" aria-hidden="true"></div><section id="portal" class="portal" aria-label="Entering Future Mode"><div class="portal-content"><h1>Entering Future Mode</h1><div class="portal-track" aria-hidden="true"><span></span></div><div class="portal-endpoints"><span id="portal-from"></span><span id="portal-to"></span></div><time id="portal-date" aria-hidden="true"></time><p id="portal-status" role="status">Preparing your projection…</p><small>Simulation · Two calendar years ahead</small><div class="portal-actions"><button id="cancel-portal">Return to present</button><span id="portal-help" hidden><button id="setup-portal">Open setup</button><button id="retry-portal">Retry</button></span></div></div></section>');
await writeFile('extension/app.html',html);
await copyFile('static/app.js','extension/app.js');
await copyFile('static/style.css','extension/style.css');
await copyFile('static/site-view.js','extension/site-view.js');
await copyFile('static/hypothesis-view.js','extension/hypothesis-view.js');
console.log('Built extension UI from the shared workstation sources.');

await build({stdin:{contents:"export {gsap} from 'gsap'; export {ShaderMount,lensDistortionFragmentShader} from '@paper-design/shaders';",resolveDir:process.cwd()},bundle:true,format:'esm',platform:'browser',target:'chrome120',minify:true,outfile:'extension/motion-vendor.js'});
await writeFile('extension/MOTION-NOTICES.txt', 'Paper Shaders\n'+await readFile('node_modules/@paper-design/shaders/LICENSE','utf8')+'\n'+await readFile('node_modules/@paper-design/shaders/NOTICE','utf8')+'\nGSAP\n'+'GSAP '+JSON.parse(await readFile('node_modules/gsap/package.json','utf8')).version+'\nCopyright GreenSock. License: https://gsap.com/standard-license/');
