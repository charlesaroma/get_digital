/* Application Providers */
import { QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";

import { AdminAuthProvider } from "@/store/context/AdminAuthContext";
import { MemberAuthProvider } from "@/store/context/MemberAuthContext";
import { queryClient } from "@/store/tanstackStore/queryClient";

export default function AppProviders({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      {/* Animations follow the device "reduce motion" setting automatically. */}
      <MotionConfig reducedMotion="user">
        <AdminAuthProvider>
          <MemberAuthProvider>{children}</MemberAuthProvider>
        </AdminAuthProvider>
      </MotionConfig>
    </QueryClientProvider>
  );
}
