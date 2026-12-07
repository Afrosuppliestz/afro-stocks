function formatBuildTime(iso) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function VersionFooter() {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  const shortSha = sha ? sha.slice(0, 7) : null;
  const builtAt = formatBuildTime(process.env.NEXT_PUBLIC_BUILD_TIME);

  if (!shortSha && !builtAt) return null;

  return (
    <p className="mt-6 text-center font-mono text-[10px] tracking-wider text-faint">
      {shortSha ? `v.${shortSha}` : null}
      {shortSha && builtAt ? " · " : null}
      {builtAt}
    </p>
  );
}
