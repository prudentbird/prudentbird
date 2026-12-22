/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as christmas from "../christmas.js";
import type * as crons from "../crons.js";
import type * as feedback from "../feedback.js";
import type * as http from "../http.js";
import type * as lib_draw from "../lib/draw.js";
import type * as lib_feedback from "../lib/feedback.js";
import type * as lib_gifts from "../lib/gifts.js";
import type * as lib_note from "../lib/note.js";
import type * as lib_origins from "../lib/origins.js";
import type * as lib_season from "../lib/season.js";
import type * as presents from "../presents.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  christmas: typeof christmas;
  crons: typeof crons;
  feedback: typeof feedback;
  http: typeof http;
  "lib/draw": typeof lib_draw;
  "lib/feedback": typeof lib_feedback;
  "lib/gifts": typeof lib_gifts;
  "lib/note": typeof lib_note;
  "lib/origins": typeof lib_origins;
  "lib/season": typeof lib_season;
  presents: typeof presents;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  betterAuth: import("@convex-dev/better-auth/_generated/component.js").ComponentApi<"betterAuth">;
};
