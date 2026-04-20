import { useCallback, useEffect, useState } from "react";
import { AutomationAction, getAutomations } from "@/features/workflow/api/workflow-api";

interface UseAutomationActionsResult {
  actions: AutomationAction[];
  isLoading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

export const useAutomationActions = (): UseAutomationActionsResult => {
  const [actions, setActions] = useState<AutomationAction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadActions = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const nextActions = await getAutomations();
      setActions(nextActions);
    } catch {
      setError("Failed to load automation actions.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadActions();
  }, [loadActions]);

  return {
    actions,
    isLoading,
    error,
    reload: loadActions,
  };
};
