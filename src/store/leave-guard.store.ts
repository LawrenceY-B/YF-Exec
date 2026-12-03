import { create } from "zustand";

/** Set by a page with unsaved changes; actions that leave the page call it instead of proceeding directly. */
type LeaveGuard = { guard: ((proceed: () => void) => void) | null };

export const useLeaveGuard = create<LeaveGuard>(() => ({ guard: null }));

export const guardedLeave = (proceed: () => void) => {
  const { guard } = useLeaveGuard.getState();
  if (guard) guard(proceed);
  else proceed();
};
