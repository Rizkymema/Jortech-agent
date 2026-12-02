import { StudioTabs } from "./studio-tabs";

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <StudioTabs />
      {children}
    </>
  );
}
