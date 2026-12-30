/** Fills the screen while a page or the session is loading. */
export default function PageLoader() {
  return (
    <div role="status" aria-label="Loading" className="h-screen flex items-center justify-center">
      <div className="flex space-x-2">
        <div className="w-6 h-6 rounded-full bg-primary animate-[moveRight_1s_infinite_0ms] relative" />
        <div className="w-6 h-6 rounded-full bg-primary/40 animate-[moveLeft_1s_infinite_0ms] relative" />
      </div>
    </div>
  );
}
