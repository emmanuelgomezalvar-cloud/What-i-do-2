import { useAvatarUrl } from "@/hooks/use-avatar";

export function Avatar({ src, name, large }: { src: string | null | undefined; name: string; large?: boolean }) {
  const url = useAvatarUrl(src);
  const cls = `avatar${large ? " avatar-lg" : ""}`;
  if (url) return <img className={cls} src={url} alt="" referrerPolicy="no-referrer" />;
  return <span className={cls} aria-hidden="true">{(name.trim()[0] || "?").toUpperCase()}</span>;
}
