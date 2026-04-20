import { useCallback, useRef, useState } from "react";
import ReactFlow, {
  addEdge,
  Background,
  BackgroundVariant,
  Connection,
  Controls,
  Edge,
  EdgeChange,
  MiniMap,
  Node,
  NodeChange,
  NodeMouseHandler,
  applyEdgeChanges,
  applyNodeChanges,
  ReactFlowInstance,
  ReactFlowProvider,
} from "reactflow";
import "reactflow/dist/style.css";

import { NodePalette } from "@/components/workflow/NodePalette";
import { WorkflowNode } from "@/components/workflow/WorkflowNode";
import { NodeConfigPanel } from "@/components/workflow/NodeConfigPanel";
import { SimulationModal } from "@/components/workflow/SimulationModal";
import { Button } from "@/components/ui/button";
import {
  Activity,
  BellRing,
  Bot,
  Clock3,
  Gauge,
  LayoutDashboard,
  LayoutTemplate,
  MousePointerClick,
  Play,
  Settings,
  ShieldCheck,
  Trash2,
  Users2,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import {
  createDefaultData,
  NodeKind,
  WorkflowNodeData,
} from "@/lib/workflow-types";
import { validateWorkflowForSimulation } from "@/features/workflow/utils/workflowValidation";
import { useWorkflowStore } from "@/stores/workflow-store";
import { toast } from "sonner";

const nodeTypes = {
  start: WorkflowNode,
  task: WorkflowNode,
  approval: WorkflowNode,
  automation: WorkflowNode,
  end: WorkflowNode,
};

let idCounter = 1;
const nextId = () => `n_${idCounter++}`;

type WorkspaceSection =
  | "dashboard"
  | "workflows"
  | "automation"
  | "templates"
  | "settings";

type NonWorkflowSection = Exclude<WorkspaceSection, "workflows">;

interface WorkflowTemplatePreset {
  id: string;
  name: string;
  category: string;
  duration: string;
  description: string;
  nodes: Array<{
    id: string;
    kind: NodeKind;
    title: string;
    position: { x: number; y: number };
  }>;
  edges: Array<{
    source: string;
    target: string;
  }>;
}

const NAV_ITEMS: Array<{
  id: WorkspaceSection;
  label: string;
  icon: LucideIcon;
}> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "workflows", label: "Workflows", icon: Workflow },
  { id: "automation", label: "Automation", icon: Bot },
  { id: "templates", label: "Templates", icon: LayoutTemplate },
  { id: "settings", label: "Settings", icon: Settings },
];

const SECTION_CONSTITUENTS: Record<
  NonWorkflowSection,
  {
    heading: string;
    description: string;
  }
> = {
  dashboard: {
    heading: "Operations Dashboard",
    description: "Track workflow health, pending work, and SLA status in one place.",
  },
  automation: {
    heading: "Automation Center",
    description: "Manage and monitor all automation actions used in workflows.",
  },
  templates: {
    heading: "Workflow Templates",
    description: "Start faster with reusable workflow blueprints for common scenarios.",
  },
  settings: {
    heading: "Workspace Settings",
    description: "Configure governance, access, and runtime options for your workspace.",
  },
};

const DASHBOARD_METRICS: Array<{
  label: string;
  value: string;
  trend: string;
  icon: LucideIcon;
}> = [
  { label: "Active Workflows", value: "12", trend: "+2 this week", icon: Workflow },
  { label: "Today Runs", value: "184", trend: "+14%", icon: Activity },
  { label: "Pending Approvals", value: "27", trend: "5 urgent", icon: BellRing },
  { label: "SLA Compliance", value: "98.3%", trend: "Stable", icon: Gauge },
];

const AUTOMATION_MODULES: Array<{
  name: string;
  owner: string;
  lastRun: string;
  status: "healthy" | "warning";
}> = [
  {
    name: "Welcome Email Dispatcher",
    owner: "People Ops",
    lastRun: "2 min ago",
    status: "healthy",
  },
  {
    name: "Access Provisioning Sync",
    owner: "IT Operations",
    lastRun: "13 min ago",
    status: "healthy",
  },
  {
    name: "Payroll Handoff Bot",
    owner: "Finance",
    lastRun: "45 min ago",
    status: "warning",
  },
];

