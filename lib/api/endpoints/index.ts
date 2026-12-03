"use client";

import { authEndpoints } from "./auth";
import { coreEndpoints } from "./core";
import { featureControlsEndpoints } from "./feature-controls";
import { restrictionEndpoints } from "./restrictions";

export * from "./auth";
export * from "./core";
export * from "./feature-controls";
export * from "./restrictions";

/** Plain API functions (no React), one file per area. Use the hooks in ../queries from components. */
export const endpoints = { ...coreEndpoints, ...authEndpoints, ...featureControlsEndpoints, ...restrictionEndpoints };
