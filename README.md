# Screen & Webcam Recorder

A production-ready cross-platform Electron desktop application for recording screens/windows and optionally webcam video.

## Features

- **Screen & Window Selection**: Lists all available screens and application windows with preview thumbnails
- **Webcam Toggle**: Independent webcam recording with live preview
- **Session-based Storage**: Each recording session creates a unique directory with UUID
- **Atomic File Writes**: Stream-based writing ensures data integrity
- **Graceful Error Handling**: User-friendly error messages for all edge cases

## Architecture

```
src/
├── main/                    # Main process (Node.js)
│   ├── main.ts             # App lifecycle, window management
│   ├── ipcHandlers.ts      # IPC channel handlers
│   └── fileManager.ts      # Filesystem operations
├── preload/                 # Preload script
│   └── preload.ts          # Context bridge API
├── renderer/                # Renderer process (Browser)
│   ├── index.html          # UI template
│   ├── styles.css          # Styling
│   ├── ui.ts               # DOM manipulation
│   ├── recorder.ts         # MediaRecorder logic
│   └── preview.ts          # Source previews
├── shared/                  # Shared code
│   └── types.ts            # TypeScript interfaces
└── videos/                  # Recording output (auto-created)
    └── <uuid>/
        ├── screen.webm
        └── webcam.webm
```

### Design Principles

1. **No Node APIs in Renderer**: All filesystem/system operations go through IPC
2. **Strong Typing**: TypeScript throughout with explicit interfaces
3. **Non-blocking I/O**: All filesystem operations are async
4. **Context Isolation**: Uses `contextBridge` for secure IPC

## Setup

### Prerequisites

- Node.js 18+ 
- npm 9+
- macOS, Windows, or Linux

### Installation

```bash
# Clone or navigate to the project
cd /path/to/project

# Install dependencies
npm install

# Start the application
npm start
```

### Scripts

| Command | Description |
|---------|-------------|
| `npm install` | Install all dependencies |
| `npm start` | Build and run the application |
| `npm run build` | Compile TypeScript only |
| `npm run dev` | Build and run (same as start) |
| `npm run clean` | Remove build artifacts |

## Usage

1. **Grant Permissions**: On first launch, grant screen recording and camera permissions when prompted
2. **Select Source**: Click on a screen or window thumbnail to select it
3. **Enable Webcam** (optional): Toggle the webcam switch to enable webcam recording
4. **Start Recording**: Click "Start Recording" to begin
5. **Stop Recording**: Click "Stop Recording" when done
6. **Access Files**: Click "Open Folder" to view the recorded files

## Output Format

- **Video Codec**: VP9 (preferred) or VP8
- **Container**: WebM
- **Files**: 
  - `screen.webm` - Screen/window recording
  - `webcam.webm` - Webcam recording (if enabled)

## Limitations

1. **No Audio Recording**: Current version records video only
2. **No Video Merging**: Screen and webcam are saved as separate files
3. **macOS Permissions**: Requires explicit screen recording permission in System Preferences
4. **File Size**: No automatic file size limits or compression

## Error Handling

| Scenario | Behavior |
|----------|----------|
| Camera permission denied | Shows error message, screen recording still works |
| No camera available | Shows "No camera found" message |
| No capture sources | Shows retry option with permission guidance |
| Disk write failure | Displays error toast, attempts cleanup |
| App closed during recording | Finalizes streams on shutdown |

## Troubleshooting

### No screens/windows appear

1. Go to **System Preferences > Security & Privacy > Privacy > Screen Recording**
2. Enable the Electron app
3. Restart the application

### Camera not working

1. Go to **System Preferences > Security & Privacy > Privacy > Camera**
2. Enable the Electron app
3. Toggle the webcam switch off and on

### Recording fails to start

- Ensure no other application is using the screen capture
- Try selecting a different source
