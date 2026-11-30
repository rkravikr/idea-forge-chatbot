import { IdeaBoard } from "@/components/ideas/IdeaBoard";

interface IdeasPageProps {
  params: Promise<{ sessionId: string }>;
}

export default async function IdeasPage({ params }: IdeasPageProps) {
  const { sessionId } = await params;
  return <IdeaBoard sessionId={sessionId} />;
}
