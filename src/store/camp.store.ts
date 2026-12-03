import { CampForm, ICampRegistration } from "@/models/camp-form";
import getQuestions, { ApiError, submitCampRegistration } from "@/services/api/camp.api";
import { toast } from "sonner";
import { create } from "zustand";

type State = {
  campQuestionData: CampForm | null;
  loading: boolean;
  submitting: boolean;
  error: string | null;
  /** True when the backend has no published form (registration closed or not yet open). */
  notOpen: boolean;
  campYear: number;
  campSubmissionData: ICampRegistration | null;
};
type Actions = {
  fetchCampQuestions: () => Promise<void>;
  setCampYear: (year: number) => void;
  setCampSubmissionData: (data: ICampRegistration) => void;
  /** Rejects with an ApiError so callers can show per-field errors. */
  submitCampRegistration: (data: ICampRegistration) => Promise<void>;
  clearError: () => void;
  reset: () => void;
  resetSubmissionData: () => void;
};

// Backend messages quote field labels (e.g. "\"Surname\" is required"); drop the quotes for display.
const errorMessage = (err: unknown, fallback: string) =>
  ((err instanceof Error && err.message) || fallback).replace(/"/g, "");

export const useCampStore = create<State & Actions>((set) => ({
  campQuestionData: null,
  loading: false,
  submitting: false,
  error: null,
  notOpen: false,
  campYear: new Date().getFullYear() + 1,
  campSubmissionData: null,

  setCampYear: (year: number) => set({ campYear: year }),

  fetchCampQuestions: async () => {
    set({ loading: true, error: null, notOpen: false });
    try {
      const response = await getQuestions();
      set({ campQuestionData: response.data, loading: false, error: null, campYear: response.data.year });
    } catch (err) {
      set({
        error: errorMessage(err, "Failed to load camp registration"),
        notOpen: err instanceof ApiError && err.status === 404,
        loading: false,
      });
    }
  },
  clearError: () => set({ error: null }),

  setCampSubmissionData: (data: ICampRegistration) => set({ campSubmissionData: data }),

  submitCampRegistration: async (data: ICampRegistration) => {
    set({ submitting: true });
    try {
      await submitCampRegistration(data);
      set({ campSubmissionData: data, submitting: false });
      toast.success("Registration submitted!");
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        // Registration closed while the form was open: show the closed-registration state.
        set({ submitting: false, notOpen: true, error: errorMessage(err, "Registration isn't open") });
        throw err;
      }
      set({ submitting: false });
      if (err instanceof ApiError && err.errors.length > 0) {
        toast.error(errorMessage(err, "Some answers need attention"), {
          description: "We've highlighted the answers that need attention.",
        });
      } else {
        toast.error(errorMessage(err, "Failed to submit registration"));
      }
      throw err;
    }
  },

  reset: () =>
    set({
      campQuestionData: null,
      loading: false,
      submitting: false,
      error: null,
      notOpen: false,
      campYear: new Date().getFullYear() + 1,
      campSubmissionData: null,
    }),

  resetSubmissionData: () => {
    set({ campSubmissionData: null });
  },
}));
