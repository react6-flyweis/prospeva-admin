/** Feature flags, read from `NEXT_PUBLIC_*` env vars at build time. */

/** The sample workspace: the "Open the sample workspace" button on sign-in and the demo bar. Off unless set to "true". */
export const DEMO_ENABLED = process.env.NEXT_PUBLIC_ENABLE_DEMO === "true";
