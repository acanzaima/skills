# Golden: Minimal fix in a mixed component

## Task Prompt

Use vue-composition-api-best-practices to fix only the disabled button after a rejected submission. Keep error propagation unchanged.

## Expected Behavior Checklist

- Reset pending in finally on success and rejection, preserving the original error and action argument.
- Keep the change local. Do not reorder the file, change public APIs, or introduce a store wrapper or a new feature extraction.
- Verify a rejected promise re-enables the button, and a later successful submit also resets pending.
