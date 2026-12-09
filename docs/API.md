# Coruja Ninja OS - API Documentation

## Overview

Coruja Ninja OS exposes two main API surfaces:
1. **Tauri Commands** (Rust → Frontend) - Native desktop capabilities
2. **Hermes Gateway API** (REST + WebSocket) - AI agent orchestration

---

## Tauri Commands (Rust)

All commands are invoked via `window.__TAURI__.invoke('command_name', args)` from the frontend.

### System Commands

#### `get_system_status`
Returns current system health status.

**Input:** `{}`
**Output:**
```typescript
interface SystemStatus {
  brain: { ok: boolean; path: string; lastSync: string };
  voice: { ok: boolean; engine: 'voice-studio' | 'edge' | 'none'; voice: string };
  model: { ok: boolean; provider: string; model: string; latency: number };
  sync: { status: 'synced' | 'pending' | 'error'; lastCommit: string; pushed: boolean };
  tasks: { running: number; pending: number; failed: number };
}
```

#### `open_external_url`
Opens URL in system default browser.

**Input:** `{ url: string }`
**Output:** `{ success: boolean }`

#### `show_notification`
Shows system notification.

**Input:** `{ title: string; body: string; icon?: string }`
**Output:** `{ success: boolean }`

### Voice Commands

#### `start_listening`
Activates microphone and STT.

**Input:** `{ mode: 'push-to-talk' | 'tap-to-talk' | 'hold-to-talk' }`
**Output:** `{ sessionId: string }`

#### `stop_listening`
Stops microphone capture.

**Input:** `{ sessionId: string }`
**Output:** `{ transcript: string; duration: number }`

#### `speak`
Text-to-speech via VoiceStudio.

**Input:** `{ text: string; voice?: string; speed?: number }`
**Output:** `{ success: boolean; duration: number }`

#### `get_voices`
Lists available TTS voices.

**Input:** `{}`
**Output:** `{ voices: Array<{ id: string; name: string; lang: string }> }`

### File System Commands

#### `read_file`
Reads file from allowed directories.

**Input:** `{ path: string }`
**Output:** `{ content: string }`

#### `write_file`
Writes file to allowed directories.

**Input:** `{ path: string; content: string }`
**Output:** `{ success: boolean }`

#### `list_directory`
Lists directory contents.

**Input:** `{ path: string }`
**Output:** `{ entries: Array<{ name: string; isDir: boolean; size: number }> }`

### Shell Commands

#### `run_command`
Executes allowlisted shell command.

**Input:** `{ cmd: 'whisper' | 'git'; args: string[] }`
**Output:** `{ stdout: string; stderr: string; code: number }`

### Shortcut Commands

#### `register_global_shortcut`
Registers global hotkey.

**Input:** `{ accelerator: string; action: string }`
**Output:** `{ success: boolean }`

#### `unregister_global_shortcut`
Unregisters global hotkey.

**Input:** `{ accelerator: string }`
**Output:** `{ success: boolean }`

### Clipboard Commands

#### `read_clipboard`
Reads clipboard text.

**Input:** `{}`
**Output:** `{ text: string }`

#### `write_clipboard`
Writes text to clipboard.

**Input:** `{ text: string }`
**Output:** `{ success: boolean }`

### Updater Commands

#### `check_update`
Checks for application updates.

**Input:** `{}`
**Output:** `{ available: boolean; version: string; notes: string; date: string }`

#### `install_update`
Installs available update.

**Input:** `{}`
**Output:** `{ success: boolean; restartRequired: boolean }`

---

## Hermes Gateway API

Base URL: `http://localhost:8642` (configurable)

### Authentication

All endpoints require `Authorization: Bearer <token>` header.
Token obtained via Supabase Auth.

### REST Endpoints

#### Chat Completions (OpenAI Compatible)

##### `POST /v1/chat/completions`
Creates a chat completion.

**Request:**
```typescript
interface ChatRequest {
  model: string;
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
  temperature?: number;
  max_tokens?: number;
  stream?: boolean;
  tools?: Tool[];
  tool_choice?: 'auto' | 'none' | { type: 'function'; function: { name: string } };
}
```

**Response (non-streaming):**
```typescript
interface ChatResponse {
  id: string;
  object: 'chat.completion';
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: { role: 'assistant'; content: string | null; tool_calls?: ToolCall[] };
    finish_reason: 'stop' | 'length' | 'tool_calls';
  }>;
  usage: { prompt_tokens: number; completion_tokens: number; total_tokens: number };
}
```

