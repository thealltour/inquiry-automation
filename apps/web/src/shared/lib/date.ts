export function formatDateTime(value: Date | null | undefined) {
  if (!value) {
    return "-";
  }

  return value.toLocaleString("ko-KR");
}

export function formatDateTimeFromTimestamp(value: number | null | undefined) {
  if (!value) {
    return null;
  }

  return formatDateTime(new Date(value));
}

export function formatShortDateTime(value: Date | null | undefined) {
  if (!value) {
    return "-";
  }

  return value.toLocaleString("ko-KR", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
