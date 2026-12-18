import { lazy, useRef, useState } from 'react';
import { Grid3x3, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { colorById, productById } from '../../data/products.js';
import { DEFAULT_DIMS, roofTypeById } from '../../data/roofTypes.js';
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery.js';
import { FIRST_LOOK, useRoofStore } from '../../store/useRoofStore.js';
import { SceneFrame } from '../../three/SceneFrame.jsx';
import { hasWebGL } from '../../utils/webgl.js';
import { HouseDrawing } from '../ui/HouseDrawing.jsx';
import { IconButton } from '../ui/controls.jsx';

const RoofScene = lazy(() => import('../../three/RoofScene.jsx').then((m) => ({ default: m.RoofScene })));

/** Panggung 3D rumah yang mengikuti pilihan pengguna, lengkap dengan tombol kameranya. */
export function RoofStage({ className = '', fit = 1, shift = [0, 0] }) {
  const { type, dims, productId, colorId } = useRoofStore(useShallow((s) => ({ type: s.roofType, dims: s.dims, productId: s.productId, colorId: s.colorId })));
  const [grid, setGrid] = useState(true);
  const rig = useRef(null);
  const reduced = useReducedMotion();
  const product = productById(productId);
  const color = colorById(product, colorId);
  const shape = roofTypeById(type).name.toLowerCase();
  const wide = useMediaQuery('(min-width: 64rem)');
  // foto dari panggung yang sama dalam keadaan awal; hanya cocok selama belum ada yang diganti
  const untouched = wide && type === 'gable' && dims === DEFAULT_DIMS && productId === FIRST_LOOK.productId && colorId === FIRST_LOOK.colorId;

  return (
    <div className={`stage-sky relative overflow-hidden ${className}`}>
      <SceneFrame
        className="h-full w-full"
        camera={{ fov: 26 }}
        urutan={3}
        poster={
          untouched && (
            <img
              src={`${import.meta.env.BASE_URL}gambar/rumah.webp`}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute top-0 h-full w-auto max-w-none -translate-x-1/2"
              style={{ left: `${(0.5 - shift[0]) * 100}%` }}
            />
          )
        }
        fallback={
          <div className="grid h-full place-items-center p-8">
            <HouseDrawing type={type} dims={dims} color={color.swatch} title={`Gambar atap ${shape}`} className="max-h-full w-full max-w-xl" />
          </div>
        }
      >
        <RoofScene
          rigRef={rig}
          type={type}
          dims={dims}
          productId={productId}
          colorId={colorId}
          grid={grid}
          reduced={reduced}
          label={`Model 3D rumah dengan atap ${shape}, ${product.shortName} ${color.name}. Panah untuk memutar, plus dan minus untuk memperbesar.`}
          fit={fit}
          shift={shift}
        />
      </SceneFrame>
      {hasWebGL() && (
        <div
          className="absolute z-10 flex rounded-full bg-night/85 p-1 max-lg:top-4 max-lg:right-4 lg:top-20 lg:right-[max(var(--tepi),calc((100%-var(--isi))/2))]"
          role="toolbar"
          aria-label="Kendali tampilan 3D"
        >
          <IconButton label="Perkecil" onClick={() => rig.current?.zoomBy(1 / 1.25)}>
            <ZoomOut size="1.25rem" />
          </IconButton>
          <IconButton label="Perbesar" onClick={() => rig.current?.zoomBy(1.25)}>
            <ZoomIn size="1.25rem" />
          </IconButton>
          <IconButton label="Kembalikan kamera" onClick={() => rig.current?.reset()}>
            <RotateCcw size="1.1875rem" />
          </IconButton>
          <IconButton label="Tampilkan petak lantai" pressed={grid} onClick={() => setGrid((v) => !v)}>
            <Grid3x3 size="1.1875rem" />
          </IconButton>
        </div>
      )}
    </div>
  );
}
