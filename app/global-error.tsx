"use client";
import "./globals.css";
export default function Broken() {
  return <html lang="en"><body><main className="sheet lost"><h1>That didn't load</h1><p>Something went wrong on our side.</p><div className="acts left"><button className="btn" onClick={() => location.reload()}>Reload</button><a className="btn line" href="/">Home</a></div></main></body></html>;
}
