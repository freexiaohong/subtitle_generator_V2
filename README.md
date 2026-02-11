# Subtitle Generator

A professional subtitle generation tool powered by Azure OpenAI Whisper for transcription and GPT for translation. Built with React, TypeScript, Vite, and React Router.

## Features

### 📚 History & Persistence

#### Local Storage History
- **Auto-save**: Transcriptions automatically saved after completion
- **Persistent storage**: All work survives page refreshes
- **Smart organization**: Most recent first, with timestamps
- **Quick access**: Load any previous transcription with one click
- **Metadata display**: Shows file name, type, date, segment count, translation status
- **Capacity limit**: Stores up to 50 entries (prevents storage overflow)

#### History Management
- **Delete individual entries**: Remove unwanted transcriptions
- **File extension badges**: Clean display with separate metadata
- **Translation tracking**: Shows which language was used
- **Context preservation**: All original context fields restored on load

### 🧭 Navigation & Routing

#### Clean URL Structure
- **Home page** (`/`): File upload, context configuration, and history
- **Edit page** (`/edit/:id`): View and edit specific transcriptions
- **Browser support**: Back/forward buttons work correctly
- **Bookmarkable**: Share or bookmark specific transcriptions

#### Intuitive Flow
- **Seamless transitions**: Auto-navigate after transcription
- **Back to home**: Always accessible from edit page
- **Context retention**: No data loss when navigating

### 🎙️ Transcription

#### Real-Time Progress & Streaming Results
- **Step-by-step transcription**: Results appear chunk by chunk as they're processed
- **Real-time upload progress**: See upload percentage for each chunk
- **Adaptive UI**:
  - Centered progress view when starting
  - Compact top progress bar once content appears
  - Live segment preview during transcription
- **Accurate progress bar**: Based on completed chunks (not mixed with upload progress)

#### Smart Chunking
- **Automatic chunking**: Large files automatically split into manageable chunks
- **Direct upload**: Small files sent directly without chunking
- **Configurable limits**: Adjustable chunk size and upload limits

#### Context-Aware Transcription
- **Context fields**: Type, speakers, topic, key terms, and notes
- **Improved accuracy**: Context helps Whisper understand specialized terminology
- **Prompt integration**: Context automatically integrated into transcription requests

### 🌐 Translation

#### Intelligent Translation
- **Smart incremental translation**: Only translates new/untranslated segments
- **Preserves existing translations**: Manual edits and previous translations are kept
- **Batch processing**: Translates segments in batches for efficiency
- **Context-aware**: Uses transcription context for accurate translations

#### Live Translation
- **Translate during transcription**: Start translating before all chunks finish
- **Progressive workflow**: Translate first chunk while waiting for others
- **Per-segment translation**: Click any segment to translate individually

#### Multi-Language Support
- Supports multiple target languages
- **Default language**: Chinese (Simplified)
- Language selector in translation controls
- Maintains source and target text side by side

### ✏️ Editing

#### Subtitle Editor
- **Live editing**: Edit both original and translated text
- **Read-only preview during transcription**: View segments as they arrive
- **Full editing after completion**: Edit any segment freely
- **Timestamp display**: See exact timing for each segment
- **Segment management**: Add, remove, or modify subtitle segments

#### Real-Time Sync
- **Partial segments sync**: Changes persist through transcription
- **State management**: Seamless transition from transcription to editing
- **No data loss**: All edits preserved when transcription completes

### 💾 Export Options

#### Flexible Export
- **Multiple export modes**:
  - Both files (original + translation)
  - Original only
  - Translation only
- **SRT format**: Standard SubRip subtitle format
- **Filename handling**: Automatic base name extraction
- **Sequential downloads**: Files download one after another

#### Export During Transcription
- **Partial export**: Export segments as they're transcribed
- **Progressive workflow**: Don't wait for completion
- **Live preview export**: Export what you see

### 🎯 Progress Tracking

#### Comprehensive Progress Display

**Upload Phase**:
- Real-time upload percentage
- "Uploading part X of Y (45% uploaded)"
- Blue indicator for upload status

**Processing Phase**:
- "Processing part X of Y"
- Waiting for transcription response

**Progress Bar**:
- Only moves when chunks complete (not during upload/processing)
- Accurate completion percentage
- Smooth animations

### 🎨 User Interface

#### Adaptive Layout
- **Home page**: Clean, organized workflow
  - File uploader or selected file card
  - Unified container with dividers (file + context + action)
  - History list below
- **Transcription view**:
  - Centered progress (no content yet)
  - Top bar + live results (once segments appear)
- **Edit page**: Full subtitle editor with controls
- **Error handling**: Clear error messages with recovery options

#### Professional Design
- Dark theme optimized for long sessions
- Glassmorphism effects (backdrop blur)
- Smooth transitions and animations
- Responsive layout
- Accessible controls
- Clean file extension badges
- Visual grouping with dividers

#### Improved Upload Experience
- **File card replaces uploader**: No confusion about location
- **Unified container**: File info + context form in one visual unit
- **Section dividers**: Clear separation without redundant borders
- **Remove file button**: Easy way to choose a different file
- **Context only when needed**: Form appears after file upload

### ⚙️ Configuration

