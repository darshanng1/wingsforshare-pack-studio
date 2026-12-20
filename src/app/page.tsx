import { MotionProvider } from "@/components/site/MotionProvider";
import { PackagingSite } from "@/components/pack/PackagingSite";

export default function Home() {
  return (
    <MotionProvider>
      <PackagingSite />
    </MotionProvider>
  );
}
