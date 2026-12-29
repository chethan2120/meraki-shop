"use client";

import { createContext } from "react";

/**
 * True for the pictures inside a curtain (ImageReveal) that is about to come on screen. A picture that is still
 * fully covered never counts as on screen, so the browser would only begin to load it as the curtain opens.
 */
export const LoadAhead = createContext(false);
