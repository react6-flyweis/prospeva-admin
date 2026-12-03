"use client";

import { authEndpoints } from "./auth";
import { coreEndpoints } from "./core";
import { featureControlsEndpoints } from "./feature-controls";

export * from "./auth";
export * from "./core";
export * from "./feature-controls";

/** Plain API functions (no React), one file per area. Use the hooks in ../queries from components. */
export const endpoints = { ...coreEndpoints, ...authEndpoints, ...featureControlsEndpoints };
