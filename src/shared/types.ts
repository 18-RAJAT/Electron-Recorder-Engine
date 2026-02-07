export interface CaptureSource {
  id:string;
  name:string;
  thumbnail:string;
  type:'screen'|'window';
}

export interface Session {
  id:string;
  directory:string;
  screenFile?:string;
  webcamFile?:string;
  startTime:number;
}

export interface RecordingState {
  isRecording:boolean;
  sessionId:string|null;
  selectedSourceId:string|null;
  screenEnabled:boolean;
  webcamEnabled:boolean;
  elapsedTime:number;
}

export type ChunkType='screen'|'webcam';

export interface WriteChunkPayload {
  sessionId:string;
  type:ChunkType;
  chunk:Uint8Array;
}

export interface CreateSessionResult {
  success:boolean;
  sessionId?:string;
  directory?:string;
  error?:string;
}

export interface WriteResult {
  success:boolean;
  error?:string;
}

export interface FinalizeResult {
  success:boolean;
  screenFile?:string;
  webcamFile?:string;
  error?:string;
}

export interface ElectronAPI {
  getSources:()=>Promise<CaptureSource[]>;
  createSession:()=>Promise<CreateSessionResult>;
  writeChunk:(sid:string,type:ChunkType,chunk:Uint8Array)=>Promise<WriteResult>;
  finalizeSession:(sid:string,hasScreen:boolean,hasWebcam:boolean)=>Promise<FinalizeResult>;
  openSessionFolder:(sid:string)=>Promise<void>;
  onCleanup:(cb:()=>void)=>void;
  removeCleanupListener:()=>void;
}

declare global {
  interface Window {
    electronAPI:ElectronAPI;
  }
}