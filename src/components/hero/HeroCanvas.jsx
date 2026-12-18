import { HeroStage } from '../../three/HeroStage.jsx';
import { SceneFrame } from '../../three/SceneFrame.jsx';
import { useRoofStore } from '../../store/useRoofStore.js';

/** Dipisah supaya three.js baru dimuat setelah halaman pembuka tampil. */
export default function HeroCanvas(props) {
  const productId = useRoofStore((s) => s.productId);
  const colorId = useRoofStore((s) => s.colorId);
  return (
    <SceneFrame className="h-full w-full" shadows={false} urutan={1} loader={false}>
      <HeroStage productId={productId} colorId={colorId} {...props} />
    </SceneFrame>
  );
}
