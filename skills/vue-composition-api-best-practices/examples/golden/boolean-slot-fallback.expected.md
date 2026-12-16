# Golden: Optional Boolean prop and slot fallback

## Task Prompt

Use vue-composition-api-best-practices to fix this library component on Vue 3.5.47. Missing and undefined content must show the slot. False and null hide it. Zero and empty text are valid values.

## Expected Behavior Checklist

- Check inferred runtime Boolean casting in development and production compilation. Explain why absence may become false.
- Preserve the supported input values and slot timing. With exactOptionalPropertyTypes, include undefined explicitly in the optional union. Use a default of undefined or an equivalent declaration preserving string precedence.
- Verify omitted, undefined, null, false, 0 and empty string with a supplied slot. Do not use a truthiness fallback.
