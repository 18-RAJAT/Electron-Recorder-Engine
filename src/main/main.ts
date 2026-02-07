import {app,BrowserWindow,systemPreferences} from 'electron';
import * as path from 'path';
import {setupIPC,teardownIPC} from './ipcHandlers';
import {closeAllSessions} from './fileManager';

let win:BrowserWindow|null=null;

async function createWindow():Promise<void> {
  win=new BrowserWindow({
    width:1200,height:800,minWidth:900,minHeight:600,
    title:'Screen & Webcam Recorder',
    backgroundColor:'#1a1a2e',
    webPreferences:{
      preload:path.join(__dirname,'../preload/preload.js'),
      contextIsolation:true,
      nodeIntegration:false,
      sandbox:false,
    },
  });
  await win.loadFile(path.join(__dirname,'../renderer/index.html'));
  win.on('closed',()=>{win=null;});
}

async function requestPerms():Promise<void> {
  if(process.platform!=='darwin') return;
  const cam=systemPreferences.getMediaAccessStatus('camera');
  if(cam!=='granted') await systemPreferences.askForMediaAccess('camera').catch(()=>{});
  const mic=systemPreferences.getMediaAccessStatus('microphone');
  if(mic!=='granted') await systemPreferences.askForMediaAccess('microphone').catch(()=>{});
}

async function shutdown():Promise<void> {
  if(win&&!win.isDestroyed()){
    win.webContents.send('app-cleanup');
    await new Promise((r)=>setTimeout(r,500));
  }
  await closeAllSessions();
  teardownIPC();
}

app.whenReady().then(async()=>{
  setupIPC();
  await requestPerms();
  await createWindow();
  app.on('activate',async()=>{
    if(BrowserWindow.getAllWindows().length===0) await createWindow();
  });
});

app.on('window-all-closed',()=>{
  if(process.platform!=='darwin') app.quit();
});

app.on('before-quit',async(e)=>{
  e.preventDefault();
  await shutdown();
  app.exit(0);
});

process.on('uncaughtException',(e)=>console.error('Uncaught:',e));
process.on('unhandledRejection',(r)=>console.error('Unhandled:',r));