import { Lightbulb } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SessionWorkspaceBar } from "@/components/layout/SessionWorkspaceBar";

interface IdeasPageProps {
  params: Promise<{ sessionId: string }>;
}

const SAMPLE_COLUMNS = [
  {
    status: "raw",
    label: "Raw Ideas",
    items: [
      {
        title: "Modular Garments",
        description: "Replaceable collar and cuff panels extend garment lifespan.",
        priority: "P4",
        tags: ["circular", "hardware"],
      },
    ],
  },
  {
    status: "refined",
    label: "Refined",
    items: [
      {
        title: "Textile Passport",
        description: "QR provenance ledger tracking material origin and care cycles.",
        priority: "P5",
        tags: ["traceability", "b2b"],
      },
    ],
  },
  {
    status: "actionable",
    label: "Actionable",
    items: [],
  },
];

export default async function IdeasPage({ params }: IdeasPageProps) {
  const { sessionId } = await params;

  return (
    <div className="flex flex-1 flex-col">
      <SessionWorkspaceBar
        sessionId={sessionId}
        title="Idea Board Shell"
        frameworkLabel="Phases 8–9"
      />

      <div className="mx-auto w-full max-w-6xl space-y-6 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">Extracted Idea Cards</h2>
            <p className="text-xs text-muted-foreground">
              Auto-extracted ideas and refinement branches will populate here in Phases 8–9.
            </p>
          </div>
          <Badge
            variant="outline"
            className="rounded-[2px] border-[#8b5cf6]/40 bg-[#8b5cf6]/10 text-[11px] text-[#a78bfa]"
          >
            Layout Skeleton
          </Badge>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {SAMPLE_COLUMNS.map((col) => (
            <div
              key={col.status}
              className="flex flex-col gap-3 rounded-[4px] border border-border bg-[#111114] p-3"
            >
              <div className="flex items-center justify-between border-b border-border pb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  {col.label}
                </span>
                <Badge
                  variant="outline"
                  className="h-5 rounded-[2px] border-border px-1.5 font-mono text-[10px] text-zinc-400"
                >
                  {col.items.length}
                </Badge>
              </div>

              {col.items.length === 0 ? (
                <div className="flex min-h-[120px] flex-col items-center justify-center rounded-[4px] border border-dashed border-border/80 p-4 text-center">
                  <Lightbulb className="mb-1.5 size-4 text-zinc-600" />
                  <p className="text-xs text-zinc-500">No actionable ideas yet</p>
                </div>
              ) : (
                col.items.map((item) => (
                  <Card
                    key={item.title}
                    className="rounded-[4px] border-border studio-surface glow-violet"
                  >
                    <CardHeader className="p-3 pb-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <CardTitle className="text-sm font-medium">{item.title}</CardTitle>
                        <Badge
                          variant="outline"
                          className="h-4 rounded-[2px] border-[#8b5cf6]/40 bg-[#8b5cf6]/10 px-1 font-mono text-[10px] text-[#a78bfa]"
                        >
                          {item.priority}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2 p-3 pt-0">
                      <CardDescription className="text-xs leading-relaxed">
                        {item.description}
                      </CardDescription>
                      <div className="flex flex-wrap gap-1">
                        {item.tags.map((tag) => (
                          <Badge
                            key={tag}
                            variant="outline"
                            className="h-4 rounded-[2px] border-border bg-[#18181b] px-1.5 text-[10px] text-zinc-400"
                          >
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
