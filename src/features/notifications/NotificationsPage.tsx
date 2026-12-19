import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { EmptyState, ErrorBanner, Loading } from "../../shared/components";

import { notificationRepository, type NotificationItem } from "./api";

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const notifications = useQuery({ queryKey: ["notifications"], queryFn: () => notificationRepository.list() });
  const markRead = useMutation({
    mutationFn: notificationRepository.markRead,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
  });

  const items = notifications.data?.data ?? [];
  const unread = items.filter((item) => item.read_at === null).length;

  return (
    <section>
      <header className="page-header">
        <div>
          <h1>Notifications</h1>
          <p className="muted">
            {unread === 0 ? "Everything is read." : `${unread} unread notification(s).`} Fetching happens on load and after
            actions; no push channel is claimed.
          </p>
        </div>
      </header>

      {notifications.isLoading ? <Loading label="Loading notifications" /> : null}
      {notifications.isError ? (
        <ErrorBanner
          message={notifications.error instanceof Error ? notifications.error.message : "Could not load notifications"}
          onRetry={() => void notifications.refetch()}
        />
      ) : null}
      {notifications.data && items.length === 0 ? (
        <EmptyState title="No notifications" detail="Approval tasks and decisions appear here." />
      ) : null}

      <ul className="notification-list">
        {items.map((item) => (
          <NotificationRow key={item.id} item={item} onRead={() => markRead.mutate(item.id)} busy={markRead.isPending} />
        ))}
      </ul>
    </section>
  );
}

function NotificationRow({ item, onRead, busy }: { item: NotificationItem; onRead: () => void; busy: boolean }) {
  return (
    <li className={item.read_at ? "notification" : "notification notification-unread"}>
      <div>
        <p className="notification-kind">{item.kind.replace(/_/g, " ")}</p>
        <p className="muted">{new Date(item.created_at).toLocaleString()}</p>
        <pre className="timeline-detail">{JSON.stringify(item.payload, null, 2)}</pre>
      </div>
      {item.read_at ? (
        <span className="muted">Read</span>
      ) : (
        <button className="button button-quiet" type="button" onClick={onRead} disabled={busy}>
          Mark read
        </button>
      )}
    </li>
  );
}
