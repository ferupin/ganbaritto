import { siGithub } from "simple-icons";

/** Ícone do GitHub (Simple Icons, CC0). O lucide-react não traz mais ícones de marcas. */
export function GithubIcon({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg
      role="img"
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      className={className}
    >
      <path d={siGithub.path} />
    </svg>
  );
}
