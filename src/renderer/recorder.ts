import type {ChunkType} from '../shared/types';

let screenRec:MediaRecorder|null=null;
let webcamRec:MediaRecorder|null=null;
let screenStream:MediaStream|null=null;
let pending:Map<ChunkType,Promise<void>[]>=new Map();

type ChunkFn=(type:ChunkType,data:Uint8Array)=>Promise<void>;
type DoneFn=(type:ChunkType)=>void;

let onChunk:ChunkFn|null=null;
let onDone:DoneFn|null=null;

export function setChunkHandler(fn:ChunkFn):void {onChunk=fn;}
export function setDoneHandler(fn:DoneFn):void {onDone=fn;}

function getMime():string {
  const types=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'];
  for(const t of types) if(MediaRecorder.isTypeSupported(t)) return t;
  return '';
}

function createRec(stream:MediaStream,type:ChunkType):MediaRecorder {
  const rec=new MediaRecorder(stream,{mimeType:getMime()||undefined,videoBitsPerSecond:2500000});
  pending.set(type,[]);
  rec.ondataavailable=async(e:BlobEvent)=>{
    if(e.data.size>0&&onChunk){
      const buf=await e.data.arrayBuffer();
      const p=onChunk(type,new Uint8Array(buf)).catch(()=>{});
      pending.get(type)?.push(p);
    }
  };
  rec.onstop=async()=>{
    const tasks=pending.get(type)||[];
    await Promise.all(tasks);
    pending.set(type,[]);
    if(onDone) onDone(type);
  };
  return rec;
}

export function getScreen():MediaStream|null {return screenStream;}

export async function startScreen(sourceId:string):Promise<MediaStream> {
  screenStream=await navigator.mediaDevices.getUserMedia({
    audio:false,
    video:{
      // @ts-expect-error Electron-specific
      mandatory:{
        chromeMediaSource:'desktop',
        chromeMediaSourceId:sourceId,
        minWidth:1280,maxWidth:3840,
        minHeight:720,maxHeight:2160,
      },
    },
  });
  screenRec=createRec(screenStream,'screen');
  screenRec.start(1000);
  return screenStream;
}

export function startWebcamRec(stream:MediaStream):void {
  if(!stream?.active) throw new Error('No active webcam');
  webcamRec=createRec(stream,'webcam');
  webcamRec.start(1000);
}

export function stopScreen():void {
  if(screenRec?.state!=='inactive'){screenRec?.requestData();screenRec?.stop();}
  screenStream?.getTracks().forEach((t)=>t.stop());
  screenStream=null;
  screenRec=null;
}

export function stopWebcamRec():void {
  if(webcamRec?.state!=='inactive'){webcamRec?.requestData();webcamRec?.stop();}
  webcamRec=null;
}

export function stopAll():void {stopScreen();stopWebcamRec();}

export function isRecording():boolean {
  return screenRec?.state==='recording'||webcamRec?.state==='recording';
}

export function cleanup():void {
  stopAll();
  onChunk=null;
  onDone=null;
  pending.clear();
}