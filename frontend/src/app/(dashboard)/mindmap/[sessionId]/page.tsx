import { MindMapView } from "@/components/mindmap/MindMapView";

interface MindMapPageProps {
  params: Promise<{ sessionId: string }>;
}

export default async function MindMapPage({ params }: MindMapPageProps) {
  const { sessionId } = await params;
  return <MindMapView sessionId={sessionId} />;
}
