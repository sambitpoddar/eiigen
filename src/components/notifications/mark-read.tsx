"use client";

import * as React from "react";
import { markNotificationsReadAction } from "@/app/actions/claims";

export function MarkReadOnMount() {
  React.useEffect(() => {
    const t = setTimeout(() => {
      markNotificationsReadAction().catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, []);
  return null;
}
