import { IntroLogin } from "@/components/intro/IntroLogin";
import { Shell } from "@/components/Shell";

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Shell>{children}</Shell>
      <IntroLogin />
    </>
  );
}
