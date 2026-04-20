import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import {
  WorkflowExecutionLog,
  simulateWorkflow,
} from "@/features/workflow/api/workflow-api";
import { NODE_TYPES } from "@/lib/workflow-types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workflowJson: string;
}

export const SimulationModal = ({ open, onOpenChange, workflowJson }: Props) => {
  const [executionLog, setExecutionLog] = useState<WorkflowExecutionLog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (!workflowJson) {
      setExecutionLog(null);
      setError("Nothing to simulate. Add nodes, connect them, and run again.");
      setIsRunning(false);
      return;
    }

    setError(null);
    setExecutionLog(null);
    setIsRunning(true);

    let cancelled = false;
    (async () => {
      try {
        const log = await simulateWorkflow({ workflowJson });
        if (cancelled) return;
        setExecutionLog(log);
      } catch {
        if (cancelled) return;
        setError("Workflow simulation failed. Please try again.");
      } finally {
        if (cancelled) return;
        setIsRunning(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, workflowJson]);

  const steps = executionLog?.steps ?? [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Workflow Simulation</DialogTitle>
          <DialogDescription>
            Step-by-step execution of your workflow.
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
            <div>
              <div className="text-sm font-medium text-destructive">Simulation Error</div>
              <div className="mt-0.5 text-sm text-muted-foreground">{error}</div>
            </div>
          </div>
        ) : (
          <>
            {isRunning && (
              <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 p-3 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Running simulation...
              </div>
            )}

            {executionLog && (
              <div className="rounded-lg border border-border bg-muted/20 p-3 text-xs text-muted-foreground">
                <div>Run ID: {executionLog.runId}</div>
                <div>Started: {new Date(executionLog.startedAt).toLocaleString()}</div>
                <div>Finished: {new Date(executionLog.finishedAt).toLocaleString()}</div>
              </div>
            )}

            <div className="relative max-h-[60vh] overflow-y-auto py-2 pl-2">
              <div
                className="absolute left-[22px] top-4 bottom-4 w-px bg-border"
                aria-hidden
              />
              <ol className="space-y-3">
                {steps.map((step) => {
                  const meta = NODE_TYPES[step.nodeType];
                  const Icon = meta.icon;
                  return (
                    <li
                      key={step.nodeId}
                      className="relative flex animate-fade-in items-start gap-3 rounded-lg border border-border bg-card p-3 transition-smooth"
                    >
                      <div
                        className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white shadow-sm"
                        style={{ background: `hsl(var(${meta.colorVar}))` }}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="text-[10px] font-semibold uppercase tracking-wider"
                            style={{ color: `hsl(var(${meta.colorVar}))` }}
                          >
                            {meta.label}
                          </span>
                          <span className="text-sm font-medium text-foreground truncate">
                            {step.title}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">{step.message}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground/80">
                          {new Date(step.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                      <div className="shrink-0 self-center">
                        <CheckCircle2 className="h-4 w-4 text-[hsl(var(--node-start))]" />
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          </>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {isRunning ? "Running..." : "Done"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