**Response (streaming):** Server-Sent Events with `data: <chunk>`

##### `GET /v1/models`
Lists available models.

**Response:**
```typescript
interface ModelsResponse {
  object: 'list';
  data: Array<{ id: string; object: 'model'; owned_by: string }>;
}
```

#### Agents

##### `POST /v1/agents`
Creates a new agent.

**Request:**
```typescript
interface CreateAgentRequest {
  name: string;
  role: string;
  description: string;
  model: string;
  tools: string[];
  instructions: string;
}
```

##### `GET /v1/agents/:id`
Gets agent details.

##### `PATCH /v1/agents/:id`
Updates agent.

##### `DELETE /v1/agents/:id`
Deletes agent.

##### `POST /v1/agents/:id/runs`
Runs an agent task.

**Request:**
```typescript
interface RunRequest {
  task: string;
  context?: Record<string, any>;
  stream?: boolean;
}
```

#### Memory

##### `POST /v1/memory/recall`
Recalls facts from memory.

**Request:**
```typescript
interface RecallRequest {
  query: string;
  entity?: string;
  budget_tokens?: number;
}
```

##### `POST /v1/memory/remember`
Stores facts in memory.

**Request:**
```typescript
interface RememberRequest {
  facts: Array<{
    fact: string;
    provenance: string;
    kind?: 'event' | 'preference' | 'commitment' | 'belief' | 'fact';
    entity?: string;
  }>;
}
```

#### Kanban

##### `GET /v1/kanban/boards`
Lists boards.

##### `POST /v1/kanban/tasks`
Creates task.

**Request:**
```typescript
interface CreateTaskRequest {
  title: string;
  body: string;
  assignee: string;
  parents?: string[];
  priority?: number;
}
```

##### `PATCH /v1/kanban/tasks/:id`
Updates task.

### WebSocket Endpoints

#### `WS /v1/ws/chat`
Real-time chat streaming.

**Messages:**
```typescript
// Client → Server
{ type: 'chat', payload: ChatRequest }
{ type: 'ping' }

// Server → Client
{ type: 'chunk', payload: { delta: string } }
{ type: 'tool_call', payload: ToolCall }
{ type: 'done', payload: { usage: Usage } }
{ type: 'error', payload: { message: string } }
{ type: 'pong' }
```

#### `WS /v1/ws/agent/:id`
Real-time agent execution.

**Messages:**
```typescript
// Server → Client
{ type: 'thinking', payload: { step: string } }
{ type: 'tool_start', payload: { tool: string; args: any } }
{ type: 'tool_end', payload: { tool: string; result: any } }
{ type: 'output', payload: { content: string } }
{ type: 'complete', payload: { result: any } }
{ type: 'error', payload: { message: string } }
```

#### `WS /v1/ws/events`
System events (notifications, status changes).

**Messages:**
```typescript
// Server → Client
{ type: 'notification', payload: { title: string; body: string } }
{ type: 'status_change', payload: { component: string; status: string } }
{ type: 'task_update', payload: { taskId: string; status: string } }
```

---

## TypeScript Types (Frontend)

```typescript
// src-tauri/src/types.ts (generated by tauri-cli)

interface SystemStatus {
  brain: BrainStatus;
  voice: VoiceStatus;
  model: ModelStatus;
  sync: SyncStatus;
  tasks: TaskStatus;
}

interface BrainStatus {
  ok: boolean;
  path: string;
  lastSync: string;
}

interface VoiceStatus {
  ok: boolean;
  engine: 'voice-studio' | 'edge' | 'none';
  voice: string;
}

interface ModelStatus {
  ok: boolean;
  provider: string;
  model: string;
  latency: number;
}

interface SyncStatus {
  status: 'synced' | 'pending' | 'error';
  lastCommit: string;
  pushed: boolean;
}

interface TaskStatus {
  running: number;
  pending: number;
  failed: number;
}

// Voice
interface VoiceSession {
  sessionId: string;
  mode: 'push-to-talk' | 'tap-to-talk' | 'hold-to-talk';
}

interface TranscriptResult {
  transcript: string;
  duration: number;
}

interface VoiceInfo {
  id: string;
  name: string;
  lang: string;
}

// File System
interface FileEntry {
  name: string;
  isDir: boolean;
  size: number;
}

// Shell
interface CommandResult {
  stdout: string;
  stderr: string;
  code: number;
}

// Updater
interface UpdateInfo {
  available: boolean;
  version: string;
  notes: string;
  date: string;
}

// Hermes API
interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
  tool_calls?: ToolCall[];
}

interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

interface Tool {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, any>;
  };
}

interface Usage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}
```

