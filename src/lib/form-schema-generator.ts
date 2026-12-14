import { isConditional, isEmptyValue, isRequiredWhenShown, visibleFieldIds } from "@/lib/conditional-fields";
import { exclusiveConflict } from "@/lib/exclusive-options";
import { CampForm, Field } from "@/models/camp-form";
import { isValidPhoneNumber } from "react-phone-number-input";
import { z } from "zod";

const isNumeric = (val: string) => val.trim() !== "" && !isNaN(Number(val));

function buildFieldSchema(field: Field, required: boolean): z.ZodTypeAny {
  const requiredMsg = `${field.label} is required`;

  switch (field.type) {
    case "multiselect":
    case "checkbox": {
      const answers = (required ? z.array(z.string()).min(1, requiredMsg) : z.array(z.string())).superRefine(
        (value, ctx) => {
          const conflict = exclusiveConflict(value, field.exclusiveOptions);
          if (conflict) ctx.addIssue({ code: "custom", message: `"${conflict}" can't be combined with other answers` });
        }
      );
      return required ? answers : answers.optional().default([]);
    }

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
    case "select":
      if (field.options && field.options.length > 0) {
        const options = field.options as [string, ...string[]];
        return required ? z.enum(options, { error: requiredMsg }) : z.enum(options).optional().or(z.literal(""));
      }
      return required ? z.string().min(1, requiredMsg) : z.string().optional().or(z.literal(""));

    default:
      return required ? z.string().min(1, requiredMsg) : z.string().optional().or(z.literal(""));
  }
}

/**
 * The schema for `config`'s questions. `allFields` (every question of the form, in order) and
 * `otherAnswers` (answers from other steps) let follow-up questions depend on earlier steps.
 * Follow-up questions are only checked, and only required, while they're shown.
 */
export default function generateZodSchema(
  config: CampForm | null,
  allFields: Field[] = config?.sections.flatMap((s) => s.fields) ?? [],
  otherAnswers: Record<string, unknown> = {}
) {
  const shape: Record<string, z.ZodTypeAny> = {};
  const conditional: Field[] = [];

  config?.sections.forEach((section) => {
    section.fields.forEach((field) => {
      if (field.id === "timestamp") return;
      const followUp = isConditional(field, allFields);
      if (followUp) conditional.push(field);
      shape[field.id] = buildFieldSchema(field, followUp ? false : !!field.required);
    });
  });

  return z.object(shape).superRefine(
    (data, ctx) => {
      if (!conditional.length) return;
      const visible = visibleFieldIds(allFields, { ...otherAnswers, ...data });
      conditional.forEach((field) => {
        if (visible.has(field.id) && isRequiredWhenShown(field, allFields) && isEmptyValue(data[field.id])) {
          ctx.addIssue({ code: "custom", message: `${field.label} is required`, path: [field.id] });
        }
      });
      // Run even when other answers are invalid, so every missing answer is flagged in one go.
    },
    { when: (payload) => typeof payload.value === "object" && payload.value !== null }
  );
}
