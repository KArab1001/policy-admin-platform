const L: [number, number, string][] = [[8487352, 30, "uhd_2560_1440"], [8487351, 30, "hd_1920_1080"], [8487988, 30, "hd_1920_1080"], [7818021, 24, "hd_1920_1080"], [6604987, 25, "hd_1920_1080"], [5399934, 25, "hd_1920_1080"], [5404713, 25, "hd_1920_1080"], [9057499, 25, "hd_1920_1080"], [9057502, 25, "hd_1920_1080"], [7362617, 24, "hd_1920_1080"], [7362627, 24, "hd_1920_1080"]];
/** Temporary contact sheet: clip frames at set times. */
export default function Page() {
  return <main style={{ display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 4 }}>{L.flatMap(([id, r, s]) => [0.5, 2, 3.5, 5, 6.5, 7.8].map((t) => <video key={`${id}${t}`} muted preload="auto" style={{ width: "100%", aspectRatio: "16/9", background: "#ccc" }} src={`https://videos.pexels.com/video-files/${id}/${id}-${s}_${r}fps.mp4#t=${t}`} />))}</main>;
}
