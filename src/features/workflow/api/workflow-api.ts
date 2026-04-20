import type { NodeKind } from "@/lib/workflow-types";

export interface AutomationParam {
  key: string;
  label: string;
  type: "text" | "email" | "number";
}

export interface AutomationAction {
  id: string;
  label: string;
  params: AutomationParam[];
}

export interface WorkflowExecutionStep {
  nodeId: string;
  nodeType: NodeKind;
  title: string;
  status: "completed";
  message: string;
  timestamp: string;
}

export interface WorkflowExecutionLog {
  runId: string;
  status: "completed";
  startedAt: string;
  finishedAt: string;
  steps: WorkflowExecutionStep[];
}

export interface WorkflowSimulationRequest {
  workflowJson: string;
}

interface SerializedWorkflowNode {
  id?: string;
  data?: {
    kind?: unknown;
    title?: unknown;
  };
}

interface SerializedWorkflowPayload {
  nodes?: SerializedWorkflowNode[];
}

const mockAutomations: AutomationAction[] = [
  {
    id: "send_email",
    label: "Send Email",
    params: [
      { key: "to", label: "Recipient", type: "email" },
      { key: "subject", label: "Subject", type: "text" },
      { key: "template", label: "Template ID", type: "text" },
    ],
  },
  {
    id: "create_account",
    label: "Create Account",
    params: [
      { key: "username", label: "Username", type: "text" },
      { key: "department", label: "Department", type: "text" },
    ],
  },
  {
    id: "assign_equipment",
    label: "Assign Equipment",
    params: [
      { key: "item", label: "Item", type: "text" },
      { key: "quantity", label: "Quantity", type: "number" },
    ],
  },
  {
    id: "schedule_meeting",
    label: "Schedule Meeting",
    params: [
      { key: "attendees", label: "Attendees", type: "text" },
      { key: "duration", label: "Duration (min)", type: "number" },
    ],
  },
];

const fallbackExecutionNodes: Array<{ kind: NodeKind; title: string }> = [
  { kind: "start", title: "Start" },
  { kind: "task", title: "Collect Documents" },
  { kind: "approval", title: "Manager Approval" },
  { kind: "automation", title: "Send Welcome Email" },
  { kind: "end", title: "Complete" },
];

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const isNodeKind = (value: unknown): value is NodeKind => {
  return (
    value === "start" ||
    value === "task" ||
    value === "approval" ||
    value === "automation" ||
    value === "end"
  );
};

const describeExecution = (nodeKind: NodeKind): string => {
  switch (nodeKind) {
    case "start":
      return "Workflow started";
    case "task":
      return "Task completed";
    case "approval":
      return "Approval granted";
    case "automation":
      return "Automation executed";
    case "end":
      return "Workflow finished";
  }
};

export const getAutomations = async (): Promise<AutomationAction[]> => {
  await wait(300);

  return mockAutomations.map((action) => ({
    ...action,
    params: action.params.map((param) => ({ ...param })),
  }));
};

export const simulateWorkflow = async (
  request: WorkflowSimulationRequest
): Promise<WorkflowExecutionLog> => {
  const startedAt = new Date();
  await wait(600);

  let payload: SerializedWorkflowPayload = {};
  try {
    payload = JSON.parse(request.workflowJson) as SerializedWorkflowPayload;
  } catch {
    payload = {};
  }

  const parsedNodes = (payload.nodes ?? [])
    .map((node, index) => {
      const nodeKind = isNodeKind(node.data?.kind) ? node.data.kind : undefined;
      if (!nodeKind) return null;

      const title =
        typeof node.data?.title === "string" && node.data.title.trim().length > 0
          ? node.data.title
          : "Untitled";

      return {
        nodeId: typeof node.id === "string" && node.id.length > 0 ? node.id : `n_${index + 1}`,
        nodeType: nodeKind,
        title,
      };
    })
    .filter(
      (
        node
      ): node is {
        nodeId: string;
        nodeType: NodeKind;
        title: string;
      } => node !== null
    );

  const executionNodes =
    parsedNodes.length > 0
      ? parsedNodes
      : fallbackExecutionNodes.map((node, index) => ({
          nodeId: `n_${index + 1}`,
          nodeType: node.kind,
          title: node.title,
        }));

  const steps: WorkflowExecutionStep[] = executionNodes.map((node, index) => ({
    nodeId: node.nodeId,
    nodeType: node.nodeType,
    title: node.title,
    status: "completed",
    message: describeExecution(node.nodeType),
    timestamp: new Date(startedAt.getTime() + (index + 1) * 400).toISOString(),
  }));

  const finishedAt = new Date(startedAt.getTime() + steps.length * 400);

  return {
    runId: `run_${startedAt.getTime()}`,
    status: "completed",
    startedAt: startedAt.toISOString(),
    finishedAt: finishedAt.toISOString(),
    steps,
  };
};
