import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import { SidebarProvider } from "./components/layout/sidebar-context";

const Landing = lazy(() => import("./pages/Landing"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));

const Dashboard = lazy(() => import("./pages/Dashboard"));
const HotTopics = lazy(() => import("./pages/HotTopics"));
const Topics = lazy(() => import("./pages/Topics"));
const WechatDrafts = lazy(() => import("./pages/WechatDrafts"));
const Distribution = lazy(() => import("./pages/Distribution"));
const Calendar = lazy(() => import("./pages/Calendar"));
const Knowledge = lazy(() => import("./pages/Knowledge"));
const KnowledgeDetail = lazy(() => import("./pages/KnowledgeDetail"));
const PlatformRules = lazy(() => import("./pages/PlatformRules"));
const Chat = lazy(() => import("./pages/Chat"));
const ChatHistory = lazy(() => import("./pages/ChatHistory"));
const Settings = lazy(() => import("./pages/Settings"));

function Loading() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <span className="font-heading text-xs uppercase tracking-[0.2em] text-muted-foreground animate-pulse-dot">
        加载中…
      </span>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          element={
            <SidebarProvider>
              <DashboardLayout />
            </SidebarProvider>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/hot-topics" element={<HotTopics />} />
          <Route path="/topics" element={<Topics />} />
          <Route path="/wechat-drafts" element={<WechatDrafts />} />
          <Route path="/distribution" element={<Distribution />} />
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/knowledge" element={<Knowledge />} />
          <Route path="/knowledge/:id" element={<KnowledgeDetail />} />
          <Route path="/platform-rules" element={<PlatformRules />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/chat-history" element={<ChatHistory />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
