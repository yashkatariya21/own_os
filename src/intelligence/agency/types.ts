// Agentic AI OS — types (docs/12-AGENTIC-AI-OS.md §4–5)
export type Department =
  | 'executive' | 'planning' | 'career' | 'personal'
  | 'intelligence' | 'automation' | 'experience';

export interface AgentSpec {
  id: string;                    // 'career.dsa'
  name: string;
  department: Department;
  role: string;                  // one-liner
  responsibilities: string[];
  tools: string[];
  model: 'rules' | 'llm-optional';
  escalation: string;
}

export interface AgentMessage {
  id: string;
  from: string;
  to: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  reason: string;
  data?: Record<string, unknown>;
  confidence: number;            // 0–1
  deadline?: string;
  status: 'proposed' | 'accepted' | 'done' | 'failed';
  dependencies?: string[];
  createdAt: string;
}

export interface AgentRun {
  id: string;
  agentId: string;
  department: Department;
  startedAt: string;
  durationMs: number;
  summary: string;
  confidence: number;
  model: 'rules';
  outputs: string[];
}

export type ApprovalKind =
  | 'story-chapter' | 'email-draft' | 'resume-bullet'
  | 'plan-change' | 'external-action' | 'memory-write' | 'other';

export interface Approval {
  id: string;
  agentId: string;
  kind: ApprovalKind;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  reasoning: string;
  confidence: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  resolvedAt?: string;
}

export interface CeoBriefing {
  action: string;
  reason: string;
  confidence: number;
  assignedTo: string;
  score: number;
}

export interface AgentResult {
  summary: string;
  confidence: number;
  outputs?: string[];
  approvals?: Pick<Approval, 'agentId' | 'kind' | 'title' | 'body' | 'data' | 'reasoning' | 'confidence'>[];
  messages?: Pick<AgentMessage, 'to' | 'priority' | 'reason' | 'data' | 'confidence'>[];
}

export type WorkerFn = (app: import('../../state/store').AppState) => AgentResult;
