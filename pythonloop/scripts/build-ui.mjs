import {build} from 'esbuild';
import {execFileSync} from 'node:child_process';
await build({entryPoints:['src/ui.tsx'],bundle:true,minify:true,format:'iife',outfile:'dist/ui.js',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'}});
execFileSync(process.execPath,['node_modules/tailwindcss/lib/cli.js','-i','src/ui.css','-o','dist/ui.css','--minify'],{stdio:'inherit'});
