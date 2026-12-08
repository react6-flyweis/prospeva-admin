"use client";

import { authEndpoints } from "./auth";
import { coreEndpoints } from "./core";
import { featureControlsEndpoints } from "./feature-controls";
import { restrictionEndpoints } from "./restrictions";
import { revenueEndpoints } from "./revenue";
import { approvalEndpoints } from "./approvals";
import { auditEndpoints } from "./audit";
import { rolesEndpoints } from "./roles";
import { reportsEndpoints } from "./reports";
import { settingsEndpoints } from "./settings";
import { employersEndpoints } from "./employers";
import { viewAsUserEndpoints } from "./view-as-user";
import { aiEndpoints } from "./prospeva-ai";
import { overviewEndpoints } from "./overview";
import { pricingEndpoints } from "./pricing";
import { staffEndpoints } from "./notifications";
import { workspaceEndpoints } from "./workspace";
import { operationsEndpoints } from "./operations";
import { publicEndpoints } from "./public";
import { applicationsEndpoints } from "./applications";

export * from "./auth";
export * from "./core";
export * from "./feature-controls";
export * from "./restrictions";
export * from "./revenue";
export * from "./approvals";
export * from "./audit";
export * from "./roles";
export * from "./reports";
export * from "./settings";
export * from "./employers";
export * from "./view-as-user";
export * from "./prospeva-ai";
export * from "./overview";
export * from "./pricing";
export * from "./notifications";
export * from "./workspace";
export * from "./operations";
export * from "./public";
export * from "./applications";

/** Plain API functions (no React), one file per area. Use the hooks in ../queries from components. */
export const endpoints = { ...coreEndpoints, ...authEndpoints, ...featureControlsEndpoints, ...restrictionEndpoints, ...revenueEndpoints, ...approvalEndpoints, ...auditEndpoints, ...rolesEndpoints, ...reportsEndpoints, ...settingsEndpoints, ...employersEndpoints, ...viewAsUserEndpoints, ...aiEndpoints, ...overviewEndpoints, ...pricingEndpoints, ...staffEndpoints, ...workspaceEndpoints, ...operationsEndpoints, ...publicEndpoints, ...applicationsEndpoints };
