import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  AlignCenter,
  Box,
  Camera,
  CheckCircle2,
  Download,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  Package,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Ruler,
  Send,
  Sparkles,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { UniversalDropzone } from './UniversalDropzone';
import { CadDimensionSpec, InquiryRecord, ParametricAlgorithmKey } from '../types/cms';
import { submitInquiry } from '../lib/api';
import {
  analyzeArtworkImage,
  ARTWORK_PRESETS,
  BASE_COLOR_PRESETS,
  CameraPresetId,
  CanvasBackdropId,
  createKraftBumpCanvas,
  EmbossMode,
  FINISH_PRESETS,
  InsertTrayType,
  InteriorLiningId,
  MockupArtworkPresetId,
  MockupBaseColorId,
  MockupFinishId,
  renderInteriorLiningCanvas,
  renderPackagingTextureCanvas,
  renderSpecialtyPbrMaps,
  SpecialtyFinishConfig,
  SpecialtyPbrCanvasSet,
  SpotFoilType,
  StudioEnvironmentId,
  TextureFitMode,
} from '../utils/mockupTexture';
import {
  BOX_3D_MODELS,
  Box3DModelKey,
  Packaging3DMeshes,
  SpecialtyPbrTextureSet,
} from './Packaging3DMeshes';
import { renderPdfFirstPageToDataUrl } from '../utils/pdfArtwork';

export interface Sample3DDesignPayload {
  modelKey: Box3DModelKey;
  modelLabel: string;
  finish: MockupFinishId;
  finishLabel: string;
  baseColor: MockupBaseColorId;
  baseColorLabel: string;
  artworkPreset: MockupArtworkPresetId;
  artworkScale: number;
  offsetX: number;
  offsetY: number;
  uploadedFile: File | null;
  snapshotDataUrl: string;
}

interface Packaging3DStudioProps {
  algorithm: ParametricAlgorithmKey;
  templateName: string;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  dimSpec: CadDimensionSpec;
  onChangeLength: (val: number) => void;
  onChangeWidth: (val: number) => void;
  onChangeHeight: (val: number) => void;
  onResetDefaults: () => void;
  dimensionsLabel: string;
  onRequestSampleWith3D: (payload: Sample3DDesignPayload) => void;
}

const CAMERA_PRESET_VECTORS: Record<
  CameraPresetId,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { label: 'Hero 3/4', pos: [3.5, 2.7, 4.35], target: [0, 0, 0] },
  front: { label: 'Front View', pos: [0, 0.15, 4.75], target: [0, 0, 0] },
  top: { label: 'Top-Down', pos: [0, 5.2, 0.08], target: [0, 0, 0] },
  macro: { label: 'Macro Finish', pos: [1.35, 0.88, 2.15], target: [0, 0.18, 0] },
};

const STUDIO_ENV_OPTIONS: {
  id: StudioEnvironmentId;
  label: string;
}[] = [
  { id: 'soft_studio', label: 'Soft Studio' },
  { id: 'boutique_warm', label: 'Boutique Warm' },
  { id: 'natural_daylight', label: 'Natural Daylight' },
];

const CANVAS_BACKDROP_OPTIONS: {
  id: CanvasBackdropId;
  label: string;
  tooltip: string;
  backdropClass: string;
  swatchStyle: string;
  exportBg: [string, string];
  isDark: boolean;
  shadowColor: string;
}[] = [
  {
    id: 'cyclorama',
    label: 'Studio Light Grey',
    tooltip: 'Studio Cyclorama (#F5F7FA → #E4E8EE)',
    backdropClass: 'bg-[radial-gradient(circle_at_50%_42%,#F5F7FA_0%,#E4E8EE_76%)]',
    swatchStyle: 'radial-gradient(circle at 35% 35%, #F5F7FA 0%, #D5DCE6 100%)',
    exportBg: ['#F5F7FA', '#E4E8EE'],
    isDark: false,
    shadowColor: '#1E293B',
  },
  {
    id: 'pure_white',
    label: 'Pure White',
    tooltip: 'Pure White (#FFFFFF) — Presentation Ready',
    backdropClass: 'bg-[#FFFFFF]',
    swatchStyle: '#FFFFFF',
    exportBg: ['#FFFFFF', '#FFFFFF'],
    isDark: false,
    shadowColor: '#1F2937',
  },
  {
    id: 'warm_paper',
    label: 'Warm Paper',
    tooltip: 'Warm Specialty Paper (#EFECE6)',
    backdropClass: 'bg-[radial-gradient(circle_at_50%_42%,#F6F4EF_0%,#EFECE6_74%)]',
    swatchStyle: '#EFECE6',
    exportBg: ['#F6F4EF', '#EFECE6'],
    isDark: false,
    shadowColor: '#2B2620',
  },
  {
    id: 'dark_studio',
    label: 'Dark Studio',
    tooltip: 'Dark Studio (#14171A) — Neon & Metallic Showcase',
    backdropClass: 'bg-[radial-gradient(circle_at_50%_42%,#242A30_0%,#14171A_76%)]',
    swatchStyle: '#14171A',
    exportBg: ['#242A30', '#14171A'],
    isDark: true,
    shadowColor: '#000000',
  },
];

