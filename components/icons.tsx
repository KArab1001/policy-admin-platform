const PATHS = {
  property: "M4 9.5 12 4l8 5.5V20H4zM9.5 20v-6h5v6",
  liability: "M12 3.5 19.5 6v6c0 4.4-3.2 7.4-7.5 8.8C7.700 19.400 4.500 16.400 4.500 12V6zM9 12l2.200 2.200L15.200 10",
  auto: "M2.500 6h11v10h-11zM13.500 9.500h4.300l3.200 3.500v3h-7.500M7 18.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4M17 18.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4",
  workers: "M3.500 17.500h17M5 17.500V14a7 7 0 0 1 14 0v3.500M9.500 12V7.500h5V12",
  cyber: "M5 10.500h14V20H5zM8 10.500V8a4 4 0 0 1 8 0v2.500M12 14v2.500",
};
export type IconName = keyof typeof PATHS;
export const Icon = ({ n }: { n: IconName }) => <span className="ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d={PATHS[n]} /></svg></span>;
