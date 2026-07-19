import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  CalendarDays,
} from "lucide-react";
import { PageHeader, Card, Button } from "../components/ui/primitives";

/* ── 类型定义 ────────────────────────────────────────── */
type PlatformId =
  | "wechat"
  | "toutiao"
  | "baijiahao"
  | "zhihu"
  | "xiaohongshu";

interface ScheduleItem {
  id: number;
  day: number;
  title: string;
  platform: PlatformId;
  time: string;
}

interface PlatformInfo {
  name: string;
  block: string;
  bg: string;
  text: string;
}

/* ── 平台颜色映射 ───────────────────────────────────── */
const platformMap: Record<PlatformId, PlatformInfo> = {
  wechat: {
    name: "微信公众号",
    block: "var(--success-500)",
    bg: "var(--success-50)",
    text: "var(--success-500)",
  },
  toutiao: {
    name: "头条号",
    block: "var(--error-500)",
    bg: "var(--error-50)",
    text: "var(--error-500)",
  },
  baijiahao: {
    name: "百家号",
    block: "var(--primary)",
    bg: "var(--brand-50)",
    text: "var(--primary)",
  },
  zhihu: {
    name: "知乎",
    block: "var(--chart-2)",
    bg: "#f0edfb",
    text: "#7c6de0",
  },
  xiaohongshu: {
    name: "小红书",
    block: "var(--error-400)",
    bg: "var(--error-50)",
    text: "var(--error-400)",
  },
};

const dayNames = ["日", "一", "二", "三", "四", "五", "六"];

/* ── 排期数据：暂未接入真实 API，初始为空 ─────────── */

