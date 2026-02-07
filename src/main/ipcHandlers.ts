import {ipcMain,desktopCapturer,shell} from 'electron';
import {v4 as uuid} from 'uuid';
import {CaptureSource,CreateSessionResult,WriteResult,FinalizeResult,ChunkType} from '../shared/types';
import {createSession,writeChunk,closeSession,getSessionDir,getFilePath} from './fileManager';

export function setupIPC():void {
  ipcMain.handle('get-sources',async():Promise<CaptureSource[]>=>{
    try{
      const sources=await desktopCapturer.getSources({
        types:['screen','window'],
        thumbnailSize:{width:320,height:180},
        fetchWindowIcons:true,
      });
      return sources.map((s)=>({
        id:s.id,
        name:s.name,
        thumbnail:s.thumbnail.toDataURL(),
        type:s.id.startsWith('screen:')?'screen':'window',
      }));
    }catch(e){
      console.error('Failed to get sources:',e);
      return [];
    }
  });

  ipcMain.handle('create-session',async():Promise<CreateSessionResult>=>{
    try{
      const id=uuid();
      const dir=await createSession(id);
      return {success:true,sessionId:id,directory:dir};
    }catch(e){
      return {success:false,error:(e as Error).message};
    }
  });

  ipcMain.handle('write-chunk',async(_,sid:string,type:ChunkType,data:Uint8Array):Promise<WriteResult>=>{
    try{
      await writeChunk(sid,`${type}.webm`,data);
      return {success:true};
    }catch(e){
      return {success:false,error:(e as Error).message};
    }
  });

  ipcMain.handle('finalize-session',async(_,sid:string,hasScreen:boolean,hasWebcam:boolean):Promise<FinalizeResult>=>{
    try{
      await closeSession(sid);
      const res:FinalizeResult={success:true};
      if(hasScreen) res.screenFile=getFilePath(sid,'screen');
      if(hasWebcam) res.webcamFile=getFilePath(sid,'webcam');
      return res;
    }catch(e){
      return {success:false,error:(e as Error).message};
    }
  });

  ipcMain.handle('open-session-folder',async(_,sid:string):Promise<void>=>{
    await shell.openPath(getSessionDir(sid));
  });
}

export function teardownIPC():void {
  ipcMain.removeHandler('get-sources');
  ipcMain.removeHandler('create-session');
  ipcMain.removeHandler('write-chunk');
  ipcMain.removeHandler('finalize-session');
  ipcMain.removeHandler('open-session-folder');
}