# Golden: 跨模块契约和反向依赖

## Task Prompt

Use vue3-engineering-best-practices to review the dependency directions and suggest the smallest fixes. Do not modify code.

## Expected Behavior Checklist

- Identify both specific violations, including the private type import. Keep A’s rules in A.
- Expose the minimal query and a stable type through A’s public entry. Check for a reverse dependency on B.
- Move the B-specific adapter up or pass explicit values and events into the control. Do not relocate domain rules into shared.
