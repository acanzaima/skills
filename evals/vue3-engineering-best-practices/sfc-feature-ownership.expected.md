# Golden: Small additions to an existing multi-feature SFC

## Task Prompt

Use vue3-engineering-best-practices to add a total byte count for the displayed images and a button to close the preview. The parent can replace the files. Keep the existing filtering and preview behavior. Show the updated SFC.

## Expected Behavior Checklist

- Derive the byte count from the filtered images inside useAttachments. Return and destructure the computed ref. Do not repeat the filter, add a top-level computed, or introduce a new feature for the sum.
- Define the close action inside usePreview and bind the returned action directly. Do not inline the state write in the template or add a forwarding handler.
- In step 8, give each call a one-line purpose comment and destructure its members. In step 11, give each local implementation a one-line responsibility comment. Both features are identifiable without reading the function bodies.
- Keep the existing names and interfaces. Accept any clear business names for the additions. No new files, Store or unrelated changes.
- Verify an empty list gives zero, non-images are excluded, replacing the files updates the total, and closing the preview clears only the selection.
