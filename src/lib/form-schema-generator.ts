import { CONDITIONAL_FIELDS, isEmptyValue } from "@/lib/conditional-fields";
import { CampForm, Field } from "@/models/camp-form";
import { isValidPhoneNumber } from "react-phone-number-input";
import { z } from "zod";

const isNumeric = (val: string) => val.trim() !== "" && !isNaN(Number(val));

function buildFieldSchema(field: Field): z.ZodTypeAny {
  const required = !!field.required;
  const requiredMsg = `${field.label} is required`;

  switch (field.type) {
    case "multiselect":
    case "checkbox":
      return required ? z.array(z.string()).min(1, requiredMsg) : z.array(z.string()).optional().default([]);

    case "email":
      return required
        ? z.string().min(1, requiredMsg).pipe(z.email("Please enter a valid email address"))
        : z.email("Please enter a valid email address").optional().or(z.literal(""));

    case "tel":
      return required
        ? z
            .string({ error: requiredMsg })
            .min(1, requiredMsg)
            .refine((val) => val === "" || isValidPhoneNumber(val), "Please enter a valid phone number")
        : z
            .string()
            .refine((val) => val === "" || isValidPhoneNumber(val), "Please enter a valid phone number")
            .optional();

    case "number":
      return required
        ? z
            .string()
            .min(1, requiredMsg)
            .refine(isNumeric, `${field.label} must be a number`)
            .transform((val) => Number(val))
        : z
            .string()
            .refine((val) => val === "" || isNumeric(val), `${field.label} must be a number`)
            .optional();

    case "date":
    case "datetime":
      return required
        ? z
            .string()
            .min(1, requiredMsg)
            .refine((val) => !isNaN(Date.parse(val)), `${field.label} must be a valid date`)
        : z.string().optional().or(z.literal(""));

    case "radio":
      if (field.options && field.options.length > 0) {
        const options = field.options as [string, ...string[]];
        return required ? z.enum(options, { error: requiredMsg }) : z.enum(options).optional().or(z.literal(""));
      }
      return required ? z.string().min(1, requiredMsg) : z.string().optional().or(z.literal(""));

    default:
      return required ? z.string().min(1, requiredMsg) : z.string().optional().or(z.literal(""));
  }
}

export default function generateZodSchema(config: CampForm | null) {
  const shape: Record<string, z.ZodTypeAny> = {
    timestamp: z.string().min(1, "Timestamp is required"),
  };
  const labels: Record<string, string> = {};

  config?.sections.forEach((section) => {
    section.fields.forEach((field) => {
      if (field.id === "timestamp") return;
      shape[field.id] = buildFieldSchema(field);
      labels[field.id] = field.label;
    });
  });

  // Conditional fields: required only while their condition is met.
  return z.object(shape).superRefine((data, ctx) => {
    Object.entries(CONDITIONAL_FIELDS).forEach(([fieldId, condition]) => {
      if (!(fieldId in shape)) return;
      if (condition(data) && isEmptyValue(data[fieldId])) {
        ctx.addIssue({
          code: "custom",
          message: `${labels[fieldId] ?? "This field"} is required`,
          path: [fieldId],
        });
      }
    });
  });
}
