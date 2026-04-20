import { create } from "zustand";
import { Edge, Node } from "reactflow";
import { WorkflowNodeData } from "@/lib/workflow-types";

type NodeUpdater =
  | Node<WorkflowNodeData>[]
  | ((nodes: Node<WorkflowNodeData>[]) => Node<WorkflowNodeData>[]);
type EdgeUpdater = Edge[] | ((edges: Edge[]) => Edge[]);
type NodeDataUpdater =
  | WorkflowNodeData
  | ((data: WorkflowNodeData) => WorkflowNodeData);

interface WorkflowStoreState {
  nodes: Node<WorkflowNodeData>[];
  edges: Edge[];
  selectedNode: Node<WorkflowNodeData> | null;
  setNodes: (updater: NodeUpdater) => void;
  setEdges: (updater: EdgeUpdater) => void;
  setSelectedNode: (node: Node<WorkflowNodeData> | null) => void;
  updateNodeData: (nodeId: string, updater: NodeDataUpdater) => void;
}

const resolveUpdater = <T>(current: T, updater: T | ((value: T) => T)): T => {
  return typeof updater === "function"
    ? (updater as (value: T) => T)(current)
    : updater;
};

const syncSelectedNode = (
  nodes: Node<WorkflowNodeData>[],
  selectedNode: Node<WorkflowNodeData> | null
): Node<WorkflowNodeData> | null => {
  if (!selectedNode) return null;
  return nodes.find((node) => node.id === selectedNode.id) ?? null;
};

export const useWorkflowStore = create<WorkflowStoreState>((set) => ({
  nodes: [],
  edges: [],
  selectedNode: null,
  setNodes: (updater) =>
    set((state) => {
      const nodes = resolveUpdater(state.nodes, updater);
      return {
        nodes,
        selectedNode: syncSelectedNode(nodes, state.selectedNode),
      };
    }),
  setEdges: (updater) =>
    set((state) => ({
      edges: resolveUpdater(state.edges, updater),
    })),
  setSelectedNode: (node) => set({ selectedNode: node }),
  updateNodeData: (nodeId, updater) =>
    set((state) => {
      const nodes = state.nodes.map((node) =>
        node.id === nodeId
          ? { ...node, data: resolveUpdater(node.data, updater) }
          : node
      );
      return {
        nodes,
        selectedNode: syncSelectedNode(nodes, state.selectedNode),
      };
    }),
}));
