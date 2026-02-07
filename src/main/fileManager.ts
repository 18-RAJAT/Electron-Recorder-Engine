import * as fs from 'fs';
import * as path from 'path';
import {app} from 'electron';

const streams:Map<string,Map<string,fs.WriteStream>>=new Map();

export function getVideosDir():string {
  return path.join(app.getAppPath(),'videos');
}

export function getSessionDir(id:string):string {
  return path.join(getVideosDir(),id);
}

export async function createSession(id:string):Promise<string> {
  const dir=getSessionDir(id);
  await fs.promises.mkdir(dir,{recursive:true});
  streams.set(id,new Map());
  return dir;
}

export async function writeChunk(sid:string,filename:string,data:Uint8Array):Promise<void> {
  const smap=streams.get(sid);
  if(!smap) throw new Error(`Session not found: ${sid}`);
  let s=smap.get(filename);
  if(!s){
    const fp=path.join(getSessionDir(sid),filename);
    s=fs.createWriteStream(fp,{flags:'a'});
    smap.set(filename,s);
  }
  return new Promise((res,rej)=>{
    s!.write(Buffer.from(data),(e)=>e?rej(e):res());
  });
}

export async function closeFile(sid:string,filename:string):Promise<void> {
  const smap=streams.get(sid);
  if(!smap) return;
  const s=smap.get(filename);
  if(s){
    return new Promise((res,rej)=>{
      s.end((e?:Error|null)=>{
        if(e) rej(e);
        else{smap.delete(filename);res();}
      });
    });
  }
}

export async function closeSession(sid:string):Promise<void> {
  const smap=streams.get(sid);
  if(!smap) return;
  const tasks:Promise<void>[]=[];
  for(const [fn] of smap) tasks.push(closeFile(sid,fn));
  await Promise.all(tasks);
  streams.delete(sid);
}

export async function closeAllSessions():Promise<void> {
  const tasks:Promise<void>[]=[];
  for(const [sid] of streams) tasks.push(closeSession(sid));
  await Promise.all(tasks);
}

export function getFilePath(sid:string,type:'screen'|'webcam'):string {
  return path.join(getSessionDir(sid),`${type}.webm`);
}