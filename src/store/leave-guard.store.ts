import { create } from "zustand";

type LeaveGuard = { guard: ((proceed: () => void) => void) | null };

export const useLeaveGuard = create<LeaveGuard>(() => ({ guard: null }));

export const guardedLeave = (proceed: () => void) => {
  const { guard } = useLeaveGuard.getState();
  if (guard) guard(proceed);
  else proceed();
};
