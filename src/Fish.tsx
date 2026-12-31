import { useLayoutEffect, useRef, useState } from "react";
import { buildMonkScene } from "./monkScene";
import type { Motion } from "./monkMotion";

/** A transparent, demand-rendered stage. No renderer or animation loop in the settings window. */
export function Fish({ motion }: { motion: Motion }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    stage = useRef<ReturnType<typeof buildMonkScene> | null>(null),
    latest = useRef(motion);
  latest.current = motion;
  const [lost, setLost] = useState(false);
  useLayoutEffect(() => {
    const c = canvas.current!;
    let ro: ResizeObserver | undefined;
    const start = () => {
      try {
        stage.current = buildMonkScene(c);
        const size = () => stage.current?.resize(c.clientWidth, c.clientHeight);
        size();
        stage.current.pose(latest.current);
        ro = new ResizeObserver(size);
        ro.observe(c);
        setLost(false);
      } catch {
        stage.current?.dispose();
        stage.current = null;
        setLost(true);
      }
    };
    const stop = () => {
      ro?.disconnect();
      stage.current?.dispose();
      stage.current = null;
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      stop();
      setLost(true);
    };
    c.addEventListener("webglcontextlost", onLost);
    c.addEventListener("webglcontextrestored", start);
    start();
    return () => {
      c.removeEventListener("webglcontextlost", onLost);
      c.removeEventListener("webglcontextrestored", start);
      stop();
    };
  }, []);
  useLayoutEffect(() => {
    stage.current?.pose(motion);
  }, [motion]);
  return (
    <>
      <canvas
        className="fish-art monk-stage"
        ref={canvas}
        aria-hidden="true"
        data-render={lost ? "fallback" : "3d"}
        data-draw={motion.draw.toFixed(4)}
        data-impact={motion.impact.toFixed(4)}
      />
      {lost && (
        <span className="monk-fallback">
          木鱼
          <br />
          <small>轻点敲击 · 3D 不可用</small>
        </span>
      )}
    </>
  );
}
