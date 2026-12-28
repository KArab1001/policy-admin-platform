"use client";
import { useEffect, useRef, useState } from "react";
import sheet from "./scene-parts.json";

const parts = sheet.parts as unknown as Record<string, number[]>;
/** One piece of the drawing, cut from the shared picture and put back where it belongs. */
function Part({ n }: { n: string }) {
  const [x, y, w, h, sx, sy] = parts[n];
  return <svg x={x} y={y} width={w} height={h} viewBox={`${sx} ${sy} ${w} ${h}`}><image href="/scene-parts.webp" width={sheet.width} height={sheet.height} /></svg>;
}
/** Moves its pieces around a joint, over and over, once their owner has arrived. */
const Loop = ({ a, s, at, wait, hide, children }: { a: string; s: number; at?: string; wait?: number; hide?: boolean; children: React.ReactNode }) =>
  <g className={hide ? "sc-loop sc-spark" : "sc-loop"} style={{ "--a": `sc-${a}`, "--s": `${s}s`, "--w": `${wait ?? 0}s`, transformOrigin: at } as React.CSSProperties}>{children}</g>;
const Person = ({ who, at, children }: { who: string; at: string; children: React.ReactNode }) =>
  <g className={`sc-${who}`}><g className="sc-in"><g className="sc-step" style={{ transformOrigin: at }}>{children}</g></g></g>;

/** The van parks, everyone walks on, and then they get to work. It stops when it's off screen, paused, or motion is turned off. */
export function Scene() {
  const ref = useRef<HTMLElement>(null), [stopped, stop] = useState(false), [away, setAway] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setAway(!e.isIntersecting));
    o.observe(ref.current!);
    return () => o.disconnect();
  }, []);
  return (
    <figure ref={ref} className={stopped || away ? "scene paused" : "scene"}>
      <svg viewBox="0 0 1740 810" role="img" aria-label="A shop owner waves from her counter. A builder hammers a nail and a chef whisks on one side. A courier tosses a parcel beside a delivery van on the other.">
        <g className="sc-set"><Loop a="sway" s={5} at="555px 0px"><Part n="lampL" /></Loop><Loop a="sway" s={5.8} at="1095px 0px" wait={0.6}><Part n="lampR" /></Loop><Part n="shelves" /><Part n="ladder" /><Part n="kerb" /></g>
        <g className="sc-van"><g className="sc-in"><g className="sc-stop" style={{ transformOrigin: "1636px 780px" }}><Loop a="idle" s={0.5}><Part n="van" /></Loop></g>
          <g className="sc-wheel" style={{ transformOrigin: "1390px 724px" }}><Part n="wheelL" /></g><g className="sc-wheel" style={{ transformOrigin: "1636px 724px" }}><Part n="wheelR" /></g></g></g>
        <Person who="owner" at="840px 810px"><Loop a="wave" s={4.2} at="634px 530px"><Part n="ownerWave" /></Loop><Part n="owner" /><Loop a="nod" s={4.2} at="840px 400px"><Part n="ownerHead" /></Loop><Loop a="idle" s={3}><Part n="ownerBoard" /></Loop></Person>
        <Part n="counter" /><g className="sc-set"><Loop a="sway" s={4} at="1085px 610px"><Part n="flowers" /></Loop></g><Part n="vase" />
        <Person who="builder" at="260px 810px"><Part n="builder" /><Loop a="nod" s={1.3} at="261px 460px"><Part n="builderHead" /></Loop><Loop a="hammer" s={1.3} at="168px 528px"><Part n="hammerArm" /></Loop></Person>
        <g className="sc-builder"><Loop a="nail" s={1.3}><Part n="nail" /></Loop><Loop a="hit" s={1.3} hide><path d="M2 640l-26-16M-4 664h-28M62 640l24-18M68 664h26" stroke="#ff7a2f" strokeWidth="7" strokeLinecap="round" fill="none" /></Loop></g><Part n="bench" />
        <Person who="chef" at="460px 810px"><Part n="chef" /><Loop a="nod" s={2.4} at="474px 590px"><Part n="chefHead" /></Loop><Loop a="whisk" s={0.7}><Part n="whisk" /></Loop><Part n="bowl" /></Person>
        <Person who="courier" at="1320px 810px"><Part n="courier" /><Loop a="watch" s={2.6} at="1321px 515px"><Part n="courierHead" /></Loop><Loop a="toss" s={2.6} at="1320px 666px"><Part n="parcel" /></Loop><Loop a="hands" s={2.6}><Part n="hands" /></Loop></Person>
      </svg>
      <button type="button" onClick={() => stop(!stopped)}>{stopped ? "Play" : "Pause"}</button>
    </figure>
  );
}
