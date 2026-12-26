// Installs local native integration into generated Capacitor projects. Does not build or publish.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const at=(...p)=>path.join(root,...p);
const copy=(from,to)=>{fs.mkdirSync(path.dirname(at(to)),{recursive:true});fs.copyFileSync(at(from),at(to));};
let installed=0;
if(fs.existsSync(at('android'))){
 const dir='android/app/src/main/java/com/level29ent/crescentcitykingpin/';
 copy('native/android/CrescentBillingPlugin.java',dir+'CrescentBillingPlugin.java');
 copy('native/android/MainActivity.java',dir+'MainActivity.java');
 const manifest=at('android/app/src/main/AndroidManifest.xml');
 let xml=fs.readFileSync(manifest,'utf8');
 if(!xml.includes('xmlns:tools='))xml=xml.replace('<manifest ','<manifest xmlns:tools="http://schemas.android.com/tools" ');
 const fragment=fs.readFileSync(at('native/android/AndroidManifest.fragment.xml'),'utf8');
 for(const line of fragment.split('\n').filter(l=>l.includes('<uses-permission'))){
  const name=line.match(/android:name="([^"]+)"/)[1];
  xml=xml.replace(new RegExp('\\s*<uses-permission\\b[^>]*android:name="'+name.replaceAll('.','\\.')+'"[^>]*/>','g'),'');
  xml=xml.replace('</manifest>',line+'\n</manifest>');
 }
 fs.writeFileSync(manifest,xml);
 const gradle=at('android/app/build.gradle');let g=fs.readFileSync(gradle,'utf8');
 if(!g.includes('com.android.billingclient:billing:')){
  if(!/dependencies\s*\{/.test(g))throw new Error('Android dependencies block not found');
  g=g.replace(/dependencies\s*\{/,"dependencies {\n    implementation 'com.android.billingclient:billing:8.3.0'");
  fs.writeFileSync(gradle,g);
 }
 installed++;console.log('Installed Android billing and permission configuration.');
}
if(fs.existsSync(at('ios'))){
 copy('native/ios/CrescentBillingPlugin.swift','ios/App/App/CrescentBillingPlugin.swift');
 copy('native/ios/PrivacyInfo.xcprivacy','ios/App/App/PrivacyInfo.xcprivacy');
 copy('native/ios/CrescentCity.storekit','ios/App/CrescentCity.storekit');
 const story=at('ios/App/App/Base.lproj/Main.storyboard');
 let xml=fs.readFileSync(story,'utf8');
 if(xml.includes('customClass="CAPBridgeViewController"')){
  xml=xml.replace('customClass="CAPBridgeViewController" customModule="Capacitor"','customClass="CrescentBridgeViewController" customModule="App" customModuleProvider="target"');
  fs.writeFileSync(story,xml);
 }else if(!xml.includes('customClass="CrescentBridgeViewController"'))throw new Error('Set the iOS root view controller to CrescentBridgeViewController in Xcode.');
 installed++;console.log('Installed iOS files. Add CrescentBillingPlugin.swift and PrivacyInfo.xcprivacy to the App target in Xcode if they are not included automatically.');
}
if(!installed){console.error('No native projects found. Run npx cap add android and/or npx cap add ios first.');process.exitCode=1;}
