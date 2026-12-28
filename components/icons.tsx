const PATHS = {
  property: "M4 9.5 12 4l8 5.5V20H4zM9.5 20v-6h5v6",
  liability: "M12 3.5 19.5 6v6c0 4.4-3.2 7.4-7.5 8.8C7.700 19.400 4.500 16.400 4.500 12V6zM9 12l2.200 2.200L15.200 10",
  auto: "M2.500 6h11v10h-11zM13.500 9.500h4.300l3.200 3.500v3h-7.500M7 18.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4M17 18.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4",
  workers: "M3.500 17.500h17M5 17.500V14a7 7 0 0 1 14 0v3.500M9.500 12V7.500h5V12",
  broker: "M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M16 5a3.300 3.300 0 0 1 0 6.200M18 14.500c2.200.8 3.500 2.800 3.500 5.500",
  claim: "M6 3.500h8.500L19 8v12.500H6zM14 3.500V8.500h5M9 12.500h7M9 16h5",
  date: "M4 6h16v14H4zM4 10.500h16M8 3.500V7M16 3.500V7",
  proof: "M12 3.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11M8.500 13.500 7.500 21l4.500-2.500L16.500 21l-1-7.500",
  cyber: "M5 10.500h14V20H5zM8 10.500V8a4 4 0 0 1 8 0v2.500M12 14v2.500",
};
export type IconName = keyof typeof PATHS;
export const Icon = ({ n }: { n: IconName }) => <span className="ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round"><path d={PATHS[n]} /></svg></span>;