const StudioLightingRig: React.FC<{
  studioEnv: StudioEnvironmentId;
  isDarkBackdrop: boolean;
}> = ({ studioEnv, isDarkBackdrop }) => {
  if (studioEnv === 'boutique_warm') {
    return (
      <>
        <hemisphereLight
          intensity={isDarkBackdrop ? 0.38 : 0.56}
          color="#FFE7BE"
          groundColor={isDarkBackdrop ? '#120E0A' : '#DFD3C3'}
        />
        <directionalLight
          position={[4.2, 6.8, 4.2]}
          intensity={isDarkBackdrop ? 1.75 : 1.58}
          color="#FFF0D4"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
        />
        <spotLight
          position={[-4.2, 4.5, 2.6]}
          intensity={1.25}
          angle={0.46}
          penumbra={0.75}
          color="#FFD07B"
        />
        {/* Crisp edge separation rim & warm back kicker */}
        <directionalLight position={[-4.0, 3.6, -4.8]} intensity={0.95} color="#FFF3DC" />
        <directionalLight position={[3.6, 2.6, -4.6]} intensity={0.62} color="#F3D59B" />
        <Environment resolution={512} frames={1}>
          <Lightformer
            form="rect"
            intensity={1.8}
            color="#FFE6B8"
            position={[-2.2, 6.2, -2.5]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[7, 3.5, 1]}
          />
          <Lightformer
            form="rect"
            intensity={2.45}
            color="#FFD588"
            position={[5.8, 3.0, 2.5]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[6, 5, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.75}
            color="#F5DFBA"
            position={[-5.8, 2.4, 2.8]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[6, 4, 1]}
          />
          <Lightformer form="ring" intensity={1.8} color="#FFF1D0" position={[0, 2, -6]} scale={[5, 5, 1]} />
        </Environment>
      </>
    );
  }

  if (studioEnv === 'natural_daylight') {
    return (
      <>
        <hemisphereLight
          intensity={isDarkBackdrop ? 0.68 : 0.72}
          color="#F4F9FF"
          groundColor={isDarkBackdrop ? '#202528' : '#D5E0EB'}
        />
        <directionalLight
          position={[4.8, 7.0, 4.6]}
          intensity={isDarkBackdrop ? 1.85 : 1.65}
          color="#FFFFFF"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
        />
        <spotLight
          position={[-5.0, 4.2, 3.0]}
          intensity={0.98}
          angle={0.55}
          penumbra={0.85}
          color="#EAF4FF"
        />
        <directionalLight position={[-4.0, 3.6, -4.8]} intensity={0.95} color="#EAF3FF" />
        <directionalLight position={[3.6, 2.6, -4.6]} intensity={0.62} color="#F7FBFF" />
        <Environment resolution={512} frames={1}>
          <Lightformer
            form="rect"
            intensity={1.75}
            color="#FFFFFF"
            position={[-2.4, 6.4, -2.6]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[8, 4, 1]}
          />
          <Lightformer
            form="rect"
            intensity={2.15}
            color="#EAF4FF"
            position={[-6, 2.8, 3]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[8, 6, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.95}
            color="#FFFDF8"
            position={[6, 2.8, 2.5]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[7, 5, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.05}
            color="#F5F7FA"
            position={[0, -3.5, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[12, 12, 1]}
          />
        </Environment>
      </>
    );
  }

  // Soft Studio (Default)
  return (
    <>
      <hemisphereLight
        intensity={isDarkBackdrop ? 0.48 : 0.62}
        color="#FFFFFF"
        groundColor={isDarkBackdrop ? '#14171A' : '#CBD5E1'}
      />
      <directionalLight
        position={[4.5, 6.5, 4.5]}
        intensity={isDarkBackdrop ? 1.55 : 1.48}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
      />
      <spotLight
        position={[-4.5, 3.8, -3.2]}
        intensity={isDarkBackdrop ? 0.85 : 0.95}
        angle={0.5}
        penumbra={0.8}
        color="#F3D899"
      />
      {/* Cool-white back-left rim & subtle back-right kicker define matte black and pure white silhouettes */}
      <directionalLight position={[-4.0, 3.6, -4.8]} intensity={0.95} color="#EAF3FF" />
      <directionalLight position={[3.6, 2.6, -4.6]} intensity={0.62} color="#FFEBD0" />
      <Environment resolution={512} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.55}
          color="#FFFFFF"
          position={[-2.4, 6.4, -2.8]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[7, 3.5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.1}
          color="#E8F0F8"
          position={[-6, 2.5, 3]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[7, 5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.3}
          color="#F7DF9E"
          position={[6, 2.8, 2.5]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[6, 5, 1]}
        />
        <Lightformer
          form="ring"
          intensity={1.5}
          color="#FFF6DF"
          position={[0, 2, -6]}
          scale={[5, 5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#F5F2EB"
          position={[0, -3.5, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[12, 12, 1]}
        />
      </Environment>
    </>
  );
};

interface CameraRigControllerProps {
  cameraPreset: CameraPresetId;
  cameraPresetTick: number;
  autoRotate: boolean;
  captureRef: React.MutableRefObject<
    ((bgMode: 'studio' | 'transparent', specLabel: string, bgColors: [string, string]) => string) | null
  >;
}

const CameraRigController: React.FC<CameraRigControllerProps> = ({
  cameraPreset,
  cameraPresetTick,
  autoRotate,
  captureRef,
}) => {
  const { camera, gl, scene } = useThree();
  const controlsRef = useRef<React.ComponentRef<typeof OrbitControls> | null>(null);
  const goalPos = useRef(new THREE.Vector3(...CAMERA_PRESET_VECTORS.hero.pos));
  const goalTarget = useRef(new THREE.Vector3(...CAMERA_PRESET_VECTORS.hero.target));
  const transitioning = useRef(false);

  useEffect(() => {
    if (cameraPresetTick === 0) return;
    const spec = CAMERA_PRESET_VECTORS[cameraPreset] || CAMERA_PRESET_VECTORS.hero;
    goalPos.current.set(...spec.pos);
    goalTarget.current.set(...spec.target);
    transitioning.current = true;
  }, [cameraPreset, cameraPresetTick]);

  useFrame((_, delta) => {
    if (!transitioning.current || !controlsRef.current) return;
    const alpha = Math.min(1, delta * 7.5);
    camera.position.lerp(goalPos.current, alpha);
    controlsRef.current.target.lerp(goalTarget.current, alpha);
    controlsRef.current.update();
    if (
      camera.position.distanceTo(goalPos.current) < 0.025 &&
      controlsRef.current.target.distanceTo(goalTarget.current) < 0.025
    ) {
      camera.position.copy(goalPos.current);
      controlsRef.current.target.copy(goalTarget.current);
      controlsRef.current.update();
      transitioning.current = false;
    }
  });

  useEffect(() => {
    captureRef.current = (
      bgMode: 'studio' | 'transparent',
      specLabel: string,
      bgColors: [string, string]
    ) => {
      const prevSize = new THREE.Vector2();
      gl.getSize(prevSize);
      const prevDpr = gl.getPixelRatio();
      const perspCam = camera as THREE.PerspectiveCamera;
      const prevAspect = perspCam.aspect || 1;
      const prevClearAlpha = gl.getClearAlpha();

      const W = 2048;
      const H = 1536;
      try {
        gl.setPixelRatio(1);
        gl.setSize(W, H, false);
        if (perspCam.isPerspectiveCamera) {
          perspCam.aspect = W / H;
          perspCam.updateProjectionMatrix();
        }
        gl.setClearColor(0x000000, 0);
        gl.clear();
        gl.render(scene, camera);

        if (bgMode === 'transparent') {
          return gl.domElement.toDataURL('image/png');
        }

        const out = document.createElement('canvas');
        out.width = W;
        out.height = H;
        const ctx = out.getContext('2d');
        if (!ctx) return gl.domElement.toDataURL('image/png');

        const rad = ctx.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.48, W * 0.72);
        rad.addColorStop(0, bgColors[0]);
        rad.addColorStop(1, bgColors[1]);
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, W, H);
        ctx.drawImage(gl.domElement, 0, 0, W, H);

        // Clean proofing spec footer strip
        ctx.fillStyle = 'rgba(11, 16, 14, 0.78)';
        ctx.fillRect(0, H - 72, W, 72);
        ctx.strokeStyle = 'rgba(197, 160, 89, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, H - 72);
        ctx.lineTo(W, H - 72);
        ctx.stroke();

        ctx.fillStyle = '#DFC27C';
        ctx.font = 'bold 22px Inter, Arial, sans-serif';
        ctx.fillText('MARIJUANA PACKAGING MASTER · 2K COMMERCIAL PROOF', 48, H - 28);
        ctx.fillStyle = '#E6E2D8';
        ctx.textAlign = 'right';
        ctx.font = '18px monospace';
        ctx.fillText(specLabel, W - 48, H - 29);

        return out.toDataURL('image/png');
      } finally {
        gl.setPixelRatio(prevDpr);
        gl.setSize(prevSize.x, prevSize.y, false);
        if (perspCam.isPerspectiveCamera) {
          perspCam.aspect = prevAspect;
          perspCam.updateProjectionMatrix();
        }
        gl.setClearAlpha(prevClearAlpha);
        gl.render(scene, camera);
      }
    };
    return () => {
      captureRef.current = null;
    };
  }, [gl, scene, camera, captureRef]);

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      autoRotate={autoRotate}
      autoRotateSpeed={2.0}
      minDistance={1.5}
      maxDistance={10}
      onStart={() => {
        transitioning.current = false;
      }}
    />
  );
};

class WebGLErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full min-h-[680px] flex-col items-center justify-center rounded-xl border border-[#C5A059]/30 bg-[#0D1412] p-6 text-center">
          <Box className="h-10 w-10 text-[#C5A059]" />
          <div className="mt-3 text-sm font-bold text-white">
            WebGL 3D Viewport Unavailable in Current Browser
          </div>
          <p className="mt-1 max-w-md text-xs text-zinc-400">
            Hardware-accelerated 3D preview could not initialize on this device. You can still
            configure finishes, upload your artwork, and submit a custom sample request below.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

function mapAlgorithmTo3DModel(alg: ParametricAlgorithmKey): Box3DModelKey {
  if (alg === 'rigid_lid_base') return 'rigid_lid_base';
  if (alg === 'paper_tube') return 'paper_tube';
  if (alg === 'drawer_slide') return 'drawer_slide';
  return 'folding_tuck_end';
}

const Packaging3DStudio: React.FC<Packaging3DStudioProps> = ({
  algorithm,
  templateName,
  lengthMm,
  widthMm,
  heightMm,
  dimSpec,
  onChangeLength,
  onChangeWidth,
  onChangeHeight,
  onResetDefaults,
  dimensionsLabel,
  onRequestSampleWith3D,
}) => {
  const [modelKey, setModelKey] = useState<Box3DModelKey>(() => mapAlgorithmTo3DModel(algorithm));
  const [baseColorId, setBaseColorId] = useState<MockupBaseColorId>('emerald');
  const [finishId, setFinishId] = useState<MockupFinishId>('gold_foil');
  const [artworkPresetId, setArtworkPresetId] =
    useState<MockupArtworkPresetId>('emerald-gold-reserve');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedDataUrl, setUploadedDataUrl] = useState<string>('');
  const [artworkScale, setArtworkScale] = useState<number>(1.0);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [assemblyProgress, setAssemblyProgress] = useState<number>(100);
  const [isPlayingSequence, setIsPlayingSequence] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isParsingPdf, setIsParsingPdf] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [textureMode, setTextureMode] = useState<TextureFitMode>('full_wrap');
  const [autoModeReason, setAutoModeReason] = useState<string | null>(null);
  const [preflightInfo, setPreflightInfo] = useState<string | null>(null);
  const [textureTick, setTextureTick] = useState<number>(0);

  // Commercial Proofing Studio states
  const [spotFoil, setSpotFoil] = useState<SpotFoilType>('gold');
  const [spotUv, setSpotUv] = useState<boolean>(true);
  const [embossMode, setEmbossMode] = useState<EmbossMode>('emboss');
  const [autoDetectHighlights, setAutoDetectHighlights] = useState<boolean>(true);
  const [maskDataUrl, setMaskDataUrl] = useState<string>('');
  const [maskFileName, setMaskFileName] = useState<string>('');
  const [maskTick, setMaskTick] = useState<number>(0);

  const [interiorLining, setInteriorLining] = useState<InteriorLiningId>('white_sbs');
  const [insertTray, setInsertTray] = useState<InsertTrayType>('eva_preroll');
  const [studioEnv, setStudioEnv] = useState<StudioEnvironmentId>('soft_studio');
  const [canvasBackdrop, setCanvasBackdrop] = useState<CanvasBackdropId>('cyclorama');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('hero');
  const [cameraPresetTick, setCameraPresetTick] = useState<number>(0);

  // 2K Render Export & Lead-Capture Modal state
  const [exportModalOpen, setExportModalOpen] = useState<boolean>(false);
  const [exportBgMode, setExportBgMode] = useState<'studio' | 'transparent'>('studio');
  const [exportPreviewUrl, setExportPreviewUrl] = useState<string>('');
  const [exportEmail, setExportEmail] = useState<string>('');
  const [exportWhatsapp, setExportWhatsapp] = useState<string>('');
  const [exportCompany, setExportCompany] = useState<string>('');
  const [exportSubmitting, setExportSubmitting] = useState<boolean>(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccessRecord, setExportSuccessRecord] = useState<InquiryRecord | null>(null);

  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const artworkImgRef = useRef<HTMLImageElement | null>(null);
  const maskImgRef = useRef<HTMLImageElement | null>(null);
  const frontCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const topCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sideCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const interiorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const frontPbrCanvasesRef = useRef<SpecialtyPbrCanvasSet | undefined>(undefined);
  const topPbrCanvasesRef = useRef<SpecialtyPbrCanvasSet | undefined>(undefined);
  const sidePbrCanvasesRef = useRef<SpecialtyPbrCanvasSet | undefined>(undefined);
  const capture2KRenderRef = useRef<
    ((bgMode: 'studio' | 'transparent', specLabel: string, bgColors: [string, string]) => string) | null
  >(null);

  useEffect(() => {
    setModelKey(mapAlgorithmTo3DModel(algorithm));
  }, [algorithm]);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  const progressLatestRef = useRef<number>(assemblyProgress);
  progressLatestRef.current = assemblyProgress;

  useEffect(() => {
    if (!isPlayingSequence) return;
    let rafId = 0;
    const startPct = progressLatestRef.current >= 99 ? 0 : progressLatestRef.current;
    const totalDurationMs = Math.max(400, ((100 - startPct) / 100) * 6500);
    const t0 = performance.now();

    const tick = (now: number) => {
      const ratio = Math.min(1, (now - t0) / totalDurationMs);
      const next = startPct + (100 - startPct) * ratio;
      setAssemblyProgress(next);
      if (ratio < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setAssemblyProgress(100);
        setIsPlayingSequence(false);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlayingSequence]);

  const activeModel = useMemo(
    () => BOX_3D_MODELS.find((m) => m.id === modelKey) || BOX_3D_MODELS[0],
    [modelKey]
  );
  const activeBaseColor = useMemo(
    () => BASE_COLOR_PRESETS.find((c) => c.id === baseColorId) || BASE_COLOR_PRESETS[0],
    [baseColorId]
  );
  const activeFinish = useMemo(
    () => FINISH_PRESETS.find((f) => f.id === finishId) || FINISH_PRESETS[0],
    [finishId]
  );
  const isRadialModel = modelKey === 'paper_tube' || modelKey === 'specialty_hex_box';

  // Resolve active image URL (uploaded file OR built-in preset)
  const activeArtworkUrl = useMemo(() => {
    if (artworkPresetId === 'custom' && uploadedDataUrl) {
      return uploadedDataUrl;
    }
    if (artworkPresetId === 'none') return '';
    return (
      ARTWORK_PRESETS.find((p) => p.id === artworkPresetId)?.dataUrl ||
      ARTWORK_PRESETS[0].dataUrl
    );
  }, [artworkPresetId, uploadedDataUrl]);

  // Load Image into offscreen ref + run Pre-Flight Validation & Smart Mode Auto-Detection
  useEffect(() => {
    if (!activeArtworkUrl) {
      artworkImgRef.current = null;
      setPreflightInfo(null);
      setAutoModeReason(null);
      setTextureTick((n) => n + 1);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      if (!img.naturalWidth || !img.naturalHeight) {
        artworkImgRef.current = null;
        setUploadError('Uploaded artwork has empty or unreadable dimensions.');
        setTextureTick((n) => n + 1);
        return;
      }
      artworkImgRef.current = img;
      if (artworkPresetId === 'custom') {
        const analysis = analyzeArtworkImage(img, uploadedFile?.name);
        setTextureMode(analysis.recommendedMode);
        setAutoModeReason(analysis.reason);
        setPreflightInfo(
          `${analysis.width}×${analysis.height} px · ${
            analysis.hasTransparency ? 'Alpha filled w/ cardstock · ' : ''
          }sRGB · 16× Anisotropy`
        );
      } else {
        setAutoModeReason(null);
        setPreflightInfo(null);
      }
      setTextureTick((n) => n + 1);
    };
    img.onerror = () => {
      if (cancelled) return;
      artworkImgRef.current = null;
      if (artworkPresetId === 'custom') {
        setUploadError('Unable to decode uploaded image into 3D texture.');
      }
      setTextureTick((n) => n + 1);
    };
    img.src = activeArtworkUrl;
    return () => {
      cancelled = true;
    };
  }, [activeArtworkUrl, artworkPresetId, uploadedFile]);

  const { frontAspect, topAspect, sideAspect } = useMemo(() => {
    const safeL = Math.max(15, lengthMm);
    const safeW = Math.max(12, widthMm);
    const safeH = Math.max(15, heightMm);
    if (modelKey === 'paper_tube') {
      return {
        frontAspect: (Math.PI * safeL) / safeH,
        topAspect: 1.0,
        sideAspect: (Math.PI * safeL) / safeH,
      };
    }
    if (modelKey === 'specialty_hex_box') {
      const sideW = safeL * 0.56;
      return {
        frontAspect: sideW / safeH,
        topAspect: 1.0,
        sideAspect: sideW / safeH,
      };
    }
    return {
      frontAspect: safeL / safeH,
      topAspect: safeL / safeW,
      sideAspect: safeW / safeH,
    };
  }, [modelKey, lengthMm, widthMm, heightMm]);

  useEffect(() => {
    if (!maskDataUrl) {
      maskImgRef.current = null;
      setMaskTick((n) => n + 1);
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      maskImgRef.current = img;
      setMaskTick((n) => n + 1);
    };
    img.src = maskDataUrl;
    return () => {
      cancelled = true;
    };
  }, [maskDataUrl]);

  const specialtyConfig: SpecialtyFinishConfig = useMemo(
    () => ({
      spotFoil,
      spotUv,
      embossMode,
      autoDetectHighlights,
    }),
    [spotFoil, spotUv, embossMode, autoDetectHighlights]
  );

  const buildCrispCanvasTexture = (
    canvas: HTMLCanvasElement,
    isLinearData = false
  ): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = isLinearData ? THREE.NoColorSpace : THREE.SRGBColorSpace;
    tex.anisotropy = 16;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  };

  const heroFrontTexture = useMemo(() => {
    const canvas = renderPackagingTextureCanvas({
      canvas: frontCanvasRef.current || undefined,
      baseColorHex: activeBaseColor.hex,
      finishId,
      artworkPresetId,
      textureMode,
      panelAspect: frontAspect,
      artworkImg: artworkImgRef.current,
      maskImg: maskImgRef.current,
      spotFoil,
      artworkScale,
      offsetX,
      offsetY,
      isCylinder: modelKey === 'paper_tube',
    });
    frontCanvasRef.current = canvas;
    return buildCrispCanvasTexture(canvas);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeBaseColor.hex,
    finishId,
    artworkPresetId,
    textureMode,
    frontAspect,
    spotFoil,
    artworkScale,
    offsetX,
    offsetY,
    modelKey,
    textureTick,
    maskTick,
  ]);

  const topLidTexture = useMemo(() => {
    const canvas = renderPackagingTextureCanvas({
      canvas: topCanvasRef.current || undefined,
      baseColorHex: activeBaseColor.hex,
      finishId,
      artworkPresetId,
      textureMode,
      panelAspect: topAspect,
      artworkImg: artworkImgRef.current,
      maskImg: maskImgRef.current,
      spotFoil,
      artworkScale,
      offsetX,
      offsetY,
      isCylinder: false,
    });
    topCanvasRef.current = canvas;
    return buildCrispCanvasTexture(canvas);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeBaseColor.hex,
    finishId,
    artworkPresetId,
    textureMode,
    topAspect,
    spotFoil,
    artworkScale,
    offsetX,
    offsetY,
    textureTick,
    maskTick,
  ]);

  const sideWrapTexture = useMemo(() => {
    if (textureMode === 'center_logo') return null;
    const canvas = renderPackagingTextureCanvas({
      canvas: sideCanvasRef.current || undefined,
      baseColorHex: activeBaseColor.hex,
      finishId,
      artworkPresetId,
      textureMode,
      panelAspect: sideAspect,
      artworkImg: artworkImgRef.current,
      maskImg: maskImgRef.current,
      spotFoil,
      artworkScale,
      offsetX,
      offsetY,
      isCylinder: false,
    });
    sideCanvasRef.current = canvas;
    return buildCrispCanvasTexture(canvas);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeBaseColor.hex,
    finishId,
    artworkPresetId,
    textureMode,
    sideAspect,
    spotFoil,
    artworkScale,
    offsetX,
    offsetY,
    textureTick,
    maskTick,
  ]);

  const interiorTexture = useMemo(() => {
    const canvas = renderInteriorLiningCanvas(
      interiorLining,
      interiorCanvasRef.current || undefined
    );
    interiorCanvasRef.current = canvas;
    return buildCrispCanvasTexture(canvas);
  }, [interiorLining]);

  const hasSpecialtyChannel = spotFoil !== 'none' || spotUv || embossMode !== 'none';

  const makeSpecialtySet = (
    sourceCanvas: HTMLCanvasElement | null,
    aspect: number,
    isCyl: boolean,
    cacheRef: React.MutableRefObject<SpecialtyPbrCanvasSet | undefined>
  ): SpecialtyPbrTextureSet | null => {
    if (!hasSpecialtyChannel || !sourceCanvas) return null;
    const maps = renderSpecialtyPbrMaps({
      sourceCanvas,
      config: specialtyConfig,
      maskImg: maskImgRef.current,
      textureMode,
      panelAspect: aspect,
      artworkScale,
      offsetX,
      offsetY,
      isCylinder: isCyl,
      isKraft: finishId === 'kraft',
      cached: cacheRef.current,
    });
    cacheRef.current = maps;
    return {
      metalnessMap: buildCrispCanvasTexture(maps.metalnessCanvas, true),
      roughnessMap: buildCrispCanvasTexture(maps.roughnessCanvas, true),
      clearcoatMap: buildCrispCanvasTexture(maps.clearcoatCanvas, true),
      bumpMap: buildCrispCanvasTexture(maps.bumpCanvas, true),
    };
  };

  const frontSpecialtyMaps = useMemo(
    () =>
      makeSpecialtySet(
        frontCanvasRef.current,
        frontAspect,
        modelKey === 'paper_tube',
        frontPbrCanvasesRef
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [heroFrontTexture, specialtyConfig, finishId, textureMode, frontAspect, artworkScale, offsetX, offsetY, maskTick]
  );

  const topSpecialtyMaps = useMemo(
    () => makeSpecialtySet(topCanvasRef.current, topAspect, false, topPbrCanvasesRef),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [topLidTexture, specialtyConfig, finishId, textureMode, topAspect, artworkScale, offsetX, offsetY, maskTick]
  );

  const sideSpecialtyMaps = useMemo(() => {
    if (textureMode === 'center_logo') return null;
    return makeSpecialtySet(sideCanvasRef.current, sideAspect, false, sidePbrCanvasesRef);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sideWrapTexture, specialtyConfig, finishId, textureMode, sideAspect, artworkScale, offsetX, offsetY, maskTick]);

  const kraftBumpTexture = useMemo(() => {
    const bumpCanvas = createKraftBumpCanvas();
    const tex = new THREE.CanvasTexture(bumpCanvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      heroFrontTexture.dispose();
    };
  }, [heroFrontTexture]);

  useEffect(() => {
    return () => {
      topLidTexture.dispose();
    };
  }, [topLidTexture]);

  useEffect(() => {
    return () => {
      if (sideWrapTexture) sideWrapTexture.dispose();
    };
  }, [sideWrapTexture]);

  useEffect(() => {
    return () => {
      interiorTexture.dispose();
    };
  }, [interiorTexture]);

  useEffect(() => {
    return () => {
      if (frontSpecialtyMaps) {
        frontSpecialtyMaps.metalnessMap.dispose();
        frontSpecialtyMaps.roughnessMap.dispose();
        frontSpecialtyMaps.clearcoatMap.dispose();
        frontSpecialtyMaps.bumpMap.dispose();
      }
    };
  }, [frontSpecialtyMaps]);

  useEffect(() => {
    return () => {
      if (topSpecialtyMaps) {
        topSpecialtyMaps.metalnessMap.dispose();
        topSpecialtyMaps.roughnessMap.dispose();
        topSpecialtyMaps.clearcoatMap.dispose();
        topSpecialtyMaps.bumpMap.dispose();
      }
    };
  }, [topSpecialtyMaps]);

  useEffect(() => {
    return () => {
      if (sideSpecialtyMaps) {
        sideSpecialtyMaps.metalnessMap.dispose();
        sideSpecialtyMaps.roughnessMap.dispose();
        sideSpecialtyMaps.clearcoatMap.dispose();
        sideSpecialtyMaps.bumpMap.dispose();
      }
    };
  }, [sideSpecialtyMaps]);

  useEffect(() => {
    return () => {
      kraftBumpTexture.dispose();
    };
  }, [kraftBumpTexture]);

  const handleArtworkFile = async (file: File) => {
    setUploadError(null);
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    const isRaster =
      /\.(png|jpg|jpeg|webp)$/i.test(file.name) || /^image\/(png|jpeg|webp)/.test(file.type);

    if (!isPdf && !isRaster) {
      setUploadError('Please upload a PNG, JPG, WEBP, or PDF artwork file.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setUploadError('Artwork file must be under 25 MB.');
      return;
    }

    if (isPdf) {
      setIsParsingPdf(true);
      try {
        const renderedDataUrl = await renderPdfFirstPageToDataUrl(file, 2.0);
        setUploadedFile(file);
        setUploadedDataUrl(renderedDataUrl);
        setArtworkPresetId('custom');
        setArtworkScale(1.0);
        setOffsetX(0);
        setOffsetY(0);
      } catch (err) {
        setUploadError(
          err instanceof Error
            ? `PDF render failed: ${err.message}`
            : 'Unable to parse PDF artwork in browser.'
        );
      } finally {
        setIsParsingPdf(false);
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUploadedFile(file);
        setUploadedDataUrl(reader.result);
        setArtworkPresetId('custom');
        setArtworkScale(1.0);
        setOffsetX(0);
        setOffsetY(0);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectPreset = (presetId: Exclude<MockupArtworkPresetId, 'custom'>) => {
    setArtworkPresetId(presetId);
    setTextureMode('full_wrap');
    setAutoModeReason(null);
    setPreflightInfo(null);
    const preset = ARTWORK_PRESETS.find((p) => p.id === presetId);
    if (preset && preset.id !== 'none') {
      setBaseColorId(preset.recommendedBaseColor);
      setFinishId(preset.recommendedFinish);
    }
  };

  const handleMaskUpload = (file: File) => {
    if (!/\.(png|jpg|jpeg|webp)$/i.test(file.name) && !/^image\/(png|jpeg|webp)/.test(file.type)) {
      setUploadError('Specialty finish mask must be a black-and-white PNG, JPG, or WEBP file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMaskDataUrl(reader.result);
        setMaskFileName(file.name);
        setAutoDetectHighlights(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const activeEnvSpec =
    STUDIO_ENV_OPTIONS.find((e) => e.id === studioEnv) || STUDIO_ENV_OPTIONS[0];
  const activeBackdropSpec =
    CANVAS_BACKDROP_OPTIONS.find((b) => b.id === canvasBackdrop) || CANVAS_BACKDROP_OPTIONS[0];

  const getProofSpecLabel = () => {
    const foilTag = spotFoil === 'none' ? 'No Spot Foil' : `Spot ${spotFoil} Foil`;
    const uvTag = spotUv ? 'Spot UV' : 'Matte Seal';
    const embTag = embossMode === 'none' ? 'Flat Print' : embossMode.toUpperCase();
    return `${activeModel.label} · ${dimensionsLabel} · ${foilTag} · ${uvTag} · ${embTag}`;
  };

  const handleOpenExportModal = () => {
    setExportError(null);
    setExportSuccessRecord(null);
    const dataUrl =
      capture2KRenderRef.current?.(
        exportBgMode,
        getProofSpecLabel(),
        activeBackdropSpec.exportBg
      ) || '';
    setExportPreviewUrl(dataUrl);
    setExportModalOpen(true);
  };

  const handleSwitchExportBg = (mode: 'studio' | 'transparent') => {
    setExportBgMode(mode);
    const dataUrl =
      capture2KRenderRef.current?.(mode, getProofSpecLabel(), activeBackdropSpec.exportBg) || '';
    if (dataUrl) setExportPreviewUrl(dataUrl);
  };

  const triggerPngDownload = (dataUrl: string) => {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `MPM-3D-Render-${modelKey}-${lengthMm}x${widthMm}x${heightMm}mm-2K.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleSubmitExportLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setExportError(null);
    const hasEmail = exportEmail.trim().includes('@');
    const hasPhone = exportWhatsapp.replace(/[^\d]/g, '').length >= 6;
    if (!hasEmail && !hasPhone) {
      setExportError('Please enter a valid work email or WhatsApp number to download your 2K render.');
      return;
    }

    setExportSubmitting(true);
    try {
      const freshRender =
        exportPreviewUrl ||
        capture2KRenderRef.current?.(
          exportBgMode,
          getProofSpecLabel(),
          activeBackdropSpec.exportBg
        ) ||
        '';
      const mappedStructure =
        modelKey === 'paper_tube'
          ? 'cr-paper-tube'
          : modelKey === 'drawer_slide'
            ? 'cr-slide-box'
            : modelKey === 'rigid_lid_base' || modelKey === 'specialty_hex_box'
              ? 'rigid-gift-box'
              : 'folding-carton';

      const res = await submitInquiry({
        source: '3D Proofing Studio - 2K Render Download',
        persona: 'brand',
        structureId: mappedStructure,
        sku: `3D-${modelKey.toUpperCase()}`,
        productName: `${activeModel.label} · ${templateName} (2K Commercial Proof)`,
        dimensionsLabel,
        dimensionsJson: {
          widthOrDia: lengthMm,
          depth: widthMm,
          height: heightMm,
        },
        boardStock:
          modelKey === 'rigid_lid_base' || modelKey === 'drawer_slide'
            ? '1200gsm (2.0mm) Rigid Greyboard'
            : '450gsm (0.45mm) Coated SBS Cardstock',
        barrierType: `${activeFinish.label} · ${interiorLining} · Insert: ${insertTray}`,
        quantity: 2500,
        estimatedUnitPrice: 0,
        toolingFee: 0,
        tierLabel: '2K Commercial 3D Proofing Render',
        includeDielineBundle: true,
        includeSampleKit: true,
        ndaExecuted: false,
        roiSnapshot: null,
        contactName: exportCompany.trim() || '3D Studio Buyer',
        companyName: exportCompany.trim() || 'Pending Brand Name',
        email: exportEmail.trim(),
        phone: exportWhatsapp.trim(),
        shippingCity: 'TBD',
        notes: [
          `[2K Render Export Lead]`,
          `Box Model: ${activeModel.label}`,
          `Dimensions: ${dimensionsLabel}`,
          `Specialty Finishes: Spot Foil=${spotFoil}, Spot UV=${spotUv ? 'On' : 'Off'}, Emboss=${embossMode}`,
          `Interior & Insert: Lining=${interiorLining}, Insert=${insertTray}`,
          `Lighting: ${activeEnvSpec.label}`,
          `Stage Backdrop: ${activeBackdropSpec.label} (${exportBgMode} PNG)`,
        ].join(' | '),
        mockup3dSpec: {
          boxType: activeModel.label,
          finish: `${activeFinish.label} + Spot ${spotFoil} / ${embossMode}`,
          baseColor: activeBaseColor.label,
          artworkPreset: artworkPresetId,
          artworkScale,
          offsetX,
          offsetY,
        },
      });
      setExportSuccessRecord(res.inquiry);
      triggerPngDownload(freshRender);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Unable to submit render export request.'
      );
    } finally {
      setExportSubmitting(false);
    }
  };

  const handleRequestSample = () => {
    let snapshotDataUrl = '';
    try {
      const glCanvas = canvasWrapRef.current?.querySelector('canvas');
      if (glCanvas) {
        snapshotDataUrl = glCanvas.toDataURL('image/png');
      }
    } catch {
      snapshotDataUrl = '';
    }
    onRequestSampleWith3D({
      modelKey,
      modelLabel: activeModel.label,
      finish: finishId,
      finishLabel: activeFinish.label,
      baseColor: baseColorId,
      baseColorLabel: activeBaseColor.label,
      artworkPreset: artworkPresetId,
      artworkScale,
      offsetX,
      offsetY,
      uploadedFile,
      snapshotDataUrl,
    });
  };

  return (
    <div
      data-testid="interactive-3d-studio"
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#0D1412] p-4 lg:p-6'
          : 'space-y-4'
      }
    >
      {/* Top 5-Model Quick Selector Bar + Fullscreen Studio Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C5A059]/35 bg-[#0F241D] px-3.5 py-2.5 text-white">
        <div className="flex flex-wrap items-center gap-1.5">
          {BOX_3D_MODELS.map((m) => {
            const active = modelKey === m.id;
            return (
              <button
                key={m.id}
                type="button"
                data-testid={`studio3d-model-${m.id}`}
                onClick={() => setModelKey(m.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-left transition ${
                  active
                    ? 'border-[#C5A059] bg-gradient-to-r from-[#DFC27C] via-[#C5A059] to-[#A67E35] text-[#0F241D] shadow-sm'
                    : 'border-white/15 bg-[#0B1B15] text-[#F5F2EB] hover:border-[#C5A059]/60 hover:text-white'
                }`}
              >
                <div className="text-[11px] font-bold leading-tight">{m.label}</div>
                <div
                  className={`text-[9.5px] leading-tight ${
                    active ? 'text-[#0F241D]/80' : 'text-[#A8B2AD]'
                  }`}
                >
                  {m.shortTag}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden rounded-lg border border-[#C5A059]/30 bg-[#0B1B15] px-2.5 py-1.5 font-mono text-[11px] font-bold tabular-nums text-[#DFC27C] sm:inline-block">
            {dimensionsLabel}
          </span>
          <button
            type="button"
            data-testid="studio3d-fullscreen-btn"
            onClick={() => setIsFullscreen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#C5A059]/50 bg-[#0B1B15] px-3 py-1.5 text-[11px] font-bold text-[#DFC27C] transition hover:border-[#DFC27C] hover:text-white"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Exit Fullscreen</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Fullscreen Studio</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Widescreen 70% Left Immersive 3D Stage + 30% Right Compact Control Drawer */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-10">
        {/* Left 70% Panoramic 3D Viewport (min-h 680px) */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#C5A059]/35 bg-[#0A110F] p-3.5 text-white lg:col-span-7">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#C5A059]/45 bg-[#0F241D] px-2.5 py-0.5 font-bold text-[#DFC27C]">
                <Sparkles className="h-3 w-3" /> 3D PHOTOGRAPHY STUDIO
              </span>
              <span className="truncate font-semibold text-[#E6E2D8]">
                {activeModel.label} · {templateName}
              </span>
            </div>

            {/* 3 Commercial Lighting Environment Presets */}
            <div className="flex flex-wrap items-center gap-1" data-testid="studio3d-env-selector">
              <Sun className="mr-0.5 h-3.5 w-3.5 text-[#DFC27C]" />
              {STUDIO_ENV_OPTIONS.map((envOpt) => {
                const active = studioEnv === envOpt.id;
                return (
                  <button
                    key={envOpt.id}
                    type="button"
                    data-testid={`studio3d-env-${envOpt.id}`}
                    onClick={() => setStudioEnv(envOpt.id)}
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-bold transition ${
                      active
                        ? 'border-[#C5A059] bg-[#C5A059] text-[#0F241D]'
                        : 'border-white/15 bg-[#0F241D] text-[#D6D3C9] hover:border-[#C5A059]/55'
                    }`}
                  >
                    {envOpt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            ref={canvasWrapRef}
            data-testid="studio3d-canvas-container"
            className={`relative w-full overflow-hidden rounded-xl border transition-colors duration-300 ${
              activeBackdropSpec.isDark ? 'border-white/10' : 'border-[#CBD5E1]/65'
            } ${activeBackdropSpec.backdropClass} ${
              isFullscreen ? 'h-[calc(100vh-225px)] min-h-[680px]' : 'h-[680px] min-h-[680px]'
            }`}
          >
            {/* Top-Right Quick Canvas Backdrop Swatch Micro-Control */}
            <div
              data-testid="studio3d-backdrop-switcher"
              className="pointer-events-auto absolute right-4 top-4 z-10 flex items-center gap-2.5 rounded-full border border-white/15 bg-[#0F241D]/85 px-3 py-1.5 text-[10.5px] font-semibold text-[#F5F2EB] shadow-md backdrop-blur-md"
            >
              <span className="hidden text-[#D6D3C9] sm:inline">{activeBackdropSpec.label}</span>
              <div className="flex items-center gap-2">
                {CANVAS_BACKDROP_OPTIONS.map((opt) => {
                  const active = canvasBackdrop === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`studio3d-backdrop-${opt.id}`}
                      title={opt.tooltip}
                      aria-label={opt.label}
                      aria-pressed={active}
                      onClick={() => setCanvasBackdrop(opt.id)}
                      style={{ background: opt.swatchStyle }}
                      className={`h-5 w-5 rounded-full border transition-transform hover:scale-110 ${
                        active
                          ? 'scale-105 border-[#C5A059] ring-2 ring-[#C5A059] ring-offset-2 ring-offset-[#0F241D]'
                          : opt.isDark
                            ? 'border-white/40'
                            : 'border-[#94A3B8]/80'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <WebGLErrorBoundary>
              <Canvas
                shadows
                dpr={[1, 2]}
                gl={{
                  antialias: true,
                  preserveDrawingBuffer: true,
                  alpha: true,
                  toneMapping: THREE.ACESFilmicToneMapping,
                  toneMappingExposure: activeBackdropSpec.isDark ? 1.15 : 1.06,
                }}
                camera={{ position: [3.5, 2.7, 4.35], fov: 32 }}
              >
                <StudioLightingRig
                  studioEnv={studioEnv}
                  isDarkBackdrop={activeBackdropSpec.isDark}
                />

                <Packaging3DMeshes
                  modelKey={modelKey}
                  lengthMm={lengthMm}
                  widthMm={widthMm}
                  heightMm={heightMm}
                  baseColorHex={activeBaseColor.hex}
                  finishId={finishId}
                  texture={heroFrontTexture}
                  topTexture={topLidTexture}
                  sideTexture={sideWrapTexture}
                  textureMode={textureMode}
                  bumpTexture={kraftBumpTexture}
                  interiorLining={interiorLining}
                  interiorTexture={interiorTexture}
                  insertTray={insertTray}
                  specialtyConfig={specialtyConfig}
                  frontSpecialtyMaps={frontSpecialtyMaps}
                  topSpecialtyMaps={topSpecialtyMaps}
                  sideSpecialtyMaps={sideSpecialtyMaps}
                  assemblyProgress={assemblyProgress / 100}
                />

                <ContactShadows
                  position={[0, -1.28, 0]}
                  opacity={activeBackdropSpec.isDark ? 0.56 : 0.45}
                  scale={9}
                  blur={2.2}
                  far={4.5}
                  color={activeBackdropSpec.shadowColor}
                />
                <CameraRigController
                  cameraPreset={cameraPreset}
                  cameraPresetTick={cameraPresetTick}
                  autoRotate={autoRotate}
                  captureRef={capture2KRenderRef}
                />
              </Canvas>
            </WebGLErrorBoundary>

            {/* Quick Viewport Overlay Controls (Engineering Angles + Auto-Rotate + Mid-Fold) */}
            <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2">
              <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
                <div
                  data-testid="studio3d-camera-presets"
                  className="flex flex-wrap items-center gap-1 rounded-lg border border-white/15 bg-black/80 p-1 shadow-md backdrop-blur-md"
                >
                  <Camera className="mx-1 h-3.5 w-3.5 text-[#DFC27C]" />
                  {(Object.keys(CAMERA_PRESET_VECTORS) as CameraPresetId[]).map((camKey) => {
                    const active = cameraPreset === camKey;
                    return (
                      <button
                        key={camKey}
                        type="button"
                        data-testid={`studio3d-cam-${camKey}`}
                        onClick={() => {
                          setAutoRotate(false);
                          setCameraPreset(camKey);
                          setCameraPresetTick((n) => n + 1);
                        }}
                        className={`rounded-md px-2 py-1 text-[10.5px] font-bold transition ${
                          active
                            ? 'bg-[#C5A059] text-[#0F241D]'
                            : 'text-[#E6E2D8] hover:bg-white/10'
                        }`}
                      >
                        {CAMERA_PRESET_VECTORS[camKey].label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  data-testid="studio3d-autorotate-btn"
                  onClick={() => setAutoRotate((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold backdrop-blur-md transition ${
                    autoRotate
                      ? 'border-[#C5A059] bg-[#C5A059] text-[#0F241D]'
                      : 'border-white/20 bg-black/70 text-zinc-200 hover:border-[#C5A059]'
                  }`}
                >
                  <RotateCw className={`h-3.5 w-3.5 ${autoRotate ? 'animate-spin' : ''}`} />
                  <span>Auto-Rotate</span>
                </button>

                <button
                  type="button"
                  data-testid="studio3d-animate-btn"
                  onClick={() => {
                    setIsPlayingSequence(false);
                    setAssemblyProgress((prev) => (prev < 95 ? 100 : 52));
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold backdrop-blur-md transition ${
                    assemblyProgress < 95
                      ? 'border-cyan-400 bg-cyan-400 text-[#0F241D]'
                      : 'border-[#C5A059]/55 bg-black/75 text-[#DFC27C] hover:border-[#DFC27C]'
                  }`}
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>{assemblyProgress < 95 ? 'Close / Fold Box' : 'Inspect Mid-Fold'}</span>
                </button>
              </div>

              <span className="hidden rounded-md bg-black/65 px-2.5 py-1 text-[10.5px] text-zinc-300 backdrop-blur-sm xl:inline-block">
                Drag to 360° orbit · Scroll to zoom macro details
              </span>
            </div>
          </div>

          {/* Sequential Folding Assembly Timeline Bar (0% Flat Dieline -> 100% Finished Box) */}
          <div
            data-testid="studio3d-timeline-bar"
            className="mt-3 rounded-xl border border-[#C5A059]/35 bg-[#0F241D] p-3.5 text-white shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  data-testid="studio3d-play-sequence-btn"
                  onClick={() => {
                    if (isPlayingSequence) {
                      setIsPlayingSequence(false);
                    } else {
                      if (assemblyProgress >= 99) {
                        setAssemblyProgress(0);
                      }
                      setIsPlayingSequence(true);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#DFC27C] via-[#C5A059] to-[#A67E35] px-3 py-1.5 text-xs font-bold text-[#0F241D] shadow-sm transition hover:brightness-105"
                >
                  {isPlayingSequence ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause Sequence</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Play Folding Sequence</span>
                    </>
                  )}
                </button>
                <span className="text-[11px] font-medium text-[#E6E2D8]">
                  {assemblyProgress <= 35
                    ? 'Step 1 (0–35%): Flat Blank → Sleeve Walls 90°'
                    : assemblyProgress <= 65
                      ? 'Step 2 (35–65%): Dust Flaps → Tuck Flaps Pre-Fold 90°'
                      : 'Step 3 (65–100%): Lids Rotate 90° Closed (0.6 mm Clearance)'}
                </span>
              </div>
              <span
                data-testid="studio3d-assembly-pct"
                className="rounded-md border border-[#C5A059]/40 bg-[#0B1B15] px-2.5 py-0.5 font-mono text-xs font-bold text-[#DFC27C]"
              >
                {Math.round(assemblyProgress)}%
              </span>
            </div>

            <div className="mt-2.5">
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                aria-label="Sequential folding assembly progress"
                data-testid="studio3d-assembly-slider"
                value={Math.round(assemblyProgress)}
                onChange={(e) => {
                  setIsPlayingSequence(false);
                  setAssemblyProgress(Number(e.target.value));
                }}
                className="h-2 w-full cursor-pointer accent-[#C5A059]"
              />
            </div>

            <div className="mt-2 grid grid-cols-3 gap-2">
              <button
                type="button"
                data-testid="studio3d-step-1"
                onClick={() => {
                  setIsPlayingSequence(false);
                  setAssemblyProgress(0);
                }}
                className={`rounded-lg border px-2 py-1 text-left text-[10.5px] font-semibold transition ${
                  assemblyProgress <= 35
                    ? 'border-[#C5A059] bg-[#C5A059]/20 text-[#DFC27C]'
                    : 'border-white/10 bg-[#0B1B15] text-[#D6D3C9] hover:border-[#C5A059]/50'
                }`}
              >
                Step 1 · 0% Flat Dieline
              </button>
              <button
                type="button"
                data-testid="studio3d-step-2"
                onClick={() => {
                  setIsPlayingSequence(false);
                  setAssemblyProgress(50);
                }}
                className={`rounded-lg border px-2 py-1 text-left text-[10.5px] font-semibold transition ${
                  assemblyProgress > 35 && assemblyProgress <= 65
                    ? 'border-[#C5A059] bg-[#C5A059]/20 text-[#DFC27C]'
                    : 'border-white/10 bg-[#0B1B15] text-[#D6D3C9] hover:border-[#C5A059]/50'
                }`}
              >
                Step 2 · 50% Flaps & Lid
              </button>
              <button
                type="button"
                data-testid="studio3d-step-3"
                onClick={() => {
                  setIsPlayingSequence(false);
                  setAssemblyProgress(100);
                }}
                className={`rounded-lg border px-2 py-1 text-left text-[10.5px] font-semibold transition ${
                  assemblyProgress > 65
                    ? 'border-[#C5A059] bg-[#C5A059]/20 text-[#DFC27C]'
                    : 'border-white/10 bg-[#0B1B15] text-[#D6D3C9] hover:border-[#C5A059]/50'
                }`}
              >
                Step 3 · 100% Finished Box
              </button>
            </div>
          </div>

          {/* High-Conversion Commercial Action Bar */}
          <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              data-testid="request-3d-sample-btn"
              onClick={handleRequestSample}
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#DFC27C] via-[#C5A059] to-[#A67E35] px-4 py-3.5 text-xs font-bold text-[#0F241D] shadow-gold transition hover:brightness-105"
            >
              <Send className="h-4 w-4" />
              <span>Request Physical Sample with 3D Design</span>
            </button>
            <button
              type="button"
              data-testid="studio3d-export-render-btn"
              onClick={handleOpenExportModal}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#C5A059]/60 bg-[#0F241D] px-4 py-3.5 text-xs font-bold text-[#DFC27C] transition hover:border-[#DFC27C] hover:bg-[#16342A]"
            >
              <Download className="h-4 w-4" />
              <span>Download High-Res Render (2K)</span>
            </button>
          </div>
        </div>

        {/* Right 30% Compact Control Drawer */}
        <div className="flex flex-col space-y-4 rounded-2xl border border-[#C5A059]/30 bg-[#0F241D] p-4 text-white lg:col-span-3 lg:max-h-[810px] lg:overflow-y-auto">
          {/* A. Parametric mm Dimensions Drawer */}
          <div className="rounded-xl border border-white/10 bg-[#0B1B15] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#C5A059]">
                <Ruler className="h-3.5 w-3.5" /> Live Dimensions (mm)
              </span>
              <button
                type="button"
                onClick={onResetDefaults}
                className="inline-flex items-center gap-1 rounded border border-white/15 px-1.5 py-0.5 text-[10px] text-[#D6D3C9] hover:border-[#C5A059]"
              >
                <RotateCcw className="h-2.5 w-2.5" /> Reset
              </button>
            </div>

            <div className="space-y-2.5 text-[11px]">
              <div>
                <div className="flex justify-between">
                  <span className="text-[#E6E2D8]">
                    {isRadialModel ? 'Diameter ØD' : 'Length L'}
                  </span>
                  <span className="font-mono font-bold tabular-nums text-[#DFC27C]">
                    {lengthMm} mm
                  </span>
                </div>
                <input
                  type="range"
                  min={dimSpec.length.min}
                  max={dimSpec.length.max}
                  value={lengthMm}
                  onChange={(e) => onChangeLength(Number(e.target.value))}
                  className="mt-1 h-1.5 w-full cursor-pointer accent-[#C5A059]"
                />
              </div>

              {!isRadialModel && (
                <div>
                  <div className="flex justify-between">
                    <span className="text-[#E6E2D8]">Width / Depth W</span>
                    <span className="font-mono font-bold tabular-nums text-[#DFC27C]">
                      {widthMm} mm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={dimSpec.width.min}
                    max={dimSpec.width.max}
                    value={widthMm}
                    onChange={(e) => onChangeWidth(Number(e.target.value))}
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#C5A059]"
                  />
                </div>
              )}

              <div>
                <div className="flex justify-between">
                  <span className="text-[#E6E2D8]">Height H</span>
                  <span className="font-mono font-bold tabular-nums text-[#DFC27C]">
                    {heightMm} mm
                  </span>
                </div>
                <input
                  type="range"
                  min={dimSpec.height.min}
                  max={dimSpec.height.max}
                  value={heightMm}
                  onChange={(e) => onChangeHeight(Number(e.target.value))}
                  className="mt-1 h-1.5 w-full cursor-pointer accent-[#C5A059]"
                />
              </div>
            </div>
          </div>

          {/* B. Upload Artwork + 5 Industry Preset Artwork Gallery */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#DFC27C]">
              <span className="inline-flex items-center gap-1.5">
                <Upload className="h-3.5 w-3.5" /> 1. Artwork &amp; Preset Gallery
              </span>
              {uploadedFile && (
                <span className="max-w-[110px] truncate text-[10px] font-medium text-emerald-400">
                  {uploadedFile.name}
                </span>
              )}
            </div>

            <UniversalDropzone
              testId="studio3d-artwork-dropzone"
              inputTestId="studio3d-artwork-input"
              variant="dark"
              lang="en"
              accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf"
              maxSizeBytes={25 * 1024 * 1024}
              maxSizeLabel="25 MB"
              uploading={isParsingPdf}
              activeFileName={uploadedFile?.name || null}
              activeFileSizeBytes={uploadedFile?.size ?? null}
              error={uploadError}
              title={
                isParsingPdf
                  ? 'Rendering PDF (2×)...'
                  : 'Drag & drop or click to upload Design Artwork (.PNG / .JPG / .WEBP / .PDF)'
              }
              subtitle="Supports Page 1 PDF rasterization at 2× & Ctrl+V screenshot paste (max 25 MB)"
              onFilesSelected={(files) => {
                if (files[0]) void handleArtworkFile(files[0]);
              }}
            />

            {preflightInfo && (
              <div
                data-testid="studio3d-preflight-badge"
                className="mt-2 flex items-start gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-950/50 px-2.5 py-1.5 text-[10px] text-emerald-200"
              >
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{preflightInfo}</span>
              </div>
            )}

            {/* Smart Texture Fit Switch (Full Wrap vs Center Logo Stamp) */}
            <div
              data-testid="studio3d-texture-mode-toggle"
              className="mt-2.5 rounded-lg border border-white/10 bg-[#0B1B15] p-2.5"
            >
              <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#DFC27C]">
                <span>Texture Mapping Mode</span>
                {autoModeReason && <span className="text-[9px] font-semibold text-emerald-400">Auto-Fit</span>}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  data-testid="studio3d-mode-full_wrap"
                  onClick={() => {
                    setTextureMode('full_wrap');
                    setAutoModeReason(null);
                  }}
                  className={`rounded-md border px-2 py-1.5 text-[10.5px] font-bold transition ${
                    textureMode === 'full_wrap'
                      ? 'border-[#C5A059] bg-gradient-to-r from-[#DFC27C] to-[#C5A059] text-[#0F241D]'
                      : 'border-white/15 bg-[#0F241D] text-[#D6D3C9] hover:border-[#C5A059]/50'
                  }`}
                >
                  Full Wrap
                </button>
                <button
                  type="button"
                  data-testid="studio3d-mode-center_logo"
                  onClick={() => {
                    setTextureMode('center_logo');
                    setAutoModeReason(null);
                  }}
                  className={`rounded-md border px-2 py-1.5 text-[10.5px] font-bold transition ${
                    textureMode === 'center_logo'
                      ? 'border-[#C5A059] bg-gradient-to-r from-[#DFC27C] to-[#C5A059] text-[#0F241D]'
                      : 'border-white/15 bg-[#0F241D] text-[#D6D3C9] hover:border-[#C5A059]/50'
                  }`}
                >
                  Center Logo Stamp
                </button>
              </div>
              {autoModeReason && (
                <p className="mt-1.5 text-[9.5px] leading-snug text-[#A8B2AD]">{autoModeReason}</p>
              )}
            </div>

            {/* 5 Industry Preset Artwork Thumbnails (+ Blank) */}
            <div
              data-testid="studio3d-preset-gallery"
              className="mt-2.5 grid grid-cols-2 gap-1.5"
            >
              {ARTWORK_PRESETS.map((preset) => {
                const active = artworkPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`studio3d-preset-${preset.id}`}
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`flex items-center gap-2 rounded-lg border p-1.5 text-left transition ${
                      active
                        ? 'border-[#C5A059] bg-[#0B1B15] text-[#DFC27C] ring-1 ring-[#C5A059]/50'
                        : 'border-white/10 bg-[#0B1B15]/70 text-[#E6E2D8] hover:border-[#C5A059]/45'
                    }`}
                  >
                    {preset.dataUrl ? (
                      <img
                        src={preset.dataUrl}
                        alt={preset.label}
                        className="h-8 w-8 shrink-0 rounded border border-white/15 object-cover"
                      />
                    ) : (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-white/15 bg-[#F5F2EB] text-[8.5px] font-bold text-[#0F241D]">
                        BLANK
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-[10.5px] font-bold">{preset.label}</div>
                      <div className="truncate text-[9px] text-[#A8B2AD]">{preset.tagline}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Artwork Scale & Position Micro-Controls */}
            <div
              data-testid="studio3d-micro-controls"
              className="mt-2.5 space-y-2 rounded-lg border border-white/10 bg-[#0B1B15] p-2.5 text-[10.5px]"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#E6E2D8]">Scale</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold tabular-nums text-[#DFC27C]">
                    {Math.round(artworkScale * 100)}%
                  </span>
                  <button
                    type="button"
                    data-testid="studio3d-reset-center-btn"
                    onClick={() => {
                      setArtworkScale(1);
                      setOffsetX(0);
                      setOffsetY(0);
                    }}
                    className="inline-flex items-center gap-1 rounded border border-[#C5A059]/45 px-1.5 py-0.5 text-[9.5px] font-semibold text-[#DFC27C] hover:border-[#DFC27C]"
                  >
                    <AlignCenter className="h-2.5 w-2.5" /> Reset Center
                  </button>
                </div>
              </div>
              <input
                type="range"
                min={0.3}
                max={1.8}
                step={0.05}
                data-testid="studio3d-scale-slider"
                value={artworkScale}
                onChange={(e) => setArtworkScale(Number(e.target.value))}
                className="h-1 w-full cursor-pointer accent-[#C5A059]"
              />
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <label className="space-y-1 text-[10px] text-[#A8B2AD]">
                  <div className="flex justify-between">
                    <span>Position X</span>
                    <span className="font-mono text-[#DFC27C]">
                      {offsetX > 0 ? `+${offsetX}%` : `${offsetX}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-60}
                    max={60}
                    data-testid="studio3d-offsetx-slider"
                    value={offsetX}
                    onChange={(e) => setOffsetX(Number(e.target.value))}
                    className="h-1 w-full cursor-pointer accent-[#C5A059]"
                  />
                </label>
                <label className="space-y-1 text-[10px] text-[#A8B2AD]">
                  <div className="flex justify-between">
                    <span>Position Y</span>
                    <span className="font-mono text-[#DFC27C]">
                      {offsetY > 0 ? `+${offsetY}%` : `${offsetY}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-60}
                    max={60}
                    data-testid="studio3d-offsety-slider"
                    value={offsetY}
                    onChange={(e) => setOffsetY(Number(e.target.value))}
                    className="h-1 w-full cursor-pointer accent-[#C5A059]"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* C. Substrate Base Color */}
          <div>
            <div className="mb-1.5 text-xs font-bold text-[#DFC27C]">2. Substrate Base Color</div>
            <div className="grid grid-cols-2 gap-1.5">
              {BASE_COLOR_PRESETS.map((c) => {
                const picked = baseColorId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    data-testid={`studio3d-color-${c.id}`}
                    onClick={() => setBaseColorId(c.id)}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-semibold transition ${
                      picked
                        ? 'border-[#C5A059] bg-[#0B1B15] text-white ring-1 ring-[#C5A059]/45'
                        : 'border-white/10 bg-[#0B1B15]/65 text-[#D6D3C9] hover:border-[#C5A059]/45'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/25"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span className="truncate">{c.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* D. Post-Press PBR Surface Finishes */}
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#DFC27C]">
              <Layers className="h-3.5 w-3.5" /> 3. Post-Press PBR Finish
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {FINISH_PRESETS.map((f) => {
                const picked = finishId === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    data-testid={`studio3d-finish-${f.id}`}
                    onClick={() => setFinishId(f.id)}
                    className={`rounded-lg border px-2.5 py-1.5 text-left transition ${
                      picked
                        ? 'border-[#C5A059] bg-gradient-to-r from-[#C5A059]/25 to-transparent text-[#DFC27C]'
                        : 'border-white/10 bg-[#0B1B15]/65 text-[#D6D3C9] hover:border-[#C5A059]/45'
                    }`}
                  >
                    <div className="text-[11px] font-bold">{f.label}</div>
                    <div className="text-[9.5px] text-[#A8B2AD]">
                      R:{f.roughness} · M:{f.metalness}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* E. Specialty Finishes (Spot Foil / Spot UV / Emboss & Deboss Channels) */}
          <div
            data-testid="studio3d-specialty-panel"
            className="space-y-2.5 rounded-xl border border-white/10 bg-[#0B1B15] p-3"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#DFC27C]">
                <Sparkles className="h-3.5 w-3.5" /> 4. Specialty Finishes
              </span>
            </div>

            <UniversalDropzone
              testId="studio3d-mask-dropzone"
              inputTestId="studio3d-mask-input"
              variant="dark"
              lang="en"
              compact
              showPasteHint={false}
              accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
              maxSizeBytes={15 * 1024 * 1024}
              maxSizeLabel="15 MB"
              activeFileName={maskFileName || null}
              title={maskFileName ? 'Replace B&W Foil / UV Mask' : 'Drop B&W Specialty Mask'}
              subtitle="White = Foil/UV/Emboss · PNG, JPG, WEBP"
              onFilesSelected={(files) => {
                if (files[0]) handleMaskUpload(files[0]);
              }}
            />

            {maskFileName ? (
              <div className="flex items-center justify-between rounded border border-emerald-400/35 bg-emerald-950/40 px-2 py-1 text-[10px] text-emerald-200">
                <span className="truncate">Mask: {maskFileName}</span>
                <button
                  type="button"
                  onClick={() => {
                    setMaskDataUrl('');
                    setMaskFileName('');
                    setAutoDetectHighlights(true);
                  }}
                  className="ml-2 text-rose-300 hover:text-white"
                >
                  Clear
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-testid="studio3d-auto-mask-toggle"
                onClick={() => setAutoDetectHighlights((v) => !v)}
                className={`flex w-full items-center justify-between rounded-md border px-2.5 py-1.5 text-[10.5px] font-semibold transition ${
                  autoDetectHighlights
                    ? 'border-[#C5A059]/70 bg-[#C5A059]/15 text-[#DFC27C]'
                    : 'border-white/10 bg-[#0F241D] text-[#A8B2AD]'
                }`}
              >
                <span>Auto-Detect Gold / Highlights</span>
                <span className="font-mono text-[9.5px]">
                  {autoDetectHighlights ? 'ON' : 'OFF'}
                </span>
              </button>
            )}

            <div>
              <div className="mb-1 text-[10px] text-[#A8B2AD]">Spot Metallic Foil</div>
              <div className="grid grid-cols-3 gap-1">
                {(['none', 'gold', 'silver'] as SpotFoilType[]).map((ft) => (
                  <button
                    key={ft}
                    type="button"
                    data-testid={`studio3d-foil-${ft}`}
                    onClick={() => setSpotFoil(ft)}
                    className={`rounded-md border px-1.5 py-1 text-[10px] font-bold capitalize transition ${
                      spotFoil === ft
                        ? 'border-[#C5A059] bg-[#C5A059] text-[#0F241D]'
                        : 'border-white/10 bg-[#0F241D] text-[#D6D3C9] hover:border-[#C5A059]/45'
                    }`}
                  >
                    {ft === 'none' ? 'Off' : ft === 'gold' ? 'Gold Foil' : 'Silver Foil'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-[#A8B2AD]">Raised Spot UV Gloss</span>
              <button
                type="button"
                data-testid="studio3d-spotuv-toggle"
                onClick={() => setSpotUv((v) => !v)}
                className={`rounded-md border px-3 py-1 text-[10px] font-bold transition ${
                  spotUv
                    ? 'border-cyan-400/70 bg-cyan-400/20 text-cyan-200'
                    : 'border-white/10 bg-[#0F241D] text-[#A8B2AD]'
                }`}
              >
                {spotUv ? 'Spot UV Active' : 'Spot UV Off'}
              </button>
            </div>

            <div>
              <div className="mb-1 text-[10px] text-[#A8B2AD]">Sculpted Emboss / Deboss Relief</div>
              <div className="grid grid-cols-3 gap-1">
                {(['none', 'emboss', 'deboss'] as EmbossMode[]).map((em) => (
                  <button
                    key={em}
                    type="button"
                    data-testid={`studio3d-emboss-${em}`}
                    onClick={() => setEmbossMode(em)}
                    className={`rounded-md border px-1.5 py-1 text-[10px] font-bold capitalize transition ${
                      embossMode === em
                        ? 'border-[#C5A059] bg-[#C5A059] text-[#0F241D]'
                        : 'border-white/10 bg-[#0F241D] text-[#D6D3C9] hover:border-[#C5A059]/45'
                    }`}
                  >
                    {em === 'none' ? 'Flat' : em}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* F. Interior Lining & Custom Insert Tray Config */}
          <div
            data-testid="studio3d-interior-panel"
            className="space-y-2.5 rounded-xl border border-white/10 bg-[#0B1B15] p-3"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#DFC27C]">
              <Package className="h-3.5 w-3.5" /> 5. Interior &amp; Insert
            </div>

            <div>
              <div className="mb-1 text-[10px] text-[#A8B2AD]">Interior Board Lining</div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'white_sbs', label: 'White SBS' },
                    { id: 'natural_kraft', label: 'Kraft Liner' },
                    { id: 'printed_interior', label: 'Printed' },
                  ] as { id: InteriorLiningId; label: string }[]
                ).map((ln) => (
                  <button
                    key={ln.id}
                    type="button"
                    data-testid={`studio3d-lining-${ln.id}`}
                    onClick={() => setInteriorLining(ln.id)}
                    className={`rounded-md border px-1.5 py-1 text-[10px] font-bold transition ${
                      interiorLining === ln.id
                        ? 'border-[#C5A059] bg-[#C5A059] text-[#0F241D]'
                        : 'border-white/10 bg-[#0F241D] text-[#D6D3C9] hover:border-[#C5A059]/45'
                    }`}
                  >
                    {ln.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 text-[10px] text-[#A8B2AD]">
                Rigid / Drawer Insert Cradle
              </div>
              <div className="grid grid-cols-2 gap-1">
                {(
                  [
                    { id: 'none', label: 'Empty Cavity' },
                    { id: 'eva_preroll', label: 'Black EVA (Pre-Roll)' },
                    { id: 'eva_dropper', label: 'Black EVA (Dropper)' },
                    { id: 'molded_pulp', label: 'Molded Pulp' },
                  ] as { id: InsertTrayType; label: string }[]
                ).map((ins) => (
                  <button
                    key={ins.id}
                    type="button"
                    data-testid={`studio3d-insert-${ins.id}`}
                    onClick={() => setInsertTray(ins.id)}
                    className={`rounded-md border px-2 py-1 text-[10px] font-bold transition ${
                      insertTray === ins.id
                        ? 'border-[#C5A059] bg-[#C5A059] text-[#0F241D]'
                        : 'border-white/10 bg-[#0F241D] text-[#D6D3C9] hover:border-[#C5A059]/45'
                    }`}
                  >
                    {ins.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2K Commercial Render Export & Quote Lead-Capture Modal */}
      {exportModalOpen && (
        <div
          data-testid="studio3d-export-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#C5A059]/45 bg-[#0F241D] text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-[#DFC27C]">
                  Export 2K Commercial Proof Render (2048×1536 PNG)
                </h3>
                <p className="text-[11px] text-[#A8B2AD]">{getProofSpecLabel()}</p>
              </div>
              <button
                type="button"
                aria-label="Close render export modal"
                onClick={() => setExportModalOpen(false)}
                className="rounded-lg border border-white/15 p-1.5 text-[#D6D3C9] hover:border-[#C5A059] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div
                className={`overflow-hidden rounded-xl border border-white/15 ${
                  exportBgMode === 'transparent'
                    ? 'bg-[#121916] bg-[linear-gradient(45deg,#1d2622_25%,transparent_25%,transparent_75%,#1d2622_75%,#1d2622),linear-gradient(45deg,#1d2622_25%,transparent_25%,transparent_75%,#1d2622_75%,#1d2622)] bg-[length:16px_16px] bg-[position:0_0,8px_8px]'
                    : activeBackdropSpec.backdropClass
                }`}
              >
                {exportPreviewUrl ? (
                  <img
                    src={exportPreviewUrl}
                    alt="2K 3D Packaging Render Preview"
                    className="max-h-[250px] w-full object-contain"
                  />
                ) : (
                  <div className="flex h-44 items-center justify-center text-xs text-[#A8B2AD]">
                    Preparing 2K WebGL snapshot...
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#E6E2D8]">Export Backdrop:</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    data-testid="studio3d-export-bg-studio"
                    onClick={() => handleSwitchExportBg('studio')}
                    className={`rounded-lg border px-3 py-1 text-xs font-bold transition ${
                      exportBgMode === 'studio'
                        ? 'border-[#C5A059] bg-[#C5A059] text-[#0F241D]'
                        : 'border-white/15 bg-[#0B1B15] text-[#D6D3C9]'
                    }`}
                  >
                    Studio Backdrop
                  </button>
                  <button
                    type="button"
                    data-testid="studio3d-export-bg-transparent"
                    onClick={() => handleSwitchExportBg('transparent')}
                    className={`rounded-lg border px-3 py-1 text-xs font-bold transition ${
                      exportBgMode === 'transparent'
                        ? 'border-[#C5A059] bg-[#C5A059] text-[#0F241D]'
                        : 'border-white/15 bg-[#0B1B15] text-[#D6D3C9]'
                    }`}
                  >
                    Transparent PNG
                  </button>
                </div>
              </div>

              {exportSuccessRecord ? (
                <div
                  data-testid="studio3d-export-confirmed"
                  className="space-y-3 rounded-xl border border-emerald-400/40 bg-emerald-950/40 p-4 text-xs text-emerald-100"
                >
                  <div className="flex items-center gap-2 font-bold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      2K Render Downloaded &amp; Sample Quote Logged ({exportSuccessRecord.inquiryCode})
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-200/85">
                    Our structural engineering team has received your exact dimensions, specialty
                    foil/UV settings, and interior insert specs.
                  </p>
                  <button
                    type="button"
                    onClick={() => triggerPngDownload(exportPreviewUrl)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#C5A059] px-3.5 py-2 text-xs font-bold text-[#0F241D]"
                  >
                    <Download className="h-3.5 w-3.5" /> Download 2K PNG Again
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitExportLead} className="space-y-3">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="email"
                      data-testid="studio3d-export-email"
                      placeholder="Work Email (e.g. packaging@brand.com)"
                      value={exportEmail}
                      onChange={(e) => setExportEmail(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#0B1B15] px-3 py-2 text-xs text-white placeholder-[#7C8882] focus:border-[#C5A059] focus:outline-none"
                    />
                    <input
                      type="text"
                      data-testid="studio3d-export-whatsapp"
                      placeholder="or WhatsApp (+1 555 ...)"
                      value={exportWhatsapp}
                      onChange={(e) => setExportWhatsapp(e.target.value)}
                      className="w-full rounded-lg border border-white/15 bg-[#0B1B15] px-3 py-2 text-xs text-white placeholder-[#7C8882] focus:border-[#C5A059] focus:outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    data-testid="studio3d-export-company"
                    placeholder="Brand / Dispensary / Company Name (Optional)"
                    value={exportCompany}
                    onChange={(e) => setExportCompany(e.target.value)}
                    className="w-full rounded-lg border border-white/15 bg-[#0B1B15] px-3 py-2 text-xs text-white placeholder-[#7C8882] focus:border-[#C5A059] focus:outline-none"
                  />
                  {exportError && (
                    <p className="text-xs font-semibold text-rose-400">{exportError}</p>
                  )}
                  <button
                    type="submit"
                    disabled={exportSubmitting}
                    data-testid="studio3d-export-submit-btn"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#DFC27C] via-[#C5A059] to-[#A67E35] py-3 text-xs font-bold text-[#0F241D] shadow-gold transition hover:brightness-105 disabled:opacity-60"
                  >
                    {exportSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Downloading 2K Render &amp; Submitting Quote...</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-4 w-4" />
                        <span>Download 2K PNG &amp; Request Sample Quote</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Packaging3DStudio;

export const Packaging3DStudioFallback: React.FC = () => (
  <div className="flex min-h-[680px] items-center justify-center rounded-xl border border-[#CBD5E1]/70 bg-[radial-gradient(circle_at_50%_42%,#F5F7FA_0%,#E4E8EE_76%)] text-xs font-semibold text-[#0F241D]">
    <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#C5A059]" /> Loading Widescreen 3D Packaging Studio...
  </div>
);
