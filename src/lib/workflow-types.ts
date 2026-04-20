import { Play, ListTodo, CheckCircle2, Zap, Flag } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type NodeKind = "start" | "task" | "approval" | "automation" | "end";

export interface NodeTypeMeta {
  kind: NodeKind;
  label: string;
  description: string;
  icon: LucideIcon;
  colorVar: string; // hsl token base
  bgVar: string;
}

export const NODE_TYPES: Record<NodeKind, NodeTypeMeta> = {
  start: {
    kind: "start",
    label: "Start",
    description: "Workflow entry point",
    icon: Play,
    colorVar: "--node-start",
    bgVar: "--node-start-bg",
  },
  task: {
    kind: "task",
    label: "Task",
    description: "Manual step assigned to a person",
    icon: ListTodo,
    colorVar: "--node-task",
    bgVar: "--node-task-bg",
  },
  approval: {
    kind: "approval",
    label: "Approval",
    description: "Requires sign-off",
    icon: CheckCircle2,
    colorVar: "--node-approval",
    bgVar: "--node-approval-bg",
  },
  automation: {
    kind: "automation",
    label: "Automation",
    description: "Automated action",
    icon: Zap,
    colorVar: "--node-automation",
    bgVar: "--node-automation-bg",
  },
  end: {
    kind: "end",
    label: "End",
    description: "Workflow completion",
    icon: Flag,
    colorVar: "--node-end",
    bgVar: "--node-end-bg",
  },
};

export interface KeyValue {
  id: string;
  key: string;
  value: string;
}

export interface BaseNodeData {
  kind: NodeKind;
  title: string;
}

export interface StartNodeData extends BaseNodeData {
  kind: "start";
  metadata: KeyValue[];
}

export interface TaskNodeData extends BaseNodeData {
  kind: "task";
  description: string;
  assignee: string;
  dueDate?: string;
  customFields: KeyValue[];
}

export interface ApprovalNodeData extends BaseNodeData {
  kind: "approval";
  approverRole: string;
  autoApproveThreshold?: number;
}

export interface AutomationNodeData extends BaseNodeData {
  kind: "automation";
  actionId?: string;
  params: Record<string, string>;
}

export interface EndNodeData extends BaseNodeData {
  kind: "end";
  endMessage: string;
  showSummary: boolean;
}

export type WorkflowNodeData =
  | StartNodeData
  | TaskNodeData
  | ApprovalNodeData
  | AutomationNodeData
  | EndNodeData;

export const createDefaultData = (kind: NodeKind): WorkflowNodeData => {
  switch (kind) {
    case "start":
      return { kind, title: "Start", metadata: [] };
    case "task":
      return {
        kind,
        title: "New Task",
        description: "",
        assignee: "",
        dueDate: undefined,
        customFields: [],
      };
    case "approval":
      return {
        kind,
        title: "Approval",
        approverRole: "manager",
        autoApproveThreshold: undefined,
      };
    case "automation":
      return { kind, title: "Automation", actionId: undefined, params: {} };
    case "end":
      return { kind, title: "End", endMessage: "Workflow completed", showSummary: true };
  }
};

// Mock automation actions API
export interface AutomationAction {
  id: string;
  name: string;
  description: string;
  parameters: { key: string; label: string; type: "text" | "email" | "number" }[];
}

export const MOCK_AUTOMATION_ACTIONS: AutomationAction[] = [
  {
    id: "send_email",
    name: "Send Email",
    description: "Send a templated email to a recipient",
    parameters: [
      { key: "to", label: "Recipient", type: "email" },
      { key: "subject", label: "Subject", type: "text" },
      { key: "template", label: "Template ID", type: "text" },
    ],
  },
  {
    id: "create_account",
    name: "Create Account",
    description: "Provision a new user account",
    parameters: [
      { key: "username", label: "Username", type: "text" },
      { key: "department", label: "Department", type: "text" },
    ],
  },
  {
    id: "assign_equipment",
    name: "Assign Equipment",
    description: "Reserve equipment from inventory",
    parameters: [
      { key: "item", label: "Item", type: "text" },
      { key: "quantity", label: "Quantity", type: "number" },
    ],
  },
  {
    id: "schedule_meeting",
    name: "Schedule Meeting",
    description: "Auto-schedule a meeting on the calendar",
    parameters: [
      { key: "attendees", label: "Attendees", type: "text" },
      { key: "duration", label: "Duration (min)", type: "number" },
    ],
  },
];

export const APPROVER_ROLES = [
  { value: "manager", label: "Direct Manager" },
  { value: "hr", label: "HR Lead" },
  { value: "finance", label: "Finance" },
  { value: "executive", label: "Executive" },
  { value: "it", label: "IT Admin" },
];