#### Environment Variables
Required in `.env`:
```env
VITE_AZURE_ENDPOINT=your_azure_endpoint
VITE_AZURE_WHISPER_DEPLOYMENT=your_whisper_deployment
VITE_AZURE_GPT_DEPLOYMENT=your_gpt_deployment
VITE_AZURE_API_KEY=your_api_key
```

#### Supported File Formats
- Audio: MP3, WAV, M4A, etc.
- Video: MP4, MOV, AVI, etc.
- Any format supported by Azure OpenAI Whisper

#### File Size Limits
- **Direct upload**: Files ≤ 25MB
- **Chunked upload**: Files > 25MB (automatic)
- **Maximum**: Depends on Azure limits

## Technical Details

### Architecture

#### State Management
- React hooks for local state
- Custom hooks for transcription and translation
- Real-time state synchronization
- Persistent segment updates

#### API Integration
- **Azure OpenAI Whisper**: Audio/video transcription
- **Azure OpenAI GPT**: Translation services
- **XMLHttpRequest**: Upload progress tracking
- **Fetch API**: Standard HTTP requests

#### File Processing
- Audio chunking with overlap
- WAV format conversion
- Blob handling for chunks
- FormData for uploads

### Key Components

#### Hooks
- `useTranscription`: Manages transcription lifecycle
- `useTranslation`: Handles translation operations
- `useTranscriptionHistory`: History management with localStorage
- `useLocalStorage`: Generic storage hook
- Progress callbacks and state updates

#### Services
- `whisperApi.ts`: Whisper transcription API
- `gptApi.ts`: GPT translation API
- `chunkedTranscription.ts`: Chunk processing
- `audioChunker.ts`: Audio file splitting

#### Components
- `FileUploader`: Drag-and-drop file upload
- `ContextForm`: Transcription context input
- `TranscriptionProgress`: Centered progress view
- `TopProgressBar`: Compact progress bar
- `SubtitleEditor`: Segment editing interface
- `TranslationControls`: Translation UI
- `TranscriptionHistory`: History list with load/delete
- `ExportButton`: Multi-option export

#### Pages
- `HomePage`: File upload, context, history (route: `/`)
- `EditPage`: Transcription editing (route: `/edit/:id`)

### Performance Optimizations

- **Chunked processing**: Large files handled efficiently
- **Batch translation**: Multiple segments translated together
- **Progress callbacks**: Avoid state update bottlenecks
- **Memoization**: Prevent unnecessary re-renders
- **Lazy updates**: Debounced progress updates

## Development

### Setup
```bash
npm install
npm run dev
```

### Build
```bash
npm run build
```

### Tech Stack
- **React 18**: UI framework
- **TypeScript**: Type safety
- **React Router**: Client-side routing
- **Vite**: Build tool & dev server
- **Tailwind CSS**: Styling
- **Lucide React**: Icons
- **Azure OpenAI**: Transcription & translation
- **localStorage**: Persistent history storage

## Usage Workflow

### Basic Workflow
1. **Upload**: Select audio/video file (replaces uploader)
2. **Configure**: Add context in the unified container (optional)
3. **Transcribe**: Click "Transcribe" button
4. **Watch**: See results appear in real-time as chunks complete
5. **Auto-save**: Transcription saved and navigate to edit page
6. **Translate**: (Optional) Translate to Chinese or other language
7. **Edit**: Review and edit segments
8. **Export**: Download SRT files
9. **Back to home**: Return to home page anytime

### Advanced Workflow
1. **Start transcription**: Large file begins processing
2. **First chunk completes**: Segments appear in preview
3. **View partial results**: Live preview during transcription
4. **Auto-save**: Transcription saved to history on completion
5. **Navigate to edit page**: Automatically opens in editing view
6. **Translate**: Click translate (defaults to Chinese)
7. **Edit segments**: Make any necessary corrections
8. **Export**: Download SRT files
9. **Back to home**: Return to upload another file
10. **Load from history**: Resume any previous transcription

## Features Summary

### ✅ Implemented
- [x] Real-time step-by-step transcription
- [x] Upload progress tracking
- [x] Adaptive progress UI
- [x] Smart incremental translation
- [x] Live editing during transcription
- [x] Flexible export options
- [x] Context-aware transcription
- [x] Batch translation
- [x] Per-segment translation
- [x] Error handling & recovery
- [x] Dark theme UI
- [x] Progress bar accuracy
- [x] Partial segment sync
- [x] **Transcription history with localStorage**
- [x] **React Router navigation**
- [x] **Improved upload UX with unified container**
- [x] **File extension metadata badges**
- [x] **Chinese default translation language**
- [x] **Real-time partial segment display**
- [x] **Auto-save functionality**

### 🚧 Future Enhancements
- [ ] Media player integration
- [ ] Timeline visualization
- [ ] Subtitle preview overlay
- [ ] Multiple file batch processing
- [ ] Custom keyboard shortcuts
- [ ] Subtitle format conversion (VTT, ASS, etc.)
- [ ] Waveform visualization
- [ ] Cloud storage integration
- [ ] IndexedDB migration for unlimited history
- [ ] History search and filtering
- [ ] Export/import history backup

## License

Private project.

## Credits

Built with:
- Azure OpenAI Whisper (transcription)
- Azure OpenAI GPT (translation)
- React 18 + TypeScript + Vite
- React Router (client-side routing)
- Tailwind CSS + Lucide Icons
- localStorage API (persistent history)
