"use client";

import { coreEndpoints } from "./core";
import { featureControlsEndpoints } from "./feature-controls";

export * from "./core";
export * from "./feature-controls";

/** Plain API functions (no React), one file per area. Use the hooks in ../queries from components. */
export const endpoints = { ...coreEndpoints, ...featureControlsEndpoints };
