import { Details, ICampRegistration } from "@/models/camp-form";
import { ApiError, ApiFieldError } from "@/services/api/camp.api";
import { useCampStepperStore } from "@/store/camp-stepper.store";
import { useCampStore } from "@/store/camp.store";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useState } from "react";

type CampFormContextType = {
  campFormData: Partial<Details> | null;
  setCampFormData: (data: Partial<Details> | null) => void;
  updateFormData: (updates: Partial<Details>) => void;
  /** Submits everything collected so far, merged with the final step's values. */
  submitForm: (finalStepData?: Partial<Details>) => Promise<void>;
  isSubmitting: boolean;
  hasUnsavedChanges: boolean;
  resetForm: () => void;
  /** Per-field errors returned by the server on the last submission, keyed by field id. */
  serverErrors: ApiFieldError[];
};

const CampFormContext = createContext<CampFormContextType | undefined>(undefined);

export const CampFormProvider = ({ children }: { children: React.ReactNode }) => {
  const [campFormData, setCampFormData] = useState<Partial<Details> | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [serverErrors, setServerErrors] = useState<ApiFieldError[]>([]);

  const router = useRouter();
  const { submitCampRegistration, resetSubmissionData, campQuestionData, campYear } = useCampStore();
  const { resetStepper, goToStep } = useCampStepperStore();

  const updateFormData = useCallback((updates: Partial<Details>) => {
    setCampFormData((prev) => ({ ...(prev ?? {}), ...updates }));
    setHasUnsavedChanges(true);
  }, []);

  const resetForm = useCallback(() => {
    resetSubmissionData();
    setCampFormData(null);
    setHasUnsavedChanges(false);
  }, [resetSubmissionData]);

  const submitForm = async (finalStepData?: Partial<Details>) => {
    const merged: Record<string, unknown> = { ...(campFormData ?? {}), ...(finalStepData ?? {}) };
    // The server records submittedAt itself; never send a client timestamp.
    delete merged.timestamp;
    const details = merged as unknown as Details;
    const data: ICampRegistration = {
      formId: campQuestionData?.formId || "",
      year: campYear || 0,
      details,
    };

    if (!data.formId || !data.year) {
      throw new Error("Form data is incomplete");
    }

    setIsSubmitting(true);
    setServerErrors([]);
    try {
      await submitCampRegistration(data);
      setHasUnsavedChanges(false);
      router.push("/success");
      // Start the next registration from a clean slate.
      resetStepper();
      setCampFormData(null);
    } catch (error) {
      if (error instanceof ApiError && error.errors.length > 0) {
        // Keep everything typed so far, then send the user to the first step with a problem.
        setCampFormData(details);
        setServerErrors(error.errors);
        const stepWithError = campQuestionData?.sections.findIndex((section) =>
          section.fields.some((field) => error.errors.some((e) => e.path === field.id))
        );
        if (stepWithError !== undefined && stepWithError >= 0) goToStep(stepWithError);
      }
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <CampFormContext.Provider
      value={{
        campFormData,
        setCampFormData,
        updateFormData,
        submitForm,
        isSubmitting,
        hasUnsavedChanges,
        resetForm,
        serverErrors,
      }}
    >
      {children}
    </CampFormContext.Provider>
  );
};

export const useCampContext = () => {
  const context = useContext(CampFormContext);
  if (context === undefined) {
    throw new Error("useCampContext must be used within a CampFormProvider");
  }
  return context;
};