const SETTINGS_GROUPS: Array<{
  name: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    name: "Access Control",
    description: "Manage roles, teams, and approval delegation rules.",
    icon: Users2,
  },
  {
    name: "Security Policies",
    description: "Configure audit trails, retention windows, and policy enforcement.",
    icon: ShieldCheck,
  },
  {
    name: "Notifications",
    description: "Control alert channels, digest frequency, and escalation routing.",
    icon: BellRing,
  },
];

const TEMPLATE_PRESETS: WorkflowTemplatePreset[] = [
  {
    id: "employee_onboarding",
    name: "Employee Onboarding",
    category: "HR",
    duration: "2-3 days",
    description:
      "Collect documents, approve manager request, provision accounts, and close onboarding.",
    nodes: [
      {
        id: "start",
        kind: "start",
        title: "Onboarding Request",
        position: { x: 120, y: 180 },
      },
      {
        id: "task_docs",
        kind: "task",
        title: "Collect New Hire Documents",
        position: { x: 330, y: 140 },
      },
      {
        id: "approval_mgr",
        kind: "approval",
        title: "Manager Approval",
        position: { x: 560, y: 220 },
      },
      {
        id: "auto_account",
        kind: "automation",
        title: "Create User Account",
        position: { x: 790, y: 140 },
      },
      {
        id: "end",
        kind: "end",
        title: "Onboarding Complete",
        position: { x: 1020, y: 220 },
      },
    ],
    edges: [
      { source: "start", target: "task_docs" },
      { source: "task_docs", target: "approval_mgr" },
      { source: "approval_mgr", target: "auto_account" },
      { source: "auto_account", target: "end" },
    ],
  },
  {
    id: "leave_approval",
    name: "Leave Request Fast-Track",
    category: "Operations",
    duration: "Same day",
    description:
      "Submit leave request, verify policy eligibility, route for approval, and notify employee.",
    nodes: [
      {
        id: "start",
        kind: "start",
        title: "Leave Request Submitted",
        position: { x: 110, y: 180 },
      },
      {
        id: "task_validate",
        kind: "task",
        title: "Validate Balance",
        position: { x: 340, y: 140 },
      },
      {
        id: "approval_hr",
        kind: "approval",
        title: "HR Approval",
        position: { x: 570, y: 220 },
      },
      {
        id: "auto_notify",
        kind: "automation",
        title: "Send Confirmation Email",
        position: { x: 800, y: 140 },
      },
      {
        id: "end",
        kind: "end",
        title: "Request Closed",
        position: { x: 1030, y: 220 },
      },
    ],
    edges: [
      { source: "start", target: "task_validate" },
      { source: "task_validate", target: "approval_hr" },
      { source: "approval_hr", target: "auto_notify" },
      { source: "auto_notify", target: "end" },
    ],
  },
  {
    id: "it_access",
    name: "IT Access Provisioning",
    category: "IT",
    duration: "4-6 hours",
    description:
      "Capture access request, security approval, automated provisioning, and completion summary.",
    nodes: [
      {
        id: "start",
        kind: "start",
        title: "Access Request Created",
        position: { x: 110, y: 180 },
      },
      {
        id: "task_scope",
        kind: "task",
        title: "Define Access Scope",
        position: { x: 330, y: 130 },
      },
      {
        id: "approval_security",
        kind: "approval",
        title: "Security Approval",
        position: { x: 560, y: 240 },
      },
      {
        id: "auto_provision",
        kind: "automation",
        title: "Provision Access",
        position: { x: 790, y: 130 },
      },
      {
        id: "end",
        kind: "end",
        title: "Access Granted",
        position: { x: 1020, y: 220 },
      },
    ],
    edges: [
      { source: "start", target: "task_scope" },
      { source: "task_scope", target: "approval_security" },
      { source: "approval_security", target: "auto_provision" },
      { source: "auto_provision", target: "end" },
    ],
  },
];

