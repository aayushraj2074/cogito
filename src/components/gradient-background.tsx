"use client";

export function GradientBackground() {
  return (
    <div className="fixed top-0 left-0 w-full h-full -z-10 overflow-hidden">
      <div className="absolute top-0 right-0 w-[80vw] h-[80vh] bg-gradient-to-bl from-primary/20 via-accent/20 to-transparent blur-3xl -translate-y-1/2 translate-x-1/2 rounded-full" />
    </div>
  );
}
