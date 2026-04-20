import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, X } from "lucide-react";
import {
  APPROVER_ROLES,
  KeyValue,
  NODE_TYPES,
  WorkflowNodeData,
} from "@/lib/workflow-types";
import { useWorkflowStore } from "@/stores/workflow-store";
import { useAutomationActions } from "@/features/workflow/hooks/useAutomationActions";

interface Props {
  onClose: () => void;
  onDelete: () => void;
}

const newKv = (): KeyValue => ({
  id: Math.random().toString(36).slice(2, 9),
  key: "",
  value: "",
});

const KeyValueEditor = ({
  rows,
  onChange,
  keyPlaceholder = "Key",
  valuePlaceholder = "Value",
}: {
  rows: KeyValue[];
  onChange: (rows: KeyValue[]) => void;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
}) => (
  <div className="space-y-2">
    {rows.map((row, idx) => (
      <div key={row.id} className="flex gap-2">
        <Input
          value={row.key}
          placeholder={keyPlaceholder}
          onChange={(e) => {
            const next = [...rows];
            next[idx] = { ...row, key: e.target.value };
            onChange(next);
          }}
        />
        <Input
          value={row.value}
          placeholder={valuePlaceholder}
          onChange={(e) => {
            const next = [...rows];
            next[idx] = { ...row, value: e.target.value };
            onChange(next);
          }}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => onChange(rows.filter((r) => r.id !== row.id))}
          className="shrink-0 text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    ))}
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="w-full"
      onClick={() => onChange([...rows, newKv()])}
    >
      <Plus className="mr-1 h-3.5 w-3.5" /> Add row
    </Button>
  </div>
);

export const NodeConfigPanel = ({ onClose, onDelete }: Props) => {
  const node = useWorkflowStore((state) => state.selectedNode);
  const updateNodeData = useWorkflowStore((state) => state.updateNodeData);
  const {
    actions: automationActions,
    isLoading: isLoadingAutomations,
    error: automationActionsError,
    reload: reloadAutomationActions,
  } = useAutomationActions();

  if (!node) return null;

  const data = node.data;
  const meta = NODE_TYPES[data.kind];
  const Icon = meta.icon;

  const update = (patch: Partial<WorkflowNodeData>) => {
    updateNodeData(node.id, (currentData) => {
      return { ...currentData, ...patch } as WorkflowNodeData;
    });
  };

  const updateAutomationParams = (key: string, value: string) => {
    updateNodeData(node.id, (currentData) => {
      if (currentData.kind !== "automation") return currentData;
      return {
        ...currentData,
        params: {
          ...currentData.params,
          [key]: value,
        },
      };
    });
  };

  const setAutomationAction = (actionId: string) => {
    updateNodeData(node.id, (currentData) => {
      if (currentData.kind !== "automation") return currentData;
      return {
        ...currentData,
        actionId,
        params: {},
      };
    });
  };

  const selectedAutomationAction =
    data.kind === "automation"
      ? automationActions.find((action) => action.id === data.actionId)
      : undefined;

  return (
    <aside className="animate-slide-in-right flex w-[360px] shrink-0 flex-col border-l border-border bg-card">
      {/* Header */}
      <div className="flex items-start justify-between border-b border-border px-5 py-4">
        <div className="flex items-center gap-3">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-lg text-white shadow-sm"
            style={{ background: `hsl(var(${meta.colorVar}))` }}
          >
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Configure
            </div>
            <div className="text-sm font-semibold text-foreground">{meta.label} Node</div>
          </div>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} className="-mr-2 -mt-1">
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-6 overflow-y-auto p-5">
        <section className="space-y-2">
          <Label htmlFor="title">Title{data.kind === "task" && " *"}</Label>
          <Input
            id="title"
            value={data.title}
            onChange={(e) => update({ title: e.target.value })}
            placeholder="Enter title"
          />
        </section>

        {data.kind === "start" && (
          <section className="space-y-2">
            <Label>Metadata</Label>
            <p className="text-xs text-muted-foreground">
              Custom key-value data attached to the workflow start.
            </p>
            <KeyValueEditor
              rows={data.metadata}
              onChange={(metadata) => update({ metadata } as Partial<WorkflowNodeData>)}
            />
          </section>
        )}

        {data.kind === "task" && (
          <>
            <section className="space-y-2">
              <Label htmlFor="desc">Description</Label>
              <Textarea
                id="desc"
                value={data.description}
                onChange={(e) =>
                  update({ description: e.target.value } as Partial<WorkflowNodeData>)
                }
                placeholder="Describe what needs to be done..."
                rows={3}
              />
            </section>
            <section className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="assignee">Assignee</Label>
                <Input
                  id="assignee"
                  value={data.assignee}
                  onChange={(e) =>
                    update({ assignee: e.target.value } as Partial<WorkflowNodeData>)
                  }
                  placeholder="e.g. jane.doe"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="due">Due date</Label>
                <Input
                  id="due"
                  type="date"
                  value={data.dueDate ?? ""}
                  onChange={(e) =>
                    update({ dueDate: e.target.value || undefined } as Partial<WorkflowNodeData>)
                  }
                />
              </div>
            </section>
            <section className="space-y-2">
              <Label>Custom fields</Label>
              <KeyValueEditor
                rows={data.customFields}
                onChange={(customFields) =>
                  update({ customFields } as Partial<WorkflowNodeData>)
                }
              />
            </section>
          </>
        )}

        {data.kind === "approval" && (
          <>
            <section className="space-y-2">
              <Label>Approver role</Label>
              <Select
                value={data.approverRole}
                onValueChange={(v) =>
                  update({ approverRole: v } as Partial<WorkflowNodeData>)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  {APPROVER_ROLES.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </section>
            <section className="space-y-2">
              <Label htmlFor="threshold">Auto-approve threshold</Label>
              <Input
                id="threshold"
                type="number"
                value={data.autoApproveThreshold ?? ""}
                onChange={(e) =>
                  update({
                    autoApproveThreshold: e.target.value
                      ? Number(e.target.value)
                      : undefined,
                  } as Partial<WorkflowNodeData>)
                }
                placeholder="Optional amount"
              />
              <p className="text-xs text-muted-foreground">
                Requests below this value are auto-approved.
              </p>
            </section>
          </>
        )}

        {data.kind === "automation" && (
          <>
            <section className="space-y-2">
              <Label>Action</Label>
              <Select
                value={data.actionId}
                onValueChange={setAutomationAction}
                disabled={isLoadingAutomations || automationActions.length === 0}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Choose an action" />
                </SelectTrigger>
                <SelectContent>
                  {automationActions.map((action) => (
                    <SelectItem key={action.id} value={action.id}>
                      {action.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {isLoadingAutomations && (
                <p className="text-xs text-muted-foreground">Loading automation actions...</p>
              )}

              {automationActionsError && (
                <div className="rounded-md border border-destructive/30 bg-destructive/5 p-2.5">
                  <p className="text-xs text-destructive">{automationActionsError}</p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="mt-1 h-auto px-0 text-xs"
                    onClick={() => void reloadAutomationActions()}
                  >
                    Retry
                  </Button>
                </div>
              )}

              {selectedAutomationAction && (
                <p className="text-xs text-muted-foreground">
                  {selectedAutomationAction.params.length} parameter
                  {selectedAutomationAction.params.length === 1 ? "" : "s"} required
                </p>
              )}
            </section>

            {data.actionId && (
              <section className="space-y-3">
                <Label>Parameters</Label>
                {selectedAutomationAction ? (
                  selectedAutomationAction.params.length > 0 ? (
                    selectedAutomationAction.params.map((param) => (
                      <div key={param.key} className="space-y-1.5">
                        <Label
                          htmlFor={`automation-${param.key}`}
                          className="text-xs font-normal text-muted-foreground"
                        >
                          {param.label}
                        </Label>
                        <Input
                          id={`automation-${param.key}`}
                          type={param.type}
                          value={data.params[param.key] ?? ""}
                          onChange={(e) =>
                            updateAutomationParams(param.key, e.target.value)
                          }
                        />
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      This action does not require additional parameters.
                    </p>
                  )
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Selected action is unavailable. Please choose another action.
                  </p>
                )}
              </section>
            )}
          </>
        )}

        {data.kind === "end" && (
          <>
            <section className="space-y-2">
              <Label htmlFor="end-msg">End message</Label>
              <Textarea
                id="end-msg"
                value={data.endMessage}
                onChange={(e) =>
                  update({ endMessage: e.target.value } as Partial<WorkflowNodeData>)
                }
                rows={3}
              />
            </section>
            <section className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3 py-3">
              <div>
                <Label htmlFor="summary" className="cursor-pointer">
                  Show summary
                </Label>
                <p className="text-xs text-muted-foreground">Display recap when complete</p>
              </div>
              <Switch
                id="summary"
                checked={data.showSummary}
                onCheckedChange={(showSummary) =>
                  update({ showSummary } as Partial<WorkflowNodeData>)
                }
              />
            </section>
          </>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-border p-4">
        <Button variant="outline" className="w-full text-destructive hover:text-destructive" onClick={onDelete}>
          <Trash2 className="mr-2 h-4 w-4" /> Delete node
        </Button>
      </div>
    </aside>
  );
};
