import { Suspense } from "react";
import { ChatWorkspaceFromQuery } from "@/components/chat/ChatWorkspaceFromQuery";

export default function NewChatPage() {
  return (
    <Suspense fallback={<div className="flex flex-1 bg-background" />}>
      <ChatWorkspaceFromQuery />
    </Suspense>
  );
}
