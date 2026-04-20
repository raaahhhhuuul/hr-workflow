import { Handle, Position, NodeProps } from "reactflow";
import { NODE_TYPES, WorkflowNodeData } from "@/lib/workflow-types";
import { cn } from "@/lib/utils";

export const WorkflowNode = ({ data, selected }: NodeProps<WorkflowNodeData>) => {
  const meta = NODE_TYPES[data.kind];
  const Icon = meta.icon;
  const isStart = data.kind === "start";
  const isEnd = data.kind === "end";

  return (
    <div
      className={cn(
        "group relative min-w-[200px] rounded-xl border bg-card px-4 py-3 transition-smooth",
        selected ? "shadow-node-selected" : "shadow-node hover:-translate-y-0.5"
      )}
      style={{
        borderColor: `hsl(var(${meta.colorVar}) / ${selected ? 1 : 0.35})`,
        background: `linear-gradient(135deg, hsl(var(${meta.bgVar})) 0%, hsl(var(--card)) 100%)`,
      }}
    >
      {!isStart && (
        <Handle
          type="target"
          position={Position.Left}
          style={{ borderColor: `hsl(var(${meta.colorVar}))` }}
        />
      )}

      <div className="flex items-center gap-3">
        <div
          className="flex h-9 w-9 items-center justify-center rounded-lg text-white shadow-sm"
          style={{ background: `hsl(var(${meta.colorVar}))` }}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: `hsl(var(${meta.colorVar}))` }}
          >
            {meta.label}
          </div>
          <div className="text-sm font-medium text-foreground truncate">
            {data.title || "Untitled"}
          </div>
        </div>
      </div>

      {!isEnd && (
        <Handle
          type="source"
          position={Position.Right}
          style={{ borderColor: `hsl(var(${meta.colorVar}))` }}
        />
      )}
    </div>
  );
};
