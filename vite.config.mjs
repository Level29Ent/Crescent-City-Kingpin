import {createHash} from 'node:crypto';
import {readdirSync,readFileSync,writeFileSync,statSync} from 'node:fs';
import {join,relative,resolve} from 'node:path';

function offlineAndClean(){
 let outDir='dist';
 return {
  name:'crescent-offline-clean-build',
  apply:'build',
  configResolved(config){outDir=resolve(config.root,config.build.outDir);},
  closeBundle(){
   const files=[];
   const walk=(dir)=>{for(const name of readdirSync(dir)){const path=join(dir,name);if(statSync(path).isDirectory())walk(path);else files.push(path);}};
   walk(outDir);
   const forbidden=/googletagmanager\.com|google-analytics\.com|GTM-[A-Z0-9]{6,}|adsbygoogle|doubleclick\.net|ca-pub-\d+|@capacitor-community\/admob|com\.google\.android\.gms\.permission\.AD_ID/i;
   const hash=createHash('sha256');
   const assets=[];
   for(const file of files.sort()){
    const name=relative(outDir,file).split('\\').join('/');
    if(name==='sw.js')continue;
    const data=readFileSync(file);
    if(/\.(html|js|css|json|webmanifest|txt)$/.test(name)){
     const match=data.toString('utf8').match(forbidden);
     if(match)throw new Error('Advertising or tracking code found in '+name+': '+match[0]);
    }
    hash.update(name).update(data);assets.push('./'+name);
   }
   const version=hash.digest('hex').slice(0,12);
   const sw="const CACHE='crescent-city-"+version+"';\nconst ASSETS="+JSON.stringify(assets)+";\n"+readFileSync(new URL('./scripts/sw-template.js',import.meta.url),'utf8');
   writeFileSync(join(outDir,'sw.js'),sw);
  }
 };
}
export default {
 plugins:[offlineAndClean()],
 build:{rollupOptions:{output:{manualChunks(id){if(id.includes('/node_modules/three/'))return 'three';}}}}
};