---

## Rust Types (Backend)

```rust
// src-tauri/src/types.rs

use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
pub struct SystemStatus {
    pub brain: BrainStatus,
    pub voice: VoiceStatus,
    pub model: ModelStatus,
    pub sync: SyncStatus,
    pub tasks: TaskStatus,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct BrainStatus {
    pub ok: bool,
    pub path: String,
    pub last_sync: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct VoiceStatus {
    pub ok: bool,
    pub engine: VoiceEngine,
    pub voice: String,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum VoiceEngine {
    VoiceStudio,
    Edge,
    None,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ModelStatus {
    pub ok: bool,
    pub provider: String,
    pub model: String,
    pub latency: u64,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum SyncStatus {
    Synced,
    Pending,
    Error,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SyncStatusDetail {
    pub status: SyncStatus,
    pub last_commit: String,
    pub pushed: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct TaskStatus {
    pub running: u32,
    pub pending: u32,
    pub failed: u32,
}

// Voice
#[derive(Debug, Serialize, Deserialize)]
pub struct VoiceSession {
    pub session_id: String,
    pub mode: VoiceMode,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum VoiceMode {
    PushToTalk,
    TapToTalk,
    HoldToTalk,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct TranscriptResult {
    pub transcript: String,
    pub duration: u64,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct VoiceInfo {
    pub id: String,
    pub name: String,
    pub lang: String,
}

// File System
#[derive(Debug, Serialize, Deserialize)]
pub struct FileEntry {
    pub name: String,
    pub is_dir: bool,
    pub size: u64,
}

// Shell
#[derive(Debug, Serialize, Deserialize)]
pub struct CommandResult {
    pub stdout: String,
    pub stderr: String,
    pub code: i32,
}

// Updater
#[derive(Debug, Serialize, Deserialize)]
pub struct UpdateInfo {
    pub available: bool,
    pub version: String,
    pub notes: String,
    pub date: String,
}
```

---

## Error Codes

### Tauri Commands
| Code | Message | Description |
|------|---------|-------------|
| `TAURI_ERROR` | Generic Tauri error | Internal Tauri failure |
| `NOT_ALLOWED` | Operation not permitted | Capability denied |
| `PATH_NOT_ALLOWED` | Path outside allowed scope | FS scope violation |
| `COMMAND_NOT_ALLOWED` | Command not in allowlist | Shell scope violation |
| `VOICE_ENGINE_UNAVAILABLE` | Voice engine not available | TTS/STT engine down |
| `MICROPHONE_DENIED` | Microphone access denied | OS permission denied |

### Hermes API
| HTTP Code | Error Type | Description |
|-----------|------------|-------------|
| 400 | `invalid_request` | Malformed request |
| 401 | `unauthorized` | Invalid/expired token |
| 403 | `forbidden` | Insufficient permissions |
| 404 | `not_found` | Resource not found |
| 429 | `rate_limited` | Too many requests |
| 500 | `internal_error` | Server error |
| 503 | `model_unavailable` | LLM backend down |

---

## Rate Limits

| Endpoint | Limit | Window |
|----------|-------|--------|
| `/v1/chat/completions` | 60 req/min | Per user |
| `/v1/agents/:id/runs` | 10 req/min | Per user |
| `/v1/memory/*` | 100 req/min | Per user |
| WebSocket connections | 5 concurrent | Per user |

---

## Versioning

- **Tauri Commands**: Versioned with app version (semver)
- **Hermes API**: URL versioned (`/v1/`, `/v2/`)
- **Breaking changes**: Major version bump
- **Deprecation**: 2 minor versions notice

---

## SDKs

- **TypeScript**: `@coruja/api` (generated from this spec)
- **Rust**: `coruja-api` crate (these types)
- **Python**: `coruja-client` (planned)

---

*Last updated: 2026-12-08*
*API Version: 1.0.0*