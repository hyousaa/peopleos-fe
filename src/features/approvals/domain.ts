export interface PendingTask {
  id: string;
  instance_id: string;
  step_order: number;
  status: string;
  version: number;
  request_type: string;
  requester_employee_id: string;
  requester_name: string;
  subject_employee_id: string | null;
  created_at: string;
}

export function workingDaysBetween(from: Date, to: Date): number {
  const start = new Date(Date.UTC(from.getFullYear(), from.getMonth(), from.getDate()));
  const end = new Date(Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()));
  if (end < start) {
    return 0;
  }
  let days = 0;
  for (let cursor = start; cursor < end; cursor = new Date(cursor.getTime() + 86_400_000)) {
    const weekday = cursor.getUTCDay();
    if (weekday !== 0 && weekday !== 6) {
      days += 1;
    }
  }
  return days;
}

export function requestTypeLabel(type: string): string {
  switch (type) {
    case "onboarding":
      return "Onboarding";
    case "employee_change":
      return "Employee change";
    case "leave":
      return "Leave";
    default:
      return type;
  }
}
