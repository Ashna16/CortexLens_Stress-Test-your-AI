"use client";

import { useCallback, useMemo } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  MarkerType,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DependencyGraph, FailureReport } from "@/lib/types";

interface DependencyGraphViewProps {
  graph: DependencyGraph;
  failures?: FailureReport[];
  onNodeClick?: (nodeId: string) => void;
  compact?: boolean;
}

const NODE_Y_GAP = 90;

function DependencyGraphInner({ graph, failures = [], onNodeClick, compact }: DependencyGraphViewProps) {
  const failedModules = useMemo(
    () => new Set(failures.map((f) => f.failed_module.replace(".ts", ""))),
    [failures]
  );

  const initialNodes: Node[] = useMemo(() => {
    const order = ["planner", "memory_manager", "tool_router", "pr_analyzer", "security_checker", "slack_notifier", "issue_creator"];
    return order.map((id, i) => {
      const node = graph.nodes.find((n) => n.id === id);
      const isFailed = failedModules.has(id);
      return {
        id,
        data: {
          label: (
            <div className="text-center">
              <div className="font-mono text-xs font-semibold">{node?.label ?? id}</div>
            </div>
          ),
        },
        position: { x: 150, y: i * NODE_Y_GAP },
        style: {
          background: isFailed ? "#450a0a" : "#18181b",
          border: isFailed ? "2px solid #ef4444" : "1px solid #3f3f46",
          borderRadius: "10px",
          padding: "12px 20px",
          color: isFailed ? "#fca5a5" : "#e4e4e7",
          minWidth: "180px",
          boxShadow: isFailed ? "0 0 20px rgba(239,68,68,0.3)" : "none",
        },
      };
    });
  }, [graph.nodes, failedModules]);

  const initialEdges: Edge[] = useMemo(
    () =>
      graph.edges.map((e) => ({
        id: `${e.source}-${e.target}`,
        source: e.source,
        target: e.target,
        animated: failedModules.has(e.target),
        style: { stroke: failedModules.has(e.target) ? "#ef4444" : "#8b5cf6" },
        markerEnd: { type: MarkerType.ArrowClosed, color: failedModules.has(e.target) ? "#ef4444" : "#8b5cf6" },
      })),
    [graph.edges, failedModules]
  );

  const [nodes, , onNodesChange] = useNodesState(initialNodes);
  const [edges, , onEdgesChange] = useEdgesState(initialEdges);

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      onNodeClick?.(node.id);
    },
    [onNodeClick]
  );

  return (
    <Card className={compact ? "" : "col-span-2"}>
      <CardHeader>
        <CardTitle>Module Dependency Graph</CardTitle>
        <p className="text-sm text-zinc-400">Click nodes to inspect failures · Red = failure point</p>
      </CardHeader>
      <CardContent>
        <div className={`${compact ? "h-[280px]" : "h-[520px]"} rounded-lg border border-zinc-800 bg-zinc-950`}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={handleNodeClick}
            fitView
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#27272a" gap={20} />
            <Controls className="!bg-zinc-900 !border-zinc-700 !fill-zinc-300" />
            <MiniMap
              nodeColor={(n) => (failedModules.has(n.id) ? "#ef4444" : "#8b5cf6")}
              maskColor="rgba(0,0,0,0.7)"
              className="!bg-zinc-900 !border-zinc-700"
            />
          </ReactFlow>
        </div>
      </CardContent>
    </Card>
  );
}

export function DependencyGraphView(props: DependencyGraphViewProps) {
  return (
    <ReactFlowProvider>
      <DependencyGraphInner {...props} />
    </ReactFlowProvider>
  );
}
