import type {CaptureSource,RecordingState,ChunkType} from '../shared/types';
import {renderSources,startWebcam,stopWebcam,getWebcam,webcamError} from './preview';
import {startScreen,startWebcamRec,stopAll,setChunkHandler,setDoneHandler,cleanup,getScreen} from './recorder';

const $=(id:string)=>document.getElementById(id)!;

const timer=$('timer') as HTMLDivElement;
const grid=$('sourcesGrid') as HTMLDivElement;
const loading=$('sourcesLoading') as HTMLDivElement;
const noSources=$('noSourcesMessage') as HTMLParagraphElement;
const sourcesSection=$('sourcesSection') as HTMLElement;
const previewSection=$('screenPreviewSection') as HTMLElement;
const screenVideo=$('screenPreview') as HTMLVideoElement;
const camToggle=$('webcamToggle') as HTMLInputElement;
const camVideo=$('webcamPreview') as HTMLVideoElement;
const camPlaceholder=$('webcamPlaceholder') as HTMLDivElement;
const camError=$('webcamError') as HTMLParagraphElement;
const selectedName=$('selectedSourceName') as HTMLSpanElement;
const startBtn=$('startRecordingBtn') as HTMLButtonElement;
const stopBtn=$('stopRecordingBtn') as HTMLButtonElement;
const indicator=$('recordingIndicator') as HTMLDivElement;
const refreshBtn=$('refreshSourcesBtn') as HTMLButtonElement;
const modal=$('completeModal') as HTMLDivElement;
const sessionInfo=$('sessionInfo') as HTMLParagraphElement;
const openBtn=$('openFolderBtn') as HTMLButtonElement;
const newBtn=$('newRecordingBtn') as HTMLButtonElement;
const toast=$('errorToast') as HTMLDivElement;
const toastMsg=$('errorMessage') as HTMLSpanElement;
const toastClose=$('toastClose') as HTMLButtonElement;

const state:RecordingState={
  isRecording:false,
  sessionId:null,
  selectedSourceId:null,
  screenEnabled:true,
  webcamEnabled:false,
  elapsedTime:0,
};

let selected:CaptureSource|null=null;
let timerHandle:number|null=null;
let done={screen:false,webcam:false};

