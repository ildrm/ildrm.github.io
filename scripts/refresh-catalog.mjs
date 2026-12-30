import fs from 'node:fs/promises';
import {eligible} from '../project-catalog.js';
const OWNER='ildrm',repositories=[];let complete=false;
for(let page=1;page<=100;page++){
 const response=await fetch(`https://api.github.com/users/${OWNER}/repos?type=owner&sort=full_name&direction=asc&per_page=100&page=${page}`,{headers:{Accept:'application/vnd.github+json','User-Agent':'ildrm-public-portfolio-catalog'},signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw new Error('GitHub returned '+response.status+'; preserving verified previous catalog');
 const rows=await response.json();if(!Array.isArray(rows))throw new Error('Invalid GitHub response');
 repositories.push(...rows.filter(eligible).map(r=>({id:r.id,name:r.name,owner:OWNER,private:false,fork:false,visibility:'public',description:r.description,language:r.language,archived:r.archived,stargazers_count:r.stargazers_count,forks_count:r.forks_count,updated_at:r.updated_at,created_at:r.created_at,topics:r.topics})));
 if(rows.length<100){complete=true;break}
}
if(!complete)throw new Error('Incomplete pagination; preserving previous catalog.');
const target=new URL('../project-catalog.json',import.meta.url);
// Avoid artificial commits just because the timestamp changed.
let old;try{old=JSON.parse(await fs.readFile(target,'utf8'))}catch{}
if(old&&JSON.stringify(old.repositories)===JSON.stringify(repositories)){console.log('No catalog changes');process.exit(0)}
const tmp=new URL('../project-catalog.json.tmp',import.meta.url);await fs.writeFile(tmp,JSON.stringify({generatedAt:new Date().toISOString(),repositories},null,2)+'\n');await fs.rename(tmp,target);console.log('Refreshed '+repositories.length+' public original repositories.');