const Designer = () => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [rfInstance, setRfInstance] = useState<ReactFlowInstance | null>(null);
  const nodes = useWorkflowStore((state) => state.nodes);
  const edges = useWorkflowStore((state) => state.edges);
  const selectedNode = useWorkflowStore((state) => state.selectedNode);
  const setNodes = useWorkflowStore((state) => state.setNodes);
  const setEdges = useWorkflowStore((state) => state.setEdges);
  const setSelectedNode = useWorkflowStore((state) => state.setSelectedNode);
  const [simOpen, setSimOpen] = useState(false);
  const [workflowJson, setWorkflowJson] = useState("");
  const [activeSection, setActiveSection] =
    useState<WorkspaceSection>("workflows");

  const currentSection =
    NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[1];

  const onNodesChange = useCallback(
    (changes: NodeChange[]) =>
      setNodes((currentNodes) => applyNodeChanges(changes, currentNodes)),
    [setNodes]
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) =>
      setEdges((currentEdges) => applyEdgeChanges(changes, currentEdges)),
    [setEdges]
  );

  const selectNodeById = useCallback(
    (nodeId: string) => {
      const node = nodes.find((currentNode) => currentNode.id === nodeId) ?? null;
      setSelectedNode(node);
    },
    [nodes, setSelectedNode]
  );

  const onNodeClick: NodeMouseHandler = useCallback(
    (_, node) => {
      selectNodeById(node.id);
    },
    [selectNodeById]
  );

  const onConnect = useCallback(
    (params: Connection) =>
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            type: "smoothstep",
            animated: false,
          },
          eds
        )
      ),
    [setEdges]
  );

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const getNextNodePosition = useCallback(() => {
    const stackOffset = nodes.length * 24;

    if (rfInstance && wrapperRef.current) {
      const bounds = wrapperRef.current.getBoundingClientRect();
      const center = rfInstance.screenToFlowPosition({
        x: bounds.left + bounds.width * 0.5,
        y: bounds.top + bounds.height * 0.35,
      });

      return {
        x: center.x + (stackOffset % 120),
        y: center.y + (stackOffset % 90),
      };
    }

    return {
      x: 220 + (stackOffset % 120),
      y: 140 + (stackOffset % 90),
    };
  }, [nodes.length, rfInstance]);

  const addNode = useCallback(
    (kind: NodeKind, position?: { x: number; y: number }) => {
      const id = nextId();
      const newNode: Node<WorkflowNodeData> = {
        id,
        type: kind,
        position: position ?? getNextNodePosition(),
        data: createDefaultData(kind),
      };

      setNodes((ns) => ns.concat(newNode));
      setSelectedNode(newNode);
    },
    [getNextNodePosition, setNodes, setSelectedNode]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const kind = e.dataTransfer.getData("application/reactflow") as NodeKind;
      if (!kind || !rfInstance) return;
      const position = rfInstance.screenToFlowPosition({
        x: e.clientX,
        y: e.clientY,
      });
      addNode(kind, position);
    },
    [addNode, rfInstance]
  );

  const deleteSelected = useCallback(() => {
    if (!selectedNode) return;
    const selectedId = selectedNode.id;
    setNodes((ns) => ns.filter((n) => n.id !== selectedId));
    setEdges((es) =>
      es.filter((e) => e.source !== selectedId && e.target !== selectedId)
    );
    setSelectedNode(null);
  }, [selectedNode, setEdges, setNodes, setSelectedNode]);

  const clearCanvas = () => {
    if (nodes.length === 0) return;
    setNodes([]);
    setEdges([]);
    setSelectedNode(null);
    toast.success("Canvas cleared");
  };

  const handleRunWorkflow = () => {
    const validationError = validateWorkflowForSimulation(nodes, edges);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    const serializedWorkflow = JSON.stringify({ nodes, edges }, null, 2);
    setWorkflowJson(serializedWorkflow);
    // Serialized workflow available for downstream use
    console.log("Workflow JSON:", serializedWorkflow);
    setSimOpen(true);
  };

  const applyTemplatePreset = useCallback(
    (preset: WorkflowTemplatePreset) => {
      const suffix = `${Date.now().toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 6)}`;
      const nodeIdByPresetNodeId = new Map<string, string>();

      const presetNodes: Node<WorkflowNodeData>[] = preset.nodes.map((presetNode) => {
        const generatedNodeId = `${preset.id}_${suffix}_${presetNode.id}`;
        nodeIdByPresetNodeId.set(presetNode.id, generatedNodeId);

        return {
          id: generatedNodeId,
          type: presetNode.kind,
          position: presetNode.position,
          data: {
            ...createDefaultData(presetNode.kind),
            title: presetNode.title,
          },
        };
      });

      const presetEdges: Edge[] = preset.edges
        .map((presetEdge, index) => {
          const source = nodeIdByPresetNodeId.get(presetEdge.source);
          const target = nodeIdByPresetNodeId.get(presetEdge.target);
          if (!source || !target) return null;

          return {
            id: `${preset.id}_${suffix}_e_${index + 1}`,
            source,
            target,
            type: "smoothstep",
            animated: false,
          };
        })
        .filter((edge): edge is Edge => edge !== null);

      setNodes(presetNodes);
      setEdges(presetEdges);
      setSelectedNode(null);
      setWorkflowJson("");
      setSimOpen(false);
      setActiveSection("workflows");
      toast.success(`${preset.name} preset loaded`);
    },
    [setEdges, setNodes, setSelectedNode]
  );

  const renderDashboardPage = () => {
    const section = SECTION_CONSTITUENTS.dashboard;

    return (
      <div className="flex flex-1 overflow-auto bg-muted/20 p-5 sm:p-6">
        <div className="mx-auto w-full max-w-6xl space-y-5">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <h2 className="text-xl font-semibold text-foreground">{section.heading}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{section.description}</p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DASHBOARD_METRICS.map((metric) => {
              const Icon = metric.icon;

              return (
                <div
                  key={metric.label}
                  className="rounded-xl border border-border bg-card px-4 py-3 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">{metric.label}</p>
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <p className="mt-2 text-2xl font-semibold text-foreground">{metric.value}</p>
                  <p className="text-xs text-muted-foreground">{metric.trend}</p>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-foreground">Recent Activity</h3>
            <div className="mt-3 space-y-3">
              {[
                { name: "Payroll Approval #238", time: "2 min ago" },
                { name: "Onboarding Flow #119", time: "8 min ago" },
                { name: "Leave Request #442", time: "14 min ago" },
              ].map((event) => (
                <div
                  key={event.name}
                  className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
                >
                  <p className="text-sm text-foreground">{event.name}</p>
                  <p className="text-xs text-muted-foreground">{event.time}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderAutomationPage = () => {
    const section = SECTION_CONSTITUENTS.automation;

    return (
      <div className="flex flex-1 overflow-auto bg-muted/20 p-5 sm:p-6">
        <div className="mx-auto w-full max-w-6xl space-y-5">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <h2 className="text-xl font-semibold text-foreground">{section.heading}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{section.description}</p>
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {AUTOMATION_MODULES.map((module) => (
              <div
                key={module.name}
                className="rounded-xl border border-border bg-card px-4 py-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-foreground">{module.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">Owner: {module.owner}</p>
                  </div>
                  <span
                    className={`mt-1 h-2.5 w-2.5 rounded-full ${
                      module.status === "healthy" ? "bg-emerald-500" : "bg-amber-500"
                    }`}
                    aria-hidden
                  />
                </div>
                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Last run: {module.lastRun}</span>
                  <Button type="button" variant="outline" size="sm">
                    Configure
                  </Button>
                </div>
              </div>
            ))}
          </div>

        </div>
      </div>
    );
  };

  const renderTemplatesPage = () => {
    const section = SECTION_CONSTITUENTS.templates;

    return (
      <div className="flex flex-1 overflow-auto bg-muted/20 p-5 sm:p-6">
        <div className="mx-auto w-full max-w-6xl space-y-5">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <h2 className="text-xl font-semibold text-foreground">{section.heading}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{section.description}</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {TEMPLATE_PRESETS.map((preset) => (
              <div
                key={preset.id}
                className="rounded-xl border border-border bg-card px-4 py-4 shadow-sm"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-foreground">{preset.name}</p>
                  <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
                    {preset.category}
                  </span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{preset.description}</p>
                <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock3 className="h-3.5 w-3.5" />
                    {preset.duration}
                  </span>
                  <span>{preset.nodes.length} steps</span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  className="mt-4 w-full"
                  onClick={() => applyTemplatePreset(preset)}
                >
                  Use Preset
                </Button>
              </div>
            ))}
          </div>

        </div>
      </div>
    );
  };

  const renderSettingsPage = () => {
    const section = SECTION_CONSTITUENTS.settings;

    return (
      <div className="flex flex-1 overflow-auto bg-muted/20 p-5 sm:p-6">
        <div className="mx-auto w-full max-w-6xl space-y-5">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <h2 className="text-xl font-semibold text-foreground">{section.heading}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{section.description}</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {SETTINGS_GROUPS.map((group) => {
              const Icon = group.icon;

              return (
                <div
                  key={group.name}
                  className="rounded-xl border border-border bg-card px-4 py-4 shadow-sm"
                >
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-primary" />
                    <p className="text-sm font-semibold text-foreground">{group.name}</p>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{group.description}</p>
                  <Button type="button" variant="outline" size="sm" className="mt-4">
                    Manage
                  </Button>
                </div>
              );
            })}
          </div>

        </div>
      </div>
    );
  };

  const renderNonWorkflowPage = () => {
    if (activeSection === "dashboard") return renderDashboardPage();
    if (activeSection === "automation") return renderAutomationPage();
    if (activeSection === "templates") return renderTemplatesPage();
    return renderSettingsPage();
  };

  return (
    <div className="flex h-screen w-full flex-col bg-background">
      {/* Top Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-card px-5 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-[hsl(var(--primary-glow))] text-primary-foreground shadow-sm">
            <Workflow className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold leading-none text-foreground">
              HR Workflow Designer
            </h1>
            <p className="mt-1 text-[11px] leading-none text-muted-foreground">
              Design, edit & simulate internal workflows
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {activeSection === "workflows" ? (
            <>
              <Button variant="outline" size="sm" onClick={clearCanvas}>
                <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Clear Canvas
              </Button>
              <Button size="sm" onClick={handleRunWorkflow}>
                <Play className="mr-1.5 h-3.5 w-3.5" /> Run Workflow
              </Button>
            </>
          ) : (
            <span className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              {currentSection.label} view
            </span>
          )}
        </div>
      </header>

      <nav className="border-b border-border/60 bg-background/80 px-3 py-3 backdrop-blur sm:px-5">
        <div className="mx-auto w-full max-w-7xl">
          <div className="rounded-2xl border border-border/70 bg-card/85 p-1.5 shadow-[0_8px_24px_-16px_hsl(var(--foreground)/0.55)]">
            <div className="flex items-center gap-1 overflow-x-auto md:justify-center">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = item.id === activeSection;

                return (
                  <Button
                    key={item.id}
                    type="button"
                    variant="ghost"
                    size="sm"
                    className={`group inline-flex h-10 min-w-[132px] shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90"
                        : "text-muted-foreground hover:bg-accent/80 hover:text-foreground"
                    }`}
                    onClick={() => setActiveSection(item.id)}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? "opacity-100" : "opacity-85 group-hover:opacity-100"
                      }`}
                    />
                    <span className="leading-none">{item.label}</span>
                  </Button>
                );
              })}
            </div>
          </div>
        </div>
      </nav>

      {/* Body */}
      {activeSection === "workflows" ? (
        <div className="flex flex-1 overflow-hidden">
          <NodePalette onAddNode={addNode} />

          {/* Canvas */}
          <div ref={wrapperRef} className="relative flex-1" onDrop={onDrop} onDragOver={onDragOver}>
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onInit={setRfInstance}
              onNodeClick={onNodeClick}
              onPaneClick={() => setSelectedNode(null)}
              defaultEdgeOptions={{ type: "smoothstep" }}
              fitView
              proOptions={{ hideAttribution: false }}
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={20}
                size={1.2}
                color="hsl(var(--canvas-grid))"
              />
              <Controls showInteractive={false} />
              <MiniMap
                pannable
                zoomable
                nodeColor={(n) => {
                  const data = n.data as WorkflowNodeData | undefined;
                  if (!data) return "hsl(var(--muted))";
                  const map: Record<NodeKind, string> = {
                    start: "hsl(var(--node-start))",
                    task: "hsl(var(--node-task))",
                    approval: "hsl(var(--node-approval))",
                    automation: "hsl(var(--node-automation))",
                    end: "hsl(var(--node-end))",
                  };
                  return map[data.kind];
                }}
                style={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "var(--radius)",
                }}
              />
            </ReactFlow>

            {/* Empty state */}
            {nodes.length === 0 && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="animate-fade-in flex max-w-sm flex-col items-center text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground shadow-sm">
                    <MousePointerClick className="h-6 w-6" />
                  </div>
                  <h3 className="text-base font-semibold text-foreground">
                    Drag nodes to start building
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Pick a node from the palette on the left and drop it onto the canvas.
                    Connect nodes by dragging between handles.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Config Panel */}
          {selectedNode && (
            <NodeConfigPanel
              key={selectedNode.id}
              onClose={() => setSelectedNode(null)}
              onDelete={deleteSelected}
            />
          )}
        </div>
      ) : renderNonWorkflowPage()}

      <SimulationModal
        open={simOpen}
        onOpenChange={setSimOpen}
        workflowJson={workflowJson}
      />
    </div>
  );
};

const Index = () => (
  <ReactFlowProvider>
    <Designer />
  </ReactFlowProvider>
);

export default Index;
