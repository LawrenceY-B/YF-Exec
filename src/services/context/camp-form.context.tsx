import { Details, ICampRegistration } from "@/models/camp-form";
import { ApiError, ApiFieldError } from "@/services/api/camp.api";
import { useCampStepperStore } from "@/store/camp-stepper.store";
import { useCampStore } from "@/store/camp.store";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useState } from "react";
import { toast } from "sonner";

type CampFormContextType = {
  campFormData: Partial<Details> | null;
  setCampFormData: (data: Partial<Details> | null) => void;
  updateFormData: (updates: Partial<Details>) => void;
  submitForm: (finalStepData?: Partial<Details>) => Promise<void>;
  isSubmitting: boolean;
  hasUnsavedChanges: boolean;
  resetForm: () => void;
  serverErrors: ApiFieldError[];
};

const CampFormContext = createContext<CampFormContextType | undefined>(undefined);

export const CampFormProvider = ({ children, preview = false }: { children: React.ReactNode; preview?: boolean }) => {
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
    if (preview) {
      toast.success("Looks good!", { description: "This is a preview, so nothing was submitted." });
      return;
    }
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
      resetStepper();
      setCampFormData(null);
    } catch (error) {
      if (error instanceof ApiError && error.errors.length > 0) {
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
