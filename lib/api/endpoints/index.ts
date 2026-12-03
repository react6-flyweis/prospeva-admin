"use client";

import { coreEndpoints } from "./core";

export * from "./core";

/** Plain API functions (no React), one file per area. Use the hooks in ../queries from components. */
export const endpoints = { ...coreEndpoints };