function fmt(s:number):string {
  const m=Math.floor(s/60);
  const sec=s%60;
  return `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
}

function startTimer():void {
  state.elapsedTime=0;
  timer.textContent='00:00';
  timer.classList.add('recording');
  timerHandle=window.setInterval(()=>{
    state.elapsedTime++;
    timer.textContent=fmt(state.elapsedTime);
  },1000);
}

function stopTimer():void {
  if(timerHandle) clearInterval(timerHandle);
  timerHandle=null;
  timer.classList.remove('recording');
}

function showError(msg:string):void {
  toastMsg.textContent=msg;
  toast.style.display='flex';
  setTimeout(()=>toast.style.display='none',5000);
}

async function loadSources():Promise<void> {
  loading.style.display='flex';
  noSources.style.display='none';
  grid.innerHTML='';
  grid.appendChild(loading);
  try{
    const sources=await window.electronAPI.getSources();
    loading.style.display='none';
    if(sources.length===0){noSources.style.display='block';return;}
    renderSources(sources,grid,(src)=>{
      selected=src;
      state.selectedSourceId=src.id;
      selectedName.textContent=src.name;
      startBtn.disabled=false;
    });
  }catch(e){
    loading.style.display='none';
    showError('Failed to load sources.');
  }
}

async function toggleCam(on:boolean):Promise<void> {
  state.webcamEnabled=on;
  if(on){
    try{
      camError.style.display='none';
      camPlaceholder.style.display='none';
      await startWebcam(camVideo);
    }catch(e){
      camToggle.checked=false;
      state.webcamEnabled=false;
      camPlaceholder.style.display='flex';
      camError.textContent=webcamError(e);
      camError.style.display='block';
    }
  }else{
    stopWebcam(camVideo);
    camPlaceholder.style.display='flex';
    camError.style.display='none';
  }
}

function showPreview(stream:MediaStream):void {
  screenVideo.srcObject=stream;
  sourcesSection.style.display='none';
  previewSection.style.display='block';
}

function hidePreview():void {
  screenVideo.srcObject=null;
  previewSection.style.display='none';
  sourcesSection.style.display='block';
}

async function startRec():Promise<void> {
  if(!selected){showError('Select a screen first.');return;}
  try{
    const res=await window.electronAPI.createSession();
    if(!res.success||!res.sessionId){showError(res.error||'Failed to create session.');return;}
    state.sessionId=res.sessionId;
    done={screen:false,webcam:false};
    setChunkHandler(async(type:ChunkType,data:Uint8Array)=>{
      if(state.sessionId) await window.electronAPI.writeChunk(state.sessionId,type,data);
    });
    setDoneHandler((type:ChunkType)=>{
      done[type]=true;
      if(done.screen&&done.webcam) finalize();
    });
    const stream=await startScreen(selected.id);
    showPreview(stream);
    const cam=getWebcam();
    if(state.webcamEnabled&&cam) startWebcamRec(cam);
    else done.webcam=true;
    state.isRecording=true;
    updateUI(true);
    startTimer();
  }catch(e){
    showError('Failed to start recording.');
    await cleanupRec();
  }
}

async function stopRec():Promise<void> {
  stopBtn.disabled=true;
  stopBtn.textContent='Saving...';
  stopTimer();
  stopAll();
  hidePreview();
}

async function finalize():Promise<void> {
  if(!state.sessionId) return;
  try{
    const hasCam=state.webcamEnabled&&getWebcam()!==null;
    const res=await window.electronAPI.finalizeSession(state.sessionId,true,hasCam);
    if(res.success) showModal();
    else showError(res.error||'Failed to save.');
  }catch(e){
    showError('Failed to save recording.');
  }
  state.isRecording=false;
  updateUI(false);
}

async function cleanupRec():Promise<void> {
  stopTimer();
  stopAll();
  cleanup();
  hidePreview();
  state.isRecording=false;
  state.sessionId=null;
  updateUI(false);
}

function updateUI(rec:boolean):void {
  if(rec){
    startBtn.style.display='none';
    stopBtn.style.display='inline-flex';
    stopBtn.disabled=false;
    stopBtn.innerHTML='<span class="icon">⏹</span> Stop Recording';
    indicator.style.display='flex';
    refreshBtn.disabled=true;
    camToggle.disabled=true;
  }else{
    startBtn.style.display='inline-flex';
    stopBtn.style.display='none';
    indicator.style.display='none';
    refreshBtn.disabled=false;
    camToggle.disabled=false;
  }
}

function showModal():void {
  sessionInfo.textContent=`Duration: ${fmt(state.elapsedTime)} | Session: ${state.sessionId?.slice(0,8)}...`;
  modal.style.display='flex';
}

function hideModal():void {modal.style.display='none';}

async function openFolder():Promise<void> {
  if(state.sessionId) await window.electronAPI.openSessionFolder(state.sessionId);
}

function newRec():void {
  hideModal();
  state.sessionId=null;
  state.elapsedTime=0;
  timer.textContent='00:00';
}

function bind():void {
  refreshBtn.addEventListener('click',loadSources);
  camToggle.addEventListener('change',()=>toggleCam(camToggle.checked));
  startBtn.addEventListener('click',startRec);
  stopBtn.addEventListener('click',stopRec);
  openBtn.addEventListener('click',openFolder);
  newBtn.addEventListener('click',newRec);
  toastClose.addEventListener('click',()=>toast.style.display='none');
  window.electronAPI.onCleanup(()=>{
    if(state.isRecording) stopAll();
    stopWebcam(camVideo);
  });
}

async function init():Promise<void> {
  bind();
  await loadSources();
}

init();