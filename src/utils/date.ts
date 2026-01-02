export const daysAgo = (date: Date) => {
  const diffMs = Date.now() - date.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
};

export const daysAgoLabel = (date: Date) => {
  const d = daysAgo(date);
  return `Saved ${d} days ago`;
};

