import { Edge, Node } from "reactflow";
import { WorkflowNodeData } from "@/lib/workflow-types";

export const validateWorkflowForSimulation = (
  nodes: Node<WorkflowNodeData>[],
  edges: Edge[]
): string | null => {
  const startNodeCount = nodes.filter((node) => node.data.kind === "start").length;
  if (startNodeCount > 1) {
    return "Only one Start node is allowed.";
  }

  const endNodeCount = nodes.filter((node) => node.data.kind === "end").length;
  if (endNodeCount < 1) {
    return "At least one End node is required.";
  }

  if (nodes.length <= 1) {
    return null;
  }

  const adjacencyByNodeId = new Map<string, Set<string>>();
  nodes.forEach((node) => {
    adjacencyByNodeId.set(node.id, new Set());
  });

  edges.forEach((edge) => {
    const sourceNeighbors = adjacencyByNodeId.get(edge.source);
    const targetNeighbors = adjacencyByNodeId.get(edge.target);
    if (!sourceNeighbors || !targetNeighbors) return;

    sourceNeighbors.add(edge.target);
    targetNeighbors.add(edge.source);
  });

  const firstNodeId = nodes[0]?.id;
  if (!firstNodeId) {
    return null;
  }

  const visitedNodeIds = new Set<string>();
  const pendingNodeIds = [firstNodeId];

  while (pendingNodeIds.length > 0) {
    const currentNodeId = pendingNodeIds.pop();
    if (!currentNodeId || visitedNodeIds.has(currentNodeId)) {
      continue;
    }

    visitedNodeIds.add(currentNodeId);
    (adjacencyByNodeId.get(currentNodeId) ?? []).forEach((neighborNodeId) => {
      if (!visitedNodeIds.has(neighborNodeId)) {
        pendingNodeIds.push(neighborNodeId);
      }
    });
  }

  if (visitedNodeIds.size !== nodes.length) {
    return "All nodes must be connected before simulation.";
  }

  return null;
};
