import { cn } from "@/lib/utils";
import Spinner from "./spinner";

interface LoadingTextProps {
  children?: React.ReactNode;
  className?: string;
  size?: number;
}

/** Spinner followed by a message, e.g. "Loading member..." */
export function LoadingText({ children = "Loading...", className, size = 18 }: LoadingTextProps) {
  return (
    <div role="status" className={cn("inline-flex items-center justify-center gap-2", className)}>
      <Spinner size={size} className="shrink-0" />
      <span>{children}</span>
    </div>
  );
}
