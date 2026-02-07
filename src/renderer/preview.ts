import type {CaptureSource} from '../shared/types';

let camStream:MediaStream|null=null;

export function renderSources(sources:CaptureSource[],container:HTMLElement,onSelect:(src:CaptureSource)=>void):void {
  container.innerHTML='';
  if(sources.length===0) return;
  sources.forEach((src)=>{
    const card=document.createElement('div');
    card.className='source-card';
    card.dataset.sourceId=src.id;
    card.innerHTML=`
      <span class="source-type">${src.type}</span>
      <img class="source-thumbnail" src="${src.thumbnail}" alt="${src.name}">
      <div class="source-name" title="${src.name}">${src.name}</div>
    `;
    card.addEventListener('click',()=>{
      container.querySelectorAll('.source-card').forEach((c)=>c.classList.remove('selected'));
      card.classList.add('selected');
      onSelect(src);
    });
    container.appendChild(card);
  });
}

export async function startWebcam(video:HTMLVideoElement):Promise<MediaStream> {
  stopWebcam(video);
  camStream=await navigator.mediaDevices.getUserMedia({
    video:{width:{ideal:640},height:{ideal:480},facingMode:'user'},
    audio:false,
  });
  video.srcObject=camStream;
  video.classList.add('active');
  return camStream;
}

export function stopWebcam(video:HTMLVideoElement):void {
  if(camStream){
    camStream.getTracks().forEach((t)=>t.stop());
    camStream=null;
  }
  video.srcObject=null;
  video.classList.remove('active');
}

export function getWebcam():MediaStream|null {
  return camStream;
}

export function isWebcamOn():boolean {
  return camStream!==null&&camStream.active;
}

export function webcamError(err:unknown):string {
  if(err instanceof Error){
    if(err.name==='NotAllowedError') return 'Camera permission denied.';
    if(err.name==='NotFoundError') return 'No camera found.';
    if(err.name==='NotReadableError') return 'Camera in use by another app.';
    return `Camera error: ${err.message}`;
  }
  return 'Unknown camera error.';
}