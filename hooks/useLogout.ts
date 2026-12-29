"use client";

import { signOut } from "@/lib/session/client";

/** Ends the session on the server and in every open tab. */
export const useLogout = () => () => signOut();
