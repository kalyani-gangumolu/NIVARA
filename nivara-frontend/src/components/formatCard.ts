export function formatCard(completed: number, total: number): { value: string; done: boolean } {
  if (total === 0) {
    return { value: "No reminders set", done: false };
  }
  return { value: `${completed} / ${total}`, done: completed === total };
}
