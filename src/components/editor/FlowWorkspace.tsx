"use client";

import { useCallback, useMemo } from "react";
import {
  addEdge,
  Background,
  BackgroundVariant,
  Connection,
  Controls,
  Edge,
  Node,
  ReactFlow,
  ReactFlowProvider,
  applyEdgeChanges,
  applyNodeChanges,
  type EdgeChange,
  type NodeChange,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import GoalNode from "@/components/nodes/GoalNode";
import ToolNode from "@/components/nodes/ToolNode";
import WebToolNode from "@/components/nodes/WebToolNode";
import DeletableEdge from "./DeletableEdge";
import { RuntimeContext } from "./RuntimeContext";

export interface FlowWorkspaceProps {
  nodes: Node[];
  edges: Edge[];
  activeNodeId?: string;
  onGraphChange: (nodes: Node[], edges: Edge[]) => void;
}

function Workspace({
  nodes,
  edges,
  activeNodeId,
  onGraphChange,
}: FlowWorkspaceProps) {
  const nodeTypes = useMemo(
    () => ({ goalNode: GoalNode, canvasToolNode: ToolNode, webToolNode: WebToolNode }),
    [],
  );

  const onNodesChange = useCallback(
    (changes: NodeChange[]) =>
      onGraphChange(applyNodeChanges(changes, nodes), edges),
    [nodes, edges, onGraphChange],
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) =>
      onGraphChange(nodes, applyEdgeChanges(changes, edges)),
    [nodes, edges, onGraphChange],
  );

  const edgeTypes = useMemo(() => ({ deletable: DeletableEdge }), []);

  const deleteNode = useCallback(
    (nodeId: string) =>
      onGraphChange(
        nodes.filter((n) => n.id !== nodeId),
        edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
      ),
    [nodes, edges, onGraphChange],
  );

  const deleteEdge = useCallback(
    (edgeId: string) =>
      onGraphChange(
        nodes,
        edges.filter((e) => e.id !== edgeId),
      ),
    [nodes, edges, onGraphChange],
  );

  const runtime = useMemo(
    () => ({ activeNodeId, deleteNode, deleteEdge }),
    [activeNodeId, deleteNode, deleteEdge],
  );

  const isValidConnection = useCallback(
    (connection: Connection | Edge) => {
      if (connection.source === connection.target) return false;
      const target = nodes.find((n) => n.id === connection.target);
      return target?.type !== "goalNode";
    },
    [nodes],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!isValidConnection(connection)) return;
      onGraphChange(
        nodes,
        addEdge(
          {
            ...connection,
            type: "deletable",
            animated: true,
            style: { stroke: "#CBD5E1" },
          },
          edges,
        ),
      );
    },
    [nodes, edges, onGraphChange, isValidConnection],
  );

  return (
    <RuntimeContext.Provider value={runtime}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        defaultEdgeOptions={{ type: "deletable" }}
        deleteKeyCode={["Backspace", "Delete"]}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        fitView
        proOptions={{ hideAttribution: true }}
        className="!bg-[#F9F9FB]"
      >
        <Background variant={BackgroundVariant.Dots} gap={18} size={1.5} color="#E2E4E9" />
        <Controls className="!rounded-[12px] !border-[1.5px] !border-[#EBECEF] !bg-white !shadow-none" />
      </ReactFlow>
    </RuntimeContext.Provider>
  );
}

export default function FlowWorkspace(props: FlowWorkspaceProps) {
  return (
    <ReactFlowProvider>
      <Workspace {...props} />
    </ReactFlowProvider>
  );
}
