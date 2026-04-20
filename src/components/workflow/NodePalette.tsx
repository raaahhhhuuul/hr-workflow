import { useState } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NODE_TYPES, NodeKind } from "@/lib/workflow-types";

interface Props {
  onAddNode: (kind: NodeKind) => void;
}

export const NodePalette = ({ onAddNode }: Props) => {
  const [isCollapsed, setIsCollapsed] = useState(true);

  const onDragStart = (e: React.DragEvent, kind: NodeKind) => {
    e.dataTransfer.setData("application/reactflow", kind);
    e.dataTransfer.effectAllowed = "move";
  };

  return (
    <aside
      className={`flex shrink-0 flex-col border-r border-border bg-sidebar transition-all duration-200 ${
        isCollapsed ? "w-20" : "w-64"
      }`}
    >
      <div className={`border-b border-border ${isCollapsed ? "px-2 py-3" : "px-5 py-4"}`}>
        <div className={`flex items-center ${isCollapsed ? "justify-center" : "justify-between"}`}>
          {!isCollapsed && (
            <div>
              <h2 className="text-sm font-semibold text-foreground">Node Palette</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Drag nodes onto canvas</p>
            </div>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setIsCollapsed((current) => !current)}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
      <div className={`flex-1 space-y-2 overflow-y-auto ${isCollapsed ? "p-2" : "p-3"}`}>
        {Object.values(NODE_TYPES).map((meta) => {
          const Icon = meta.icon;
          return (
            <div
              key={meta.kind}
              title={meta.label}
              draggable
              onDragStart={(e) => onDragStart(e, meta.kind)}
              onClick={() => onAddNode(meta.kind)}
              className={`group flex cursor-grab items-center rounded-lg border border-border bg-card shadow-sm transition-smooth hover:border-primary/40 hover:shadow-md active:cursor-grabbing ${
                isCollapsed ? "flex-col gap-1 p-2" : "gap-3 p-3"
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white shadow-sm transition-smooth ${
                  isCollapsed ? "" : "group-hover:scale-105"
                }`}
                style={{ background: `hsl(var(${meta.colorVar}))` }}
              >
                <Icon className="h-4 w-4" />
              </div>
              {isCollapsed ? (
                <div className="text-center text-[10px] font-medium leading-none text-foreground">
                  {meta.label}
                </div>
              ) : (
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-foreground">{meta.label}</div>
                  <div className="truncate text-xs text-muted-foreground">{meta.description}</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {!isCollapsed && (
        <div className="border-t border-border p-4">
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Tip: Connect nodes by dragging from a handle on one node to another.
          </p>
        </div>
      )}
    </aside>
  );
};
