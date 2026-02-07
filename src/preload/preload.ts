import {contextBridge,ipcRenderer} from 'electron';
import type {CaptureSource,CreateSessionResult,WriteResult,FinalizeResult,ChunkType,ElectronAPI} from '../shared/types';

let cleanupFn:(()=>void)|null=null;

const api:ElectronAPI={
  getSources:async():Promise<CaptureSource[]>=>ipcRenderer.invoke('get-sources'),
  createSession:async():Promise<CreateSessionResult>=>ipcRenderer.invoke('create-session'),
  writeChunk:async(sid:string,type:ChunkType,chunk:Uint8Array):Promise<WriteResult>=>ipcRenderer.invoke('write-chunk',sid,type,chunk),
  finalizeSession:async(sid:string,hasScreen:boolean,hasWebcam:boolean):Promise<FinalizeResult>=>ipcRenderer.invoke('finalize-session',sid,hasScreen,hasWebcam),
  openSessionFolder:async(sid:string):Promise<void>=>ipcRenderer.invoke('open-session-folder',sid),
  onCleanup:(cb:()=>void):void=>{
    cleanupFn=cb;
    ipcRenderer.on('app-cleanup',()=>{if(cleanupFn)cleanupFn();});
  },
  removeCleanupListener:():void=>{
    cleanupFn=null;
    ipcRenderer.removeAllListeners('app-cleanup');
  },
};

contextBridge.exposeInMainWorld('electronAPI',api);