/* ── 组件 ────────────────────────────────────────────── */
export default function Calendar() {
  const today = new Date();
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [view, setView] = useState<"month" | "week">("month");
  const [weekRefDate, setWeekRefDate] = useState(() => {
    const t = new Date();
    const dayOfWeek = t.getDay();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate() - dayOfWeek);
  });
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);

  // 新建排期表单状态
  const [formTitle, setFormTitle] = useState("");
  const [formPlatform, setFormPlatform] = useState<PlatformId>("wechat");
  const [formTime, setFormTime] = useState("09:00");

  /* ── 日历网格计算 ─────────────────────────────────── */
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1);
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const startDayOfWeek = firstDayOfMonth.getDay();
  const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();

  interface CalendarCell {
    day: number;
    isCurrentMonth: boolean;
  }

  const monthCells: CalendarCell[] = [];
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    monthCells.push({ day: prevMonthDays - i, isCurrentMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    monthCells.push({ day: d, isCurrentMonth: true });
  }
  const remaining = 7 - (monthCells.length % 7);
  if (remaining < 7) {
    for (let d = 1; d <= remaining; d++) {
      monthCells.push({ day: d, isCurrentMonth: false });
    }
  }

  // 周视图：7 天
  const weekCells: CalendarCell[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekRefDate);
    d.setDate(d.getDate() + i);
    weekCells.push({
      day: d.getDate(),
      isCurrentMonth: d.getMonth() === currentMonth && d.getFullYear() === currentYear,
    });
  }

  const isCurrentMonthView =
    today.getFullYear() === currentYear && today.getMonth() === currentMonth;
  const todayDate = today.getDate();

  /* ── 导航 ─────────────────────────────────────────── */
  const prevNav = () => {
    if (view === "week") {
      const d = new Date(weekRefDate);
      d.setDate(d.getDate() - 7);
      setWeekRefDate(d);
      setCurrentYear(d.getFullYear());
      setCurrentMonth(d.getMonth());
    } else {
      if (currentMonth === 0) {
        setCurrentYear(currentYear - 1);
        setCurrentMonth(11);
      } else {
        setCurrentMonth(currentMonth - 1);
      }
    }
  };

  const nextNav = () => {
    if (view === "week") {
      const d = new Date(weekRefDate);
      d.setDate(d.getDate() + 7);
      setWeekRefDate(d);
      setCurrentYear(d.getFullYear());
      setCurrentMonth(d.getMonth());
    } else {
      if (currentMonth === 11) {
        setCurrentYear(currentYear + 1);
        setCurrentMonth(0);
      } else {
        setCurrentMonth(currentMonth + 1);
      }
    }
  };

  const goToToday = () => {
    setCurrentYear(today.getFullYear());
    setCurrentMonth(today.getMonth());
    const t = new Date();
    const dayOfWeek = t.getDay();
    setWeekRefDate(new Date(t.getFullYear(), t.getMonth(), t.getDate() - dayOfWeek));
  };

  /* ── 日期点击 / 表单 ──────────────────────────────── */
  const handleDateClick = (day: number, isCurrentMonth: boolean) => {
    if (!isCurrentMonth) return;
    setSelectedDay(day);
    setShowForm(true);
    setFormTitle("");
    setFormTime("09:00");
    setFormPlatform("wechat");
  };

  const handleNewSchedule = () => {
    setSelectedDay(isCurrentMonthView ? todayDate : 1);
    setShowForm(true);
    setFormTitle("");
    setFormTime("09:00");
    setFormPlatform("wechat");
  };

  const handleSave = () => {
    if (!selectedDay || !formTitle.trim()) return;
    const newItem: ScheduleItem = {
      id: Date.now(),
      day: selectedDay,
      title: formTitle.trim(),
      platform: formPlatform,
      time: formTime,
    };
    setSchedules([...schedules, newItem]);
    setShowForm(false);
    setFormTitle("");
  };

  const getSchedulesForDay = (day: number) =>
    schedules.filter((s) => s.day === day);

  const cells = view === "month" ? monthCells : weekCells;
  const monthLabel = `${currentYear}年${currentMonth + 1}月`;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="排期日历" description="管理内容发布计划">
        <Button variant="primary" onClick={handleNewSchedule}>
          <Plus size={16} strokeWidth={1.75} />
          新建排期
        </Button>
      </PageHeader>

      {/* 平台颜色图例 */}
      <div className="flex items-center gap-4 flex-wrap">
        {(Object.keys(platformMap) as PlatformId[]).map((key) => {
          const p = platformMap[key];
          return (
            <div key={key} className="flex items-center gap-1.5">
              <div
                className="shrink-0"
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 3,
                  background: p.block,
                }}
              />
              <span
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 12,
                  color: "var(--muted-foreground)",
                }}
              >
                {p.name}
              </span>
            </div>
          );
        })}
      </div>

      {/* 月份导航 + 视图切换 */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div
          className="flex items-center gap-1 p-1 rounded-2xl"
          style={{
            background: "var(--card)",
            border: "1px solid var(--border)",
          }}
        >
          <button
            type="button"
            onClick={prevNav}
            className="p-2 rounded-lg cursor-pointer btn-press shrink-0"
            style={{
              background: "transparent",
              border: "none",
              color: "var(--muted-foreground)",
            }}
            aria-label="上一个"
          >
            <ChevronLeft size={20} strokeWidth={1.75} />
          </button>
          <span
            className="px-3 shrink-0"
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 20,
              fontWeight: 500,
              color: "var(--foreground)",
            }}
          >
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={nextNav}
            className="p-2 rounded-lg cursor-pointer btn-press shrink-0"
            style={{
              background: "transparent",
              border: "none",
              color: "var(--muted-foreground)",
            }}
            aria-label="下一个"
          >
            <ChevronRight size={20} strokeWidth={1.75} />
          </button>
          <Button variant="ghost" size="sm" onClick={goToToday}>
            <CalendarDays size={14} strokeWidth={1.75} />
            今天
          </Button>
        </div>

        {/* 视图切换 */}
        <div
          className="flex items-center gap-1 p-1 rounded-lg"
          style={{
            background: "var(--card)",
            border: "1px solid var(--border)",
          }}
        >
          {(["month", "week"] as const).map((v) => {
            const isActive = view === v;
            return (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className="px-3 py-1.5 rounded-md whitespace-nowrap cursor-pointer btn-press"
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 13,
                  fontWeight: 500,
                  background: isActive ? "var(--popover)" : "transparent",
                  color: isActive
                    ? "var(--foreground)"
                    : "var(--muted-foreground)",
                  border: isActive
                    ? "1px solid var(--border)"
                    : "1px solid transparent",
                  boxShadow: isActive ? "var(--shadow-xs)" : "none",
                }}
              >
                {v === "month" ? "月" : "周"}
              </button>
            );
          })}
        </div>
      </div>

      {/* 日历网格 */}
      <Card className="p-0 overflow-hidden">
        {/* 表头 */}
        <div
          className="grid grid-cols-7"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          {dayNames.map((d) => (
            <div
              key={d}
              className="py-3 text-center"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: 12,
                fontWeight: 600,
                color: "var(--muted-foreground)",
              }}
            >
              {d}
            </div>
          ))}
        </div>

        {/* 日期格 */}
        <div className="grid grid-cols-7">
          {cells.map((cell, idx) => {
            const daySchedules = cell.isCurrentMonth
              ? getSchedulesForDay(cell.day)
              : [];
            const isToday =
              cell.isCurrentMonth &&
              isCurrentMonthView &&
              cell.day === todayDate;
            const isSelected =
              cell.isCurrentMonth && cell.day === selectedDay;
            const visible = daySchedules.slice(0, 3);
            const overflow = daySchedules.length - 3;
            const isLastCol = idx % 7 === 6;
            const isLastRow = idx >= cells.length - 7;

            return (
              <div
                key={idx}
                onClick={() => handleDateClick(cell.day, cell.isCurrentMonth)}
                className="p-1.5 min-h-[80px] lg:min-h-[110px] cursor-pointer row-hover"
                style={{
                  borderRight: isLastCol ? "none" : "1px solid var(--border)",
                  borderBottom: isLastRow ? "none" : "1px solid var(--border)",
                  background: isSelected ? "var(--brand-50)" : "transparent",
                }}
              >
                <div className="flex justify-end">
                  <span
                    className="inline-flex items-center justify-center"
                    style={{
                      fontFamily: "var(--font-sans)",
                      fontSize: 12,
                      fontWeight: isToday ? 600 : 400,
                      color: isToday
                        ? "var(--primary)"
                        : cell.isCurrentMonth
                        ? "var(--foreground)"
                        : "var(--bg-400)",
                      minWidth: 20,
                      height: 20,
                      borderRadius: "50%",
                      background: isToday ? "var(--brand-50)" : "transparent",
                      paddingRight: 4,
                    }}
                  >
                    {cell.day}
                  </span>
                </div>
                {/* 排期项 */}
                <div className="flex flex-col gap-1 mt-1">
                  {visible.map((s) => {
                    const p = platformMap[s.platform];
                    return (
                      <div
                        key={s.id}
                        className="flex items-center gap-1 px-1.5 py-0.5 rounded truncate"
                        style={{
                          background: p.bg,
                          color: p.text,
                          fontFamily: "var(--font-sans)",
                          fontSize: 10,
                          fontWeight: 500,
                        }}
                      >
                        <span
                          className="shrink-0"
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: 2,
                            background: p.block,
                          }}
                        />
                        <span className="truncate">{s.title}</span>
                      </div>
                    );
                  })}
                  {overflow > 0 && (
                    <span
                      className="px-1.5"
                      style={{
                        fontFamily: "var(--font-sans)",
                        fontSize: 10,
                        color: "var(--muted-foreground)",
                      }}
                    >
                      +{overflow}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* 新建排期弹窗 */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sidebar-overlay"
          onClick={() => setShowForm(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md p-6 rounded-2xl animate-fade-up"
            style={{
              background: "var(--popover)",
              border: "1px solid var(--border)",
              boxShadow: "var(--shadow-xl)",
            }}
          >
            {/* 弹窗头部 */}
            <div className="flex items-center justify-between mb-4">
              <h3
                style={{
                  fontFamily: "var(--font-display)",
                  fontSize: 20,
                  fontWeight: 500,
                  color: "var(--foreground)",
                  margin: 0,
                }}
              >
                新建排期
              </h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="p-1.5 rounded-lg cursor-pointer btn-press shrink-0"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--muted-foreground)",
                }}
                aria-label="关闭"
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>

            {/* 日期显示 */}
            <div
              className="mb-4 p-3 rounded-lg"
              style={{
                background: "var(--background)",
                border: "1px solid var(--border)",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 13,
                  color: "var(--muted-foreground)",
                }}
              >
                排期日期：
              </span>
              <span
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: 13,
                  fontWeight: 600,
                  color: "var(--foreground)",
                }}
              >
                {currentYear}年{currentMonth + 1}月{selectedDay}日
              </span>
            </div>

            {/* 表单字段 */}
            <div className="flex flex-col gap-4">
              {/* 标题 */}
              <div className="flex flex-col gap-1.5">
                <label
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: 12,
                    fontWeight: 600,
                    color: "var(--muted-foreground)",
                    letterSpacing: "0.08em",
                  }}
                >
                  标题
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="输入排期标题..."
                  className="w-full px-3 py-2 outline-none"
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: 13,
                    borderRadius: "var(--radius-sm)",
                    background: "var(--background)",
                    color: "var(--foreground)",
                    border: "1px solid var(--border)",
                  }}
                  autoFocus
                />
              </div>

              {/* 平台选择 */}
              <div className="flex flex-col gap-1.5">
                <label
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: 12,
                    fontWeight: 600,
                    color: "var(--muted-foreground)",
                    letterSpacing: "0.08em",
                  }}
                >
                  平台
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {(Object.keys(platformMap) as PlatformId[]).map((key) => {
                    const p = platformMap[key];
                    const isActive = formPlatform === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setFormPlatform(key)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg cursor-pointer btn-press"
                        style={{
                          fontFamily: "var(--font-sans)",
                          fontSize: 12,
                          fontWeight: 500,
                          background: isActive ? p.bg : "var(--background)",
                          color: isActive ? p.text : "var(--muted-foreground)",
                          border: isActive
                            ? `1px solid ${p.block}`
                            : "1px solid var(--border)",
                        }}
                      >
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: 2,
                            background: p.block,
                          }}
                        />
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 时间 */}
              <div className="flex flex-col gap-1.5">
                <label
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: 12,
                    fontWeight: 600,
                    color: "var(--muted-foreground)",
                    letterSpacing: "0.08em",
                  }}
                >
                  发布时间
                </label>
                <input
                  type="time"
                  value={formTime}
                  onChange={(e) => setFormTime(e.target.value)}
                  className="w-full px-3 py-2 outline-none"
                  style={{
                    fontFamily: "var(--font-sans)",
                    fontSize: 13,
                    borderRadius: "var(--radius-sm)",
                    background: "var(--background)",
                    color: "var(--foreground)",
                    border: "1px solid var(--border)",
                  }}
                />
              </div>
            </div>

            {/* 操作按钮 */}
            <div className="flex items-center justify-end gap-2 mt-6">
              <Button
                variant="ghost"
                size="md"
                onClick={() => setShowForm(false)}
              >
                取消
              </Button>
              <Button
                variant="primary"
                size="md"
                onClick={handleSave}
                disabled={!formTitle.trim()}
              >
                <Plus size={15} strokeWidth={1.75} />
                添加排期
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
