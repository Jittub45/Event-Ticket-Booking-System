export const future = (date: string) => new Date(date).getTime() > Date.now();

export const when = (date: string) =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
