"use client";

import { HostShell } from "@/components/dashboard/HostShell";
import { MessagingInbox } from "@/components/messaging/MessagingInbox";

export default function HostMessagesPage() {
  return (
    <HostShell>
      <div className="space-y-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#252525]">
            Guest Messages
          </h1>
          <p className="mt-1 text-sm text-[#777777]">
            Respond quickly to maintain your Superhost response score.
          </p>
        </div>
        <MessagingInbox />
      </div>
    </HostShell>
  );
}
