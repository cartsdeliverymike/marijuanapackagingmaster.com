import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  FINISH_PRESETS,
  InsertTrayType,
  InteriorLiningId,
  MockupFinishId,
  SpecialtyFinishConfig,
  TextureFitMode,
} from '../utils/mockupTexture';

export interface SpecialtyPbrTextureSet {
  metalnessMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  clearcoatMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export type Box3DModelKey =
  | 'folding_tuck_end'
  | 'rigid_lid_base'
  | 'paper_tube'
  | 'drawer_slide'
  | 'specialty_hex_box';

export const BOX_3D_MODELS: {
  id: Box3DModelKey;
  label: string;
  shortTag: string;
}[] = [
  { id: 'folding_tuck_end', label: 'Folding Carton', shortTag: 'Tuck-End' },
  { id: 'rigid_lid_base', label: 'Lid & Base Rigid', shortTag: '2-Piece Setup' },
  { id: 'paper_tube', label: 'Paper Tube', shortTag: 'CR Cylinder' },
  { id: 'drawer_slide', label: 'Drawer Slide Box', shortTag: 'Ribbon Pull' },
  { id: 'specialty_hex_box', label: 'Hexagonal / Tapered', shortTag: 'Specialty Display' },
];

interface Packaging3DMeshesProps {
  modelKey: Box3DModelKey;
  lengthMm: number;
  widthMm: number;
  heightMm: number;
  baseColorHex: string;
  finishId: MockupFinishId;
  texture: THREE.CanvasTexture | null;
  topTexture?: THREE.CanvasTexture | null;
  sideTexture?: THREE.CanvasTexture | null;
  textureMode?: TextureFitMode;
  bumpTexture: THREE.CanvasTexture | null;
  interiorLining?: InteriorLiningId;
  interiorTexture?: THREE.CanvasTexture | null;
  insertTray?: InsertTrayType;
  specialtyConfig?: SpecialtyFinishConfig;
  frontSpecialtyMaps?: SpecialtyPbrTextureSet | null;
  topSpecialtyMaps?: SpecialtyPbrTextureSet | null;
  sideSpecialtyMaps?: SpecialtyPbrTextureSet | null;
  assemblyProgress: number; // 0 (flat dieline) -> 1 (assembled 3D finished box)
}

function seg(p: number, a: number, b: number): number {
  const t = THREE.MathUtils.clamp((p - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

const InsertTrayMesh: React.FC<{
  insertType: InsertTrayType;
  innerLen: number;
  innerWid: number;
  innerHgt: number;
  bumpTexture: THREE.CanvasTexture | null;
}> = ({ insertType, innerLen, innerWid, innerHgt, bumpTexture }) => {
  if (insertType === 'none') return null;
  const ih = Math.max(0.08, innerHgt * 0.56);
  const iw = Math.max(0.18, innerLen);
  const id = Math.max(0.18, innerWid);

  if (insertType === 'molded_pulp') {
    const pulpProps = {
      color: '#D8CCB4',
      roughness: 0.96,
      metalness: 0.01,
      bumpMap: bumpTexture || undefined,
      bumpScale: 0.024,
      envMapIntensity: 0.45,
    };
    const wallT = Math.min(iw, id) * 0.085;
    return (
      <group>
        {/* Sculpted Molded Pulp Base */}
        <mesh position={[0, ih * 0.22, 0]} castShadow receiveShadow>
          <boxGeometry args={[iw, ih * 0.44, id]} />
          <meshStandardMaterial {...pulpProps} />
        </mesh>
        {/* Front & Back Contoured Pulp Cradle Rims */}
        <mesh position={[0, ih * 0.62, id / 2 - wallT / 2]} castShadow receiveShadow>
          <boxGeometry args={[iw, ih * 0.48, wallT]} />
          <meshStandardMaterial {...pulpProps} />
        </mesh>
        <mesh position={[0, ih * 0.62, -id / 2 + wallT / 2]} castShadow receiveShadow>
          <boxGeometry args={[iw, ih * 0.48, wallT]} />
          <meshStandardMaterial {...pulpProps} />
        </mesh>
        {/* Central Pulp Divider Bridge */}
        <mesh position={[0, ih * 0.66, 0]} castShadow receiveShadow>
          <boxGeometry args={[iw * 0.14, ih * 0.56, id - wallT * 1.4]} />
          <meshStandardMaterial {...pulpProps} />
        </mesh>
        {/* Twin Recessed Pulp Chambers */}
        <mesh position={[-iw * 0.24, ih * 0.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[iw * 0.34, id * 0.68]} />
          <meshStandardMaterial color="#B5A486" roughness={0.98} />
        </mesh>
        <mesh position={[iw * 0.24, ih * 0.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[iw * 0.34, id * 0.68]} />
          <meshStandardMaterial color="#B5A486" roughness={0.98} />
        </mesh>
      </group>
    );
  }

  const evaProps = {
    color: '#17191D',
    roughness: 0.9,
    metalness: 0.04,
    envMapIntensity: 0.5,
  };
  const cavityProps = {
    color: '#08090B',
    roughness: 0.96,
    metalness: 0.02,
  };

  if (insertType === 'eva_dropper') {
    const rimH = ih * 0.45;
    const flankW = iw * 0.28;
    const endD = id * 0.16;
    return (
      <group>
        {/* EVA Cushion Floor */}
        <mesh position={[0, ih * 0.2, 0]} castShadow receiveShadow>
          <boxGeometry args={[iw, ih * 0.4, id]} />
          <meshStandardMaterial {...evaProps} />
        </mesh>
        {/* Top/Bottom EVA Frame Walls forming centered Bottle Recess */}
        <mesh position={[0, ih * 0.62, -id / 2 + endD / 2]} castShadow receiveShadow>
          <boxGeometry args={[iw, rimH, endD]} />
          <meshStandardMaterial {...evaProps} />
        </mesh>
        <mesh position={[0, ih * 0.62, id / 2 - endD / 2]} castShadow receiveShadow>
          <boxGeometry args={[iw, rimH, endD]} />
          <meshStandardMaterial {...evaProps} />
        </mesh>
        {/* Side EVA Shoulders framing Dropper Bottle Cavity */}
        <mesh position={[-iw / 2 + flankW / 2, ih * 0.62, 0]} castShadow receiveShadow>
          <boxGeometry args={[flankW, rimH, id - endD * 1.9]} />
          <meshStandardMaterial {...evaProps} />
        </mesh>
        <mesh position={[iw / 2 - flankW / 2, ih * 0.62, 0]} castShadow receiveShadow>
          <boxGeometry args={[flankW, rimH, id - endD * 1.9]} />
          <meshStandardMaterial {...evaProps} />
        </mesh>
        {/* Dark Cutout Dropper Bottle & Bulb Recess */}
        <mesh position={[-iw * 0.06, ih * 0.41, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[iw * 0.34, id * 0.56]} />
          <meshStandardMaterial {...cavityProps} />
        </mesh>
        <mesh position={[iw * 0.14, ih * 0.415, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[iw * 0.16, id * 0.24]} />
          <meshStandardMaterial {...cavityProps} />
        </mesh>
      </group>
    );
  }

  // Default: Black High-Density EVA (5-Slot Pre-Roll Tube Cradle)
  const ribZPositions = [-0.42, -0.21, 0, 0.21, 0.42];
  const slotZCenters = [-0.315, -0.105, 0.105, 0.315];
  const ribT = Math.max(0.012, id * 0.068);
  return (
    <group>
      <mesh position={[0, ih * 0.24, 0]} castShadow receiveShadow>
        <boxGeometry args={[iw, ih * 0.48, id]} />
        <meshStandardMaterial {...evaProps} />
      </mesh>
      {ribZPositions.map((frac, idx) => (
        <mesh key={idx} position={[0, ih * 0.66, id * frac]} castShadow receiveShadow>
          <boxGeometry args={[iw * 0.96, ih * 0.38, ribT]} />
          <meshStandardMaterial {...evaProps} />
        </mesh>
      ))}
      {slotZCenters.map((frac, idx) => (
        <mesh key={idx} position={[0, ih * 0.49, id * frac]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[iw * 0.88, id * 0.13]} />
          <meshStandardMaterial {...cavityProps} />
        </mesh>
      ))}
    </group>
  );
};

export const Packaging3DMeshes: React.FC<Packaging3DMeshesProps> = ({
  modelKey,
  lengthMm,
  widthMm,
  heightMm,
  baseColorHex,
  finishId,
  texture,
  topTexture = null,
  sideTexture = null,
  textureMode = 'full_wrap',
  bumpTexture,
  interiorLining = 'white_sbs',
  interiorTexture = null,
  insertTray = 'none',
  specialtyConfig,
  frontSpecialtyMaps = null,
  topSpecialtyMaps = null,
  sideSpecialtyMaps = null,
  assemblyProgress,
}) => {
  const displayedProgress = useRef(assemblyProgress);

  // Stage wrapper for gentle flat-blank scaling & vertical centering
  const stageGroupRef = useRef<THREE.Group>(null);

  // 1. Folding Carton (Reverse-Tuck Double Tuck-End) crease-pivot refs
  const fcCartonRootRef = useRef<THREE.Group>(null);
  const fcLeftRef = useRef<THREE.Group>(null);
  const fcFrontRef = useRef<THREE.Group>(null);
  const fcRightRef = useRef<THREE.Group>(null);
  const fcLeftTopDustRef = useRef<THREE.Group>(null);
  const fcLeftBotDustRef = useRef<THREE.Group>(null);
  const fcRightTopDustRef = useRef<THREE.Group>(null);
  const fcRightBotDustRef = useRef<THREE.Group>(null);
  const fcGlueTabRef = useRef<THREE.Group>(null);
  const fcTopLidRef = useRef<THREE.Group>(null);
  const fcTopTuckRef = useRef<THREE.Group>(null);
  const fcBotLidRef = useRef<THREE.Group>(null);
  const fcBotTuckRef = useRef<THREE.Group>(null);

  // 2. Rigid 2-Piece Box crease-pivot refs
  const rgBackRef = useRef<THREE.Group>(null);
  const rgFrontRef = useRef<THREE.Group>(null);
  const rgLeftRef = useRef<THREE.Group>(null);
  const rgRightRef = useRef<THREE.Group>(null);
  const rgShoulderRef = useRef<THREE.Group>(null);
  const rgInsertRef = useRef<THREE.Group>(null);
  const rgLidParentRef = useRef<THREE.Group>(null);
  const rgLidSkirtBackRef = useRef<THREE.Group>(null);
  const rgLidSkirtFrontRef = useRef<THREE.Group>(null);
  const rgLidSkirtLeftRef = useRef<THREE.Group>(null);
  const rgLidSkirtRightRef = useRef<THREE.Group>(null);

  // 3. Drawer Slide Box crease-pivot refs
  const dwSleeveBackRef = useRef<THREE.Group>(null);
  const dwSleeveFrontRef = useRef<THREE.Group>(null);
  const dwSleeveTopRef = useRef<THREE.Group>(null);
  const dwTrayParentRef = useRef<THREE.Group>(null);
  const dwInsertRef = useRef<THREE.Group>(null);
  const dwTrayBackRef = useRef<THREE.Group>(null);
  const dwTrayFrontRef = useRef<THREE.Group>(null);
  const dwTrayLeftRef = useRef<THREE.Group>(null);
  const dwTrayRightRef = useRef<THREE.Group>(null);

  // 4. Hexagonal Specialty Box crease-pivot refs
  const hexPetalRefs = useRef<(THREE.Group | null)[]>([]);
  const hexLidParentRef = useRef<THREE.Group>(null);
  const hexSkirtRefs = useRef<(THREE.Group | null)[]>([]);

  // 5. Paper Tube refs
  const tubeBodyRef = useRef<THREE.Group>(null);
  const tubeOuterWrapRef = useRef<THREE.Group>(null);
  const tubeInnerNeckRef = useRef<THREE.Group>(null);
  const tubeCapParentRef = useRef<THREE.Group>(null);

  const finishSpec = useMemo(
    () => FINISH_PRESETS.find((f) => f.id === finishId) || FINISH_PRESETS[0],
    [finishId]
  );

  // Normalize mm proportions cleanly inside widescreen studio stage
  // Real physical caliper per box structure: 0.45mm SBS folding carton vs 2.0mm 1200gsm rigid greyboard
  const { len, wid, hgt, boardT, tol, tuckInset } = useMemo(() => {
    const safeL = Math.max(15, lengthMm);
    const safeW = Math.max(
      12,
      modelKey === 'paper_tube' || modelKey === 'specialty_hex_box' ? lengthMm : widthMm
    );
    const safeH = Math.max(15, heightMm);
    const maxDim = Math.max(safeL, safeW, safeH, 50);
    const unit = 2.45 / maxDim;
    const caliperMm =
      modelKey === 'folding_tuck_end'
        ? 0.45
        : modelKey === 'rigid_lid_base' || modelKey === 'drawer_slide'
          ? 2.0
          : 1.6;
    const minWorldT =
      modelKey === 'folding_tuck_end'
        ? 0.011
        : modelKey === 'rigid_lid_base' || modelKey === 'drawer_slide'
          ? 0.032
          : 0.022;
    const boardThickness = Math.max(minWorldT, caliperMm * unit);
    const assemblyTol = Math.max(0.014, 0.8 * unit);
    const tuckClearance = Math.max(0.011, 0.6 * unit);
    return {
      len: safeL * unit,
      wid: safeW * unit,
      hgt: safeH * unit,
      boardT: boardThickness,
      tol: assemblyTol,
      tuckInset: tuckClearance,
    };
  }, [modelKey, lengthMm, widthMm, heightMm]);

  const effectiveSubstrateColor = useMemo(() => {
    if (finishId === 'kraft' && baseColorHex === '#14171A') {
      return '#C4A47C';
    }
    return baseColorHex;
  }, [finishId, baseColorHex]);

  const innerBoardColor = useMemo(() => {
    if (interiorLining === 'natural_kraft' || finishId === 'kraft') return '#B8956A';
    if (interiorLining === 'printed_interior') return '#0F241D';
    return '#EFECE3';
  }, [interiorLining, finishId]);

  const hasSpecialtyChannel = Boolean(
    specialtyConfig &&
      (specialtyConfig.spotFoil !== 'none' ||
        specialtyConfig.spotUv ||
        specialtyConfig.embossMode !== 'none')
  );

  const makePrintedSurfaceProps = useMemo(
    () => (mapTex: THREE.CanvasTexture | null, pbrMaps: SpecialtyPbrTextureSet | null) => {
      if (hasSpecialtyChannel && pbrMaps && specialtyConfig) {
        const bumpAmp =
          specialtyConfig.embossMode === 'emboss'
            ? 0.042
            : specialtyConfig.embossMode === 'deboss'
              ? -0.042
              : finishId === 'kraft'
                ? 0.016
                : 0.008;
        return {
          color: '#ffffff',
          map: mapTex || undefined,
          metalnessMap: pbrMaps.metalnessMap,
          metalness: specialtyConfig.spotFoil !== 'none' ? 1.0 : finishSpec.metalness,
          roughnessMap: pbrMaps.roughnessMap,
          roughness: 1.0,
          clearcoatMap: pbrMaps.clearcoatMap,
          clearcoat: specialtyConfig.spotUv ? 1.0 : specialtyConfig.spotFoil !== 'none' ? 0.62 : 0.06,
          clearcoatRoughness: 0.07,
          bumpMap: pbrMaps.bumpMap,
          bumpScale: bumpAmp,
          envMapIntensity: 1.25,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        };
      }
      return {
        color: '#ffffff',
        map: mapTex || undefined,
        bumpMap: finishId === 'kraft' ? bumpTexture || undefined : undefined,
        bumpScale: finishId === 'kraft' ? 0.016 : 0,
        roughness: finishSpec.roughness,
        metalness: finishSpec.metalness,
        clearcoat: finishSpec.clearcoat,
        clearcoatRoughness: finishSpec.clearcoatRoughness,
        envMapIntensity: finishId === 'gold_foil' ? 0.88 : finishId === 'glossy' ? 1.05 : 0.72,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      };
    },
    [bumpTexture, finishId, finishSpec, hasSpecialtyChannel, specialtyConfig]
  );

  const heroFrontSurfaceProps = useMemo(
    () => makePrintedSurfaceProps(texture, frontSpecialtyMaps),
    [makePrintedSurfaceProps, texture, frontSpecialtyMaps]
  );

  const topLidSurfaceProps = useMemo(
    () => makePrintedSurfaceProps(topTexture || texture, topSpecialtyMaps || frontSpecialtyMaps),
    [makePrintedSurfaceProps, topTexture, texture, topSpecialtyMaps, frontSpecialtyMaps]
  );

  const sideSurfaceProps = useMemo(
    () => makePrintedSurfaceProps(sideTexture, sideSpecialtyMaps),
    [makePrintedSurfaceProps, sideTexture, sideSpecialtyMaps]
  );

  const showSideArtwork = textureMode === 'full_wrap' && Boolean(sideTexture);

  const plainBodyProps = useMemo(
    () => ({
      color: effectiveSubstrateColor,
      bumpMap: finishId === 'kraft' ? bumpTexture || undefined : undefined,
      bumpScale: finishId === 'kraft' ? 0.015 : 0,
      roughness: finishSpec.roughness,
      metalness: finishSpec.metalness * 0.5,
      clearcoat: finishSpec.clearcoat,
      clearcoatRoughness: finishSpec.clearcoatRoughness,
      envMapIntensity: finishId === 'gold_foil' ? 1.15 : 0.85,
    }),
    [effectiveSubstrateColor, bumpTexture, finishId, finishSpec]
  );

  const innerBoardProps = useMemo(
    () => ({
      color: interiorTexture ? '#ffffff' : innerBoardColor,
      map: interiorTexture || undefined,
      bumpMap: interiorLining === 'natural_kraft' ? bumpTexture || undefined : undefined,
      bumpScale: interiorLining === 'natural_kraft' ? 0.014 : 0,
      roughness: interiorLining === 'printed_interior' ? 0.62 : 0.86,
      metalness: interiorLining === 'printed_interior' ? 0.14 : 0.02,
      envMapIntensity: interiorLining === 'printed_interior' ? 0.78 : 0.45,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    [interiorTexture, innerBoardColor, interiorLining, bumpTexture]
  );

  const foilHex = specialtyConfig?.spotFoil === 'silver' ? '#D6DFE8' : '#D4AF37';
  const goldFoilProps = useMemo(
    () => ({
      color: foilHex,
      metalness: 0.9,
      roughness: 0.2,
      clearcoat: 0.48,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.48,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    [foilHex]
  );

  const radius = Math.max(0.32, Math.min(len, wid) * 0.5);
  const hexR = Math.max(0.45, len * 0.56);
  const hexApothem = hexR * Math.cos(Math.PI / 6);
  const lidL = len + boardT * 2 + tol * 1.8;
  const lidW = wid + boardT * 2 + tol * 1.8;
  const rigidSkirtH = Math.max(0.16, hgt * 0.48);
  const hexLidR = hexR + boardT * 1.35 + tol * 1.8;
  const hexLidApothem = hexLidR * Math.cos(Math.PI / 6);
  const hexSkirtH = Math.max(0.14, hgt * 0.36);

  const trayWallT = boardT * 0.7;
  const trayL = Math.max(0.25, len - tol * 2.0);
  const trayW = Math.max(0.24, wid - boardT * 1.5 - tol * 1.4);
  const trayH = Math.max(0.2, hgt - tol * 1.8 - boardT * 0.55);

  const dustFlapLen = Math.min(len * 0.34, wid * 0.44);
  const tuckLen = Math.min(wid * 0.42, 0.34);
  const lidDepth = Math.max(0.14, wid - boardT - tuckInset);
  const glueWidth = Math.min(len * 0.16, 0.18);

  useFrame((_, delta) => {
    displayedProgress.current = THREE.MathUtils.lerp(
      displayedProgress.current,
      assemblyProgress,
      Math.min(1, delta * 9.5)
    );
    const p = displayedProgress.current;

    // Gentle stage scale so wide flat dielines fit viewport comfortably at 0%
    if (stageGroupRef.current) {
      const flatToHeroScale =
        modelKey === 'folding_tuck_end'
          ? THREE.MathUtils.lerp(0.56, 1.0, seg(p, 0.05, 0.45))
          : modelKey === 'rigid_lid_base' || modelKey === 'drawer_slide'
            ? THREE.MathUtils.lerp(0.58, 1.0, seg(p, 0.45, 0.92))
            : modelKey === 'specialty_hex_box'
              ? THREE.MathUtils.lerp(0.5, 1.0, seg(p, 0.1, 0.7))
              : THREE.MathUtils.lerp(0.80, 0.86, seg(p, 0.0, 0.4));
      stageGroupRef.current.scale.setScalar(flatToHeroScale);

      const foldingLift = Math.sin(Math.PI * seg(p, 0.28, 0.98)) * 0.24;
      const baseY =
        modelKey === 'folding_tuck_end'
          ? THREE.MathUtils.lerp(-0.28, -hgt * 0.48, seg(p, 0.02, 0.36)) + foldingLift
          : modelKey === 'paper_tube'
            ? -hgt * 0.39
            : THREE.MathUtils.lerp(-0.4, -hgt * 0.48, seg(p, 0.05, 0.65));
      stageGroupRef.current.position.y = baseY;
    }

    // =========================================================================
    // 1. REVERSE-TUCK DOUBLE TUCK-END FOLDING CARTON SEQUENTIAL TIMELINE
    //    Step 1 (0–35%): Stand carton upright & fold 4 sleeve walls + glue tab
    //    Step 2 (35–63%): Fold 4 inner dust flaps FIRST -> PRE-FOLD Top & Bottom Tuck Flaps 90° SECOND
    //    Step 3 (64–97%): Rotate Top & Bottom Lids 90° closed AFTER tucks bend (with 0.6mm inset)
    // =========================================================================
    const fcLift = seg(p, 0.02, 0.30);
    const fcLeft = seg(p, 0.06, 0.24);
    const fcFront = seg(p, 0.12, 0.30);
    const fcRight = seg(p, 0.10, 0.28);
    const fcGlue = seg(p, 0.24, 0.35);

    const fcDust = seg(p, 0.35, 0.48);
    const fcBotTuck = seg(p, 0.45, 0.61);
    const fcTopTuck = seg(p, 0.47, 0.63);

    const fcBotLid = seg(p, 0.64, 0.94);
    const fcTopLid = seg(p, 0.66, 0.97);
    const botLeadFlex = Math.sin(Math.PI * fcBotLid) * 0.28;
    const topLeadFlex = Math.sin(Math.PI * fcTopLid) * 0.28;

    if (fcCartonRootRef.current) {
      fcCartonRootRef.current.rotation.x = THREE.MathUtils.lerp(Math.PI / 2, 0, fcLift);
      fcCartonRootRef.current.position.set(
        THREE.MathUtils.lerp(len * 0.38, 0, fcLift),
        0,
        THREE.MathUtils.lerp(-0.15, -wid / 2, fcLift)
      );
    }
    if (fcLeftRef.current) fcLeftRef.current.rotation.y = fcLeft * (Math.PI / 2);
    if (fcFrontRef.current) fcFrontRef.current.rotation.y = fcFront * (Math.PI / 2);
    if (fcRightRef.current) fcRightRef.current.rotation.y = -fcRight * (Math.PI / 2);
    if (fcGlueTabRef.current) fcGlueTabRef.current.rotation.y = -fcGlue * (Math.PI / 2);

    if (fcLeftTopDustRef.current) fcLeftTopDustRef.current.rotation.x = fcDust * (Math.PI / 2);
    if (fcLeftBotDustRef.current) fcLeftBotDustRef.current.rotation.x = -fcDust * (Math.PI / 2);
    if (fcRightTopDustRef.current) fcRightTopDustRef.current.rotation.x = fcDust * (Math.PI / 2);
    if (fcRightBotDustRef.current) fcRightBotDustRef.current.rotation.x = -fcDust * (Math.PI / 2);

    // Tuck flaps pre-fold 90° around their crease BEFORE lids rotate closed
    if (fcTopTuckRef.current) {
      fcTopTuckRef.current.rotation.x = fcTopTuck * (Math.PI / 2) + topLeadFlex;
    }
    if (fcBotTuckRef.current) {
      fcBotTuckRef.current.rotation.x = -(fcBotTuck * (Math.PI / 2) + botLeadFlex);
    }

    // Main lids rotate 90° closed smoothly after pre-folded tuck hooks are formed
    if (fcTopLidRef.current) fcTopLidRef.current.rotation.x = fcTopLid * (Math.PI / 2);
    if (fcBotLidRef.current) fcBotLidRef.current.rotation.x = -fcBotLid * (Math.PI / 2);

    // =========================================================================
    // 2. RIGID LID & BASE BOX SEQUENTIAL TIMELINE
    //    Step 1 (0–35%): Base 4 tray walls fold upright + inner gold neck reveals
    //    Step 2 (35–65%): Lid 4 skirt flaps fold DOWN 90° under parent rgLidParentRef
    //    Step 3 (65–100%): Complete lid glides over and seats cleanly onto base
    // =========================================================================
    const rgWallBack = seg(p, 0.02, 0.22);
    const rgWallFront = seg(p, 0.08, 0.27);
    const rgWallLeft = seg(p, 0.14, 0.31);
    const rgWallRight = seg(p, 0.18, 0.35);
    const rgShoulderReveal = seg(p, 0.22, 0.45);
    const rgSkirtFold = seg(p, 0.35, 0.64);
    const rgLidMoveX = seg(p, 0.65, 0.84);
    const rgLidSeatY = seg(p, 0.82, 1.0);

    if (rgBackRef.current) rgBackRef.current.rotation.x = THREE.MathUtils.lerp(-Math.PI / 2, 0, rgWallBack);
    if (rgFrontRef.current) rgFrontRef.current.rotation.x = THREE.MathUtils.lerp(Math.PI / 2, 0, rgWallFront);
    if (rgLeftRef.current) rgLeftRef.current.rotation.z = THREE.MathUtils.lerp(Math.PI / 2, 0, rgWallLeft);
    if (rgRightRef.current) rgRightRef.current.rotation.z = THREE.MathUtils.lerp(-Math.PI / 2, 0, rgWallRight);
    if (rgShoulderRef.current) {
      rgShoulderRef.current.scale.y = Math.max(0.01, rgShoulderReveal);
      rgShoulderRef.current.visible = rgShoulderReveal > 0.02;
    }
    if (rgInsertRef.current) {
      const rgIns = seg(p, 0.25, 0.44);
      rgInsertRef.current.scale.y = Math.max(0.01, rgIns);
      rgInsertRef.current.visible = rgIns > 0.02;
    }

    if (rgLidSkirtFrontRef.current) rgLidSkirtFrontRef.current.rotation.x = rgSkirtFold * (Math.PI / 2);
    if (rgLidSkirtBackRef.current) rgLidSkirtBackRef.current.rotation.x = -rgSkirtFold * (Math.PI / 2);
    if (rgLidSkirtLeftRef.current) rgLidSkirtLeftRef.current.rotation.z = rgSkirtFold * (Math.PI / 2);
    if (rgLidSkirtRightRef.current) rgLidSkirtRightRef.current.rotation.z = -rgSkirtFold * (Math.PI / 2);

    if (rgLidParentRef.current) {
      const startX = len * 1.15 + rigidSkirtH * 1.1;
      const hoverY = hgt + tol + rigidSkirtH + 0.16;
      const stageLift = seg(p, 0.34, 0.52);
      const yFromStage = THREE.MathUtils.lerp(0.02, hoverY, stageLift);
      const finalLidY = hgt + tol;
      rgLidParentRef.current.position.set(
        THREE.MathUtils.lerp(startX, 0, rgLidMoveX),
        THREE.MathUtils.lerp(yFromStage, finalLidY, rgLidSeatY),
        0
      );
    }

    // =========================================================================
    // 3. DRAWER SLIDE BOX SEQUENTIAL TIMELINE
    //    Step 1 (0–35%): Outer sleeve back, front, top fold into tube
    //    Step 2 (35–65%): Inner tray 4 walls fold up + satin ribbon pull rises with right wall
    //    Step 3 (65–100%): Assembled inner tray glides cleanly -X into sleeve
    // =========================================================================
    const dwSlvBack = seg(p, 0.02, 0.18);
    const dwSlvFront = seg(p, 0.08, 0.24);
    const dwSlvTop = seg(p, 0.18, 0.35);

    const dwTrBack = seg(p, 0.35, 0.50);
    const dwTrFront = seg(p, 0.39, 0.54);
    const dwTrLeft = seg(p, 0.44, 0.59);
    const dwTrRight = seg(p, 0.48, 0.65);
    const dwSlideIn = seg(p, 0.66, 1.0);

    if (dwSleeveBackRef.current) dwSleeveBackRef.current.rotation.x = THREE.MathUtils.lerp(-Math.PI / 2, 0, dwSlvBack);
    if (dwSleeveFrontRef.current) dwSleeveFrontRef.current.rotation.x = THREE.MathUtils.lerp(Math.PI / 2, 0, dwSlvFront);
    if (dwSleeveTopRef.current) dwSleeveTopRef.current.rotation.x = dwSlvTop * (Math.PI / 2);

    if (dwTrayBackRef.current) dwTrayBackRef.current.rotation.x = THREE.MathUtils.lerp(-Math.PI / 2, 0, dwTrBack);
    if (dwTrayFrontRef.current) dwTrayFrontRef.current.rotation.x = THREE.MathUtils.lerp(Math.PI / 2, 0, dwTrFront);
    if (dwTrayLeftRef.current) dwTrayLeftRef.current.rotation.z = THREE.MathUtils.lerp(Math.PI / 2, 0, dwTrLeft);
    if (dwTrayRightRef.current) dwTrayRightRef.current.rotation.z = THREE.MathUtils.lerp(-Math.PI / 2, 0, dwTrRight);

    if (dwTrayParentRef.current) {
      const startTrayX = len * 1.18 + trayH * 1.15;
      dwTrayParentRef.current.position.set(
        THREE.MathUtils.lerp(startTrayX, tol * 0.4, dwSlideIn),
        tol,
        0
      );
    }
    if (dwInsertRef.current) {
      const dwIns = seg(p, 0.48, 0.64);
      dwInsertRef.current.scale.y = Math.max(0.01, dwIns);
      dwInsertRef.current.visible = dwIns > 0.02;
    }

    // =========================================================================
    // 4. HEXAGONAL SPECIALTY BOX SEQUENTIAL TIMELINE
    //    Step 1 (0–35%): 6 base star petals fold upward 90° into hex body
    //    Step 2 (35–65%): 6 lid skirt petals fold downward 90° under parent hexLidParentRef
    //    Step 3 (65–100%): Hex lid glides + smoothly twists onto hex shoulder
    // =========================================================================
    hexPetalRefs.current.forEach((grp, idx) => {
      if (!grp) return;
      const start = 0.02 + idx * 0.035;
      const f = seg(p, start, start + 0.16);
      grp.rotation.x = THREE.MathUtils.lerp(Math.PI / 2, 0, f);
    });

    const hxSkirt = seg(p, 0.35, 0.64);
    hexSkirtRefs.current.forEach((grp) => {
      if (!grp) return;
      grp.rotation.x = hxSkirt * (Math.PI / 2);
    });

    if (hexLidParentRef.current) {
      const hxLift = seg(p, 0.34, 0.52);
      const hxMoveZ = seg(p, 0.65, 0.85);
      const hxDrop = seg(p, 0.80, 1.0);
      const startZ = -(hexApothem * 2.3 + hgt * 0.85);
      const hoverY = hgt + tol + hexSkirtH + 0.14;
      const yFromStage = THREE.MathUtils.lerp(0.02, hoverY, hxLift);
      hexLidParentRef.current.position.set(
        0,
        THREE.MathUtils.lerp(yFromStage, hgt + tol, hxDrop),
        THREE.MathUtils.lerp(startZ, 0, hxMoveZ)
      );
      // Smooth bayonet engagement twist landing cleanly at 0 rad so Petal 0 artwork aligns
      hexLidParentRef.current.rotation.y =
        THREE.MathUtils.lerp(0.42, 0, seg(p, 0.78, 1.0)) * seg(p, 0.68, 0.82);
    }

    // =========================================================================
    // 5. CR PAPER TUBE SEQUENTIAL TIMELINE
    //    Step 1 (0–35%): Inner kraft core & outer printed wrap cylinder rise/seat
    //    Step 2 (35–65%): Child-resistant bayonet neck collar emerges & locks
    //    Step 3 (65–100%): CR Top Cap + medallion + gold rim descends & twists closed
    // =========================================================================
    if (tubeBodyRef.current) {
      const fBody = seg(p, 0.02, 0.30);
      tubeBodyRef.current.scale.y = Math.max(0.08, fBody);
    }
    if (tubeOuterWrapRef.current) {
      const fWrap = seg(p, 0.14, 0.35);
      tubeOuterWrapRef.current.rotation.y = (1 - fWrap) * 1.4;
    }
    if (tubeInnerNeckRef.current) {
      const fNeck = seg(p, 0.20, 0.42);
      tubeInnerNeckRef.current.position.y = THREE.MathUtils.lerp(hgt * 0.62, hgt * 0.83, fNeck);
      tubeInnerNeckRef.current.scale.y = Math.max(0.05, fNeck);
    }
    if (tubeCapParentRef.current) {
      const fMove = seg(p, 0.65, 0.92);
      const fTwist = seg(p, 0.78, 1.0);
      const startPos = new THREE.Vector3(radius * 2.55, 0.12, 0);
      const hoverPos = new THREE.Vector3(
        THREE.MathUtils.lerp(startPos.x, 0, seg(p, 0.65, 0.84)),
        THREE.MathUtils.lerp(0.12, hgt + tol + 0.18, seg(p, 0.65, 0.80)),
        0
      );
      const finalY = hgt * 0.88 + tol * 1.4;
      tubeCapParentRef.current.position.set(
        hoverPos.x,
        THREE.MathUtils.lerp(hoverPos.y, finalY, fMove),
        0
      );
      tubeCapParentRef.current.rotation.y = (1 - fTwist) * 0.65;
    }
  });

  // Shared helper mesh for gold foil bezel border on a rectangular panel facing +Z
  const renderGoldPanelBorder = (pw: number, ph: number, zPos: number, thickness = 0.016) => (
    <group position={[0, 0, zPos]}>
      <mesh position={[0, ph * 0.48, 0]}>
        <boxGeometry args={[pw * 0.94, thickness, 0.002]} />
        <meshPhysicalMaterial {...goldFoilProps} />
      </mesh>
      <mesh position={[0, -ph * 0.48, 0]}>
        <boxGeometry args={[pw * 0.94, thickness, 0.002]} />
        <meshPhysicalMaterial {...goldFoilProps} />
      </mesh>
      <mesh position={[-pw * 0.47, 0, 0]}>
        <boxGeometry args={[thickness, ph * 0.96, 0.002]} />
        <meshPhysicalMaterial {...goldFoilProps} />
      </mesh>
      <mesh position={[pw * 0.47, 0, 0]}>
        <boxGeometry args={[thickness, ph * 0.96, 0.002]} />
        <meshPhysicalMaterial {...goldFoilProps} />
      </mesh>
    </group>
  );

  // ===========================================================================
  // MODEL 1: REVERSE-TUCK DOUBLE TUCK-END FOLDING CARTON (TUCK PRE-FOLD + 0.6MM INSET)
  // ===========================================================================
  if (modelKey === 'folding_tuck_end') {
    return (
      <group ref={stageGroupRef} key={modelKey} position={[0, -hgt * 0.48, 0]}>
        <group ref={fcCartonRootRef} position={[0, 0, -wid / 2]}>
          {/* Back Panel (Anchor) */}
          <mesh position={[0, hgt / 2, -boardT / 2]} castShadow receiveShadow>
            <boxGeometry args={[len, hgt, boardT]} />
            <meshPhysicalMaterial {...plainBodyProps} />
          </mesh>
          <mesh position={[0, hgt / 2, 0.001]}>
            <planeGeometry args={[len * 0.98, hgt * 0.98]} />
            <meshStandardMaterial {...innerBoardProps} />
          </mesh>
          {showSideArtwork && (
            <mesh position={[0, hgt / 2, -boardT - 0.002]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[len * 0.96, hgt * 0.96]} />
              <meshPhysicalMaterial {...sideSurfaceProps} />
            </mesh>
          )}

          {/* TOP LID (hinged at Back Wall top [0, hgt + tol, 0]) -> owns PRE-FOLDED TOP TUCK FLAP */}
          <group ref={fcTopLidRef} position={[0, hgt + tol, 0]}>
            <mesh position={[0, lidDepth / 2, -boardT / 2]} castShadow receiveShadow>
              <boxGeometry args={[len, lidDepth, boardT]} />
              <meshPhysicalMaterial {...plainBodyProps} />
            </mesh>
            <mesh position={[0, lidDepth / 2, 0.001]}>
              <planeGeometry args={[len * 0.97, lidDepth * 0.97]} />
              <meshStandardMaterial {...innerBoardProps} />
            </mesh>
            <mesh position={[0, lidDepth / 2, -boardT - 0.002]} rotation={[Math.PI, 0, 0]}>
              <planeGeometry args={[len * 0.93, lidDepth * 0.93]} />
              <meshPhysicalMaterial {...topLidSurfaceProps} />
            </mesh>
            <group rotation={[0, Math.PI, 0]} position={[0, lidDepth / 2, 0]}>
              {renderGoldPanelBorder(len * 0.94, lidDepth * 0.94, boardT + 0.0025)}
            </group>

            {/* Top Tuck Flap (0.6mm tuckInset inside Front Wall when closed) */}
            <group ref={fcTopTuckRef} position={[0, lidDepth, -boardT / 2]}>
              <mesh position={[0, tuckLen / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[Math.max(0.2, len - tol * 4), tuckLen, boardT * 0.85]} />
                <meshPhysicalMaterial {...innerBoardProps} />
              </mesh>
            </group>
          </group>

          {/* LEFT WALL (hinged at [-len/2, 0, 0]) -> owns Left Top/Bottom Dust Flaps & FRONT WALL */}
          <group ref={fcLeftRef} position={[-len / 2, 0, 0]}>
            <mesh position={[-wid / 2, hgt / 2, -boardT / 2]} castShadow receiveShadow>
              <boxGeometry args={[wid, hgt, boardT]} />
              <meshPhysicalMaterial {...plainBodyProps} />
            </mesh>
            <mesh position={[-wid / 2, hgt / 2, 0.001]}>
              <planeGeometry args={[wid * 0.97, hgt * 0.97]} />
              <meshStandardMaterial {...innerBoardProps} />
            </mesh>
            {showSideArtwork && (
              <mesh position={[-wid / 2, hgt / 2, -boardT - 0.002]} rotation={[0, Math.PI, 0]}>
                <planeGeometry args={[wid * 0.95, hgt * 0.95]} />
                <meshPhysicalMaterial {...sideSurfaceProps} />
              </mesh>
            )}

            {/* Left Top Dust Flap */}
            <group ref={fcLeftTopDustRef} position={[-wid / 2, hgt, 0]}>
              <mesh position={[0, dustFlapLen / 2, -boardT * 0.44]} castShadow receiveShadow>
                <boxGeometry
                  args={[Math.max(0.12, wid - tol * 2.8), dustFlapLen, boardT * 0.88]}
                />
                <meshPhysicalMaterial {...innerBoardProps} />
              </mesh>
            </group>

            {/* Left Bottom Dust Flap */}
            <group ref={fcLeftBotDustRef} position={[-wid / 2, 0, 0]}>
              <mesh position={[0, -dustFlapLen / 2, -boardT * 0.44]} castShadow receiveShadow>
                <boxGeometry
                  args={[Math.max(0.12, wid - tol * 2.8), dustFlapLen, boardT * 0.88]}
                />
                <meshPhysicalMaterial {...innerBoardProps} />
              </mesh>
            </group>

            {/* FRONT WALL (hinged at Left Wall outer crease [-wid, 0, 0]) -> owns BOTTOM LID & BOTTOM TUCK */}
            <group ref={fcFrontRef} position={[-wid, 0, 0]}>
              <mesh position={[-len / 2, hgt / 2, -boardT / 2]} castShadow receiveShadow>
                <boxGeometry args={[len, hgt, boardT]} />
                <meshPhysicalMaterial {...plainBodyProps} />
              </mesh>
              <mesh position={[-len / 2, hgt / 2, 0.001]}>
                <planeGeometry args={[len * 0.98, hgt * 0.98]} />
                <meshStandardMaterial {...innerBoardProps} />
              </mesh>
              {/* Exterior Hero Front Artwork & Gold Border */}
              <mesh position={[-len / 2, hgt / 2, -boardT - 0.002]} rotation={[0, Math.PI, 0]}>
                <planeGeometry args={[len * 0.96, hgt * 0.96]} />
                <meshPhysicalMaterial {...heroFrontSurfaceProps} />
              </mesh>
              <group rotation={[0, Math.PI, 0]} position={[-len / 2, hgt / 2, 0]}>
                {renderGoldPanelBorder(len * 0.94, hgt * 0.94, boardT + 0.003)}
              </group>

              {/* BOTTOM LID (reverse-tuck style, hinged at Front Wall bottom [-len/2, -tol, 0]) */}
              <group ref={fcBotLidRef} position={[-len / 2, -tol, 0]}>
                <mesh position={[0, -lidDepth / 2, -boardT / 2]} castShadow receiveShadow>
                  <boxGeometry args={[len, lidDepth, boardT]} />
                  <meshPhysicalMaterial {...plainBodyProps} />
                </mesh>
                <mesh position={[0, -lidDepth / 2, 0.001]}>
                  <planeGeometry args={[len * 0.97, lidDepth * 0.97]} />
                  <meshStandardMaterial {...innerBoardProps} />
                </mesh>
                {showSideArtwork && (
                  <mesh position={[0, -lidDepth / 2, -boardT - 0.002]} rotation={[Math.PI, 0, 0]}>
                    <planeGeometry args={[len * 0.93, lidDepth * 0.93]} />
                    <meshPhysicalMaterial {...sideSurfaceProps} />
                  </mesh>
                )}

                {/* Bottom Tuck Flap (pre-folds 90° FIRST, then closes with 0.6mm inset behind Back Wall) */}
                <group ref={fcBotTuckRef} position={[0, -lidDepth, -boardT / 2]}>
                  <mesh position={[0, -tuckLen / 2, 0]} castShadow receiveShadow>
                    <boxGeometry args={[Math.max(0.2, len - tol * 4), tuckLen, boardT * 0.85]} />
                    <meshPhysicalMaterial {...innerBoardProps} />
                  </mesh>
                </group>
              </group>
            </group>
          </group>

          {/* RIGHT WALL (hinged at [+len/2, 0, 0]) -> owns Right Dust Flaps & Side Glue Flap */}
          <group ref={fcRightRef} position={[len / 2, 0, 0]}>
            <mesh position={[wid / 2, hgt / 2, -boardT / 2]} castShadow receiveShadow>
              <boxGeometry args={[wid, hgt, boardT]} />
              <meshPhysicalMaterial {...plainBodyProps} />
            </mesh>
            <mesh position={[wid / 2, hgt / 2, 0.001]}>
              <planeGeometry args={[wid * 0.97, hgt * 0.97]} />
              <meshStandardMaterial {...innerBoardProps} />
            </mesh>
            {showSideArtwork && (
              <mesh position={[wid / 2, hgt / 2, -boardT - 0.002]} rotation={[0, Math.PI, 0]}>
                <planeGeometry args={[wid * 0.95, hgt * 0.95]} />
                <meshPhysicalMaterial {...sideSurfaceProps} />
              </mesh>
            )}

            {/* Right Top Dust Flap */}
            <group ref={fcRightTopDustRef} position={[wid / 2, hgt, 0]}>
              <mesh position={[0, dustFlapLen / 2, -boardT * 0.44]} castShadow receiveShadow>
                <boxGeometry
                  args={[Math.max(0.12, wid - tol * 2.8), dustFlapLen, boardT * 0.88]}
                />
                <meshPhysicalMaterial {...innerBoardProps} />
              </mesh>
            </group>

            {/* Right Bottom Dust Flap */}
            <group ref={fcRightBotDustRef} position={[wid / 2, 0, 0]}>
              <mesh position={[0, -dustFlapLen / 2, -boardT * 0.44]} castShadow receiveShadow>
                <boxGeometry
                  args={[Math.max(0.12, wid - tol * 2.8), dustFlapLen, boardT * 0.88]}
                />
                <meshPhysicalMaterial {...innerBoardProps} />
              </mesh>
            </group>

            {/* Side Glue Flap tucked strictly inside Front Wall inner edge */}
            <group ref={fcGlueTabRef} position={[wid - tol * 1.4, 0, 0]}>
              <mesh position={[glueWidth / 2, hgt / 2, boardT * 0.45]} castShadow>
                <boxGeometry args={[glueWidth, hgt - tol * 3, boardT * 0.8]} />
                <meshStandardMaterial {...innerBoardProps} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    );
  }

  // ===========================================================================
  // MODEL 2: TWO-PIECE LID & BASE RIGID SETUP BOX (2.0MM GREYBOARD + HOLLOW SHOULDER + INSERT)
  // ===========================================================================
  if (modelKey === 'rigid_lid_base') {
    const shLen = Math.max(0.2, len - tol * 0.6);
    const shWid = Math.max(0.2, wid - tol * 0.6);
    const shHgt = hgt * 0.92;
    const shWallT = Math.max(0.012, boardT * 0.42);
    return (
      <group ref={stageGroupRef} key={modelKey} position={[0, -hgt * 0.48, 0]}>
        {/* LOWER BASE BOX */}
        <group>
          <mesh position={[0, -boardT / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[len, boardT, wid]} />
            <meshPhysicalMaterial {...plainBodyProps} />
          </mesh>
          <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[len * 0.96, wid * 0.96]} />
            <meshStandardMaterial {...innerBoardProps} />
          </mesh>

          <group ref={rgBackRef} position={[0, 0, -wid / 2]}>
            <mesh position={[0, hgt / 2, -boardT / 2]} castShadow receiveShadow>
              <boxGeometry args={[len, hgt, boardT]} />
              <meshPhysicalMaterial {...plainBodyProps} />
            </mesh>
            <mesh position={[0, hgt / 2, 0.0015]}>
              <planeGeometry args={[len * 0.96, hgt * 0.96]} />
              <meshStandardMaterial {...innerBoardProps} />
            </mesh>
            {showSideArtwork && (
              <mesh position={[0, hgt / 2, -boardT - 0.0015]} rotation={[0, Math.PI, 0]}>
                <planeGeometry args={[len * 0.96, hgt * 0.96]} />
                <meshPhysicalMaterial {...sideSurfaceProps} />
              </mesh>
            )}
          </group>

          <group ref={rgFrontRef} position={[0, 0, wid / 2]}>
            <mesh position={[0, hgt / 2, boardT / 2]} castShadow receiveShadow>
              <boxGeometry args={[len, hgt, boardT]} />
              <meshPhysicalMaterial {...plainBodyProps} />
            </mesh>
            <mesh position={[0, hgt / 2, -0.0015]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[len * 0.96, hgt * 0.96]} />
              <meshStandardMaterial {...innerBoardProps} />
            </mesh>
            <mesh position={[0, hgt / 2, boardT + 0.002]}>
              <planeGeometry args={[len * 0.96, hgt * 0.96]} />
              <meshPhysicalMaterial {...heroFrontSurfaceProps} />
            </mesh>
          </group>

          <group ref={rgLeftRef} position={[-len / 2, 0, 0]}>
            <mesh position={[-boardT / 2, hgt / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[boardT, hgt, wid]} />
              <meshPhysicalMaterial {...plainBodyProps} />
            </mesh>
            <mesh position={[0.0015, hgt / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[wid * 0.95, hgt * 0.95]} />
              <meshStandardMaterial {...innerBoardProps} />
            </mesh>
            {showSideArtwork && (
              <mesh position={[-boardT - 0.0015, hgt / 2, 0]} rotation={[0, -Math.PI / 2, 0]}>
                <planeGeometry args={[wid * 0.95, hgt * 0.95]} />
                <meshPhysicalMaterial {...sideSurfaceProps} />
              </mesh>
            )}
          </group>

          <group ref={rgRightRef} position={[len / 2, 0, 0]}>
            <mesh position={[boardT / 2, hgt / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[boardT, hgt, wid]} />
              <meshPhysicalMaterial {...plainBodyProps} />
            </mesh>
            <mesh position={[-0.0015, hgt / 2, 0]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[wid * 0.95, hgt * 0.95]} />
              <meshStandardMaterial {...innerBoardProps} />
            </mesh>
            {showSideArtwork && (
              <mesh position={[boardT + 0.0015, hgt / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
                <planeGeometry args={[wid * 0.95, hgt * 0.95]} />
                <meshPhysicalMaterial {...sideSurfaceProps} />
              </mesh>
            )}
          </group>

          {/* Hollow 4-Wall Metallic Neck Shoulder Frame */}
          <group ref={rgShoulderRef} position={[0, 0, 0]}>
            <mesh position={[0, shHgt / 2, shWid / 2 - shWallT / 2]} castShadow receiveShadow>
              <boxGeometry args={[shLen, shHgt, shWallT]} />
              <meshPhysicalMaterial {...goldFoilProps} />
            </mesh>
            <mesh position={[0, shHgt / 2, -shWid / 2 + shWallT / 2]} castShadow receiveShadow>
              <boxGeometry args={[shLen, shHgt, shWallT]} />
              <meshPhysicalMaterial {...goldFoilProps} />
            </mesh>
            <mesh
              position={[-shLen / 2 + shWallT / 2, shHgt / 2, 0]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[shWallT, shHgt, Math.max(0.1, shWid - shWallT * 2)]} />
              <meshPhysicalMaterial {...goldFoilProps} />
            </mesh>
            <mesh
              position={[shLen / 2 - shWallT / 2, shHgt / 2, 0]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[shWallT, shHgt, Math.max(0.1, shWid - shWallT * 2)]} />
              <meshPhysicalMaterial {...goldFoilProps} />
            </mesh>
          </group>

          {/* Optional Custom EVA / Molded Pulp Insert Cradle seated inside Base Tray */}
          <group ref={rgInsertRef} position={[0, 0.003, 0]}>
            <InsertTrayMesh
              insertType={insertTray}
              innerLen={Math.max(0.18, shLen - shWallT * 2.4)}
              innerWid={Math.max(0.18, shWid - shWallT * 2.4)}
              innerHgt={hgt * 0.78}
              bumpTexture={bumpTexture}
            />
          </group>
        </group>

        {/* UPPER RIGID LID — ONE STRICT PARENT GROUP HOLDING TOP ARTWORK, GOLD RIM & ALL 4 SKIRTS */}
        <group ref={rgLidParentRef}>
          {/* Lid Top Plate */}
          <mesh position={[0, boardT / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[lidL, boardT, lidW]} />
            <meshPhysicalMaterial {...plainBodyProps} />
          </mesh>
          {/* Strictly childed Top Artwork */}
          <mesh position={[0, boardT + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[lidL * 0.95, lidW * 0.95]} />
            <meshPhysicalMaterial {...topLidSurfaceProps} />
          </mesh>
          {/* Strictly childed Raised Champagne Gold Top Foil Trim */}
          <group rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            {renderGoldPanelBorder(lidL * 0.96, lidW * 0.96, boardT + 0.0035, 0.02)}
          </group>
          {/* Strictly childed Central Embossed Foil Crest */}
          <mesh position={[0, boardT + 0.0045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[Math.min(lidL, lidW) * 0.17, Math.min(lidL, lidW) * 0.21, 32]} />
            <meshPhysicalMaterial {...goldFoilProps} />
          </mesh>

          {/* Lid Front Skirt (hinged at +lidW/2) — owns Front Lid Artwork + Foil Trim */}
          <group ref={rgLidSkirtFrontRef} position={[0, boardT / 2, lidW / 2]}>
            <mesh position={[0, -boardT / 2, rigidSkirtH / 2]} castShadow receiveShadow>
              <boxGeometry args={[lidL, boardT, rigidSkirtH]} />
              <meshPhysicalMaterial {...plainBodyProps} />
            </mesh>
            {showSideArtwork && (
              <mesh position={[0, 0.002, rigidSkirtH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[lidL * 0.95, rigidSkirtH * 0.92]} />
                <meshPhysicalMaterial {...sideSurfaceProps} />
              </mesh>
            )}
            <mesh position={[0, 0.003, rigidSkirtH * 0.88]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[lidL * 0.98, 0.018]} />
              <meshPhysicalMaterial {...goldFoilProps} />
            </mesh>
          </group>

          {/* Lid Back Skirt (hinged at -lidW/2) */}
          <group ref={rgLidSkirtBackRef} position={[0, boardT / 2, -lidW / 2]}>
            <mesh position={[0, -boardT / 2, -rigidSkirtH / 2]} castShadow receiveShadow>
              <boxGeometry args={[lidL, boardT, rigidSkirtH]} />
              <meshPhysicalMaterial {...plainBodyProps} />
            </mesh>
            {showSideArtwork && (
              <mesh position={[0, 0.002, -rigidSkirtH / 2]} rotation={[-Math.PI / 2, 0, Math.PI]}>
                <planeGeometry args={[lidL * 0.95, rigidSkirtH * 0.92]} />
                <meshPhysicalMaterial {...sideSurfaceProps} />
              </mesh>
            )}
          </group>

          {/* Lid Left Skirt (hinged at -lidL/2) */}
          <group ref={rgLidSkirtLeftRef} position={[-lidL / 2, boardT / 2, 0]}>
            <mesh position={[-rigidSkirtH / 2, -boardT / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[rigidSkirtH, boardT, lidW]} />
              <meshPhysicalMaterial {...plainBodyProps} />
            </mesh>
            {showSideArtwork && (
              <mesh position={[-rigidSkirtH / 2, 0.002, 0]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]}>
                <planeGeometry args={[lidW * 0.95, rigidSkirtH * 0.92]} />
                <meshPhysicalMaterial {...sideSurfaceProps} />
              </mesh>
            )}
            <mesh position={[-rigidSkirtH * 0.88, 0.003, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
              <planeGeometry args={[lidW * 0.98, 0.018]} />
              <meshPhysicalMaterial {...goldFoilProps} />
            </mesh>
          </group>

          {/* Lid Right Skirt (hinged at +lidL/2) */}
          <group ref={rgLidSkirtRightRef} position={[lidL / 2, boardT / 2, 0]}>
            <mesh position={[rigidSkirtH / 2, -boardT / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[rigidSkirtH, boardT, lidW]} />
              <meshPhysicalMaterial {...plainBodyProps} />
            </mesh>
            {showSideArtwork && (
              <mesh position={[rigidSkirtH / 2, 0.002, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
                <planeGeometry args={[lidW * 0.95, rigidSkirtH * 0.92]} />
                <meshPhysicalMaterial {...sideSurfaceProps} />
              </mesh>
            )}
            <mesh position={[rigidSkirtH * 0.88, 0.003, 0]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]}>
              <planeGeometry args={[lidW * 0.98, 0.018]} />
              <meshPhysicalMaterial {...goldFoilProps} />
            </mesh>
          </group>
        </group>
      </group>
    );
  }

  // ===========================================================================
  // MODEL 3: DRAWER SLIDE BOX (SLEEVE + INNER TRAY + RIBBON PULL)
  // ===========================================================================
  if (modelKey === 'drawer_slide') {
    return (
      <group ref={stageGroupRef} key={modelKey} position={[0, -hgt * 0.48, 0]}>
        {/* OUTER SLEEVE (hinges up cleanly in Step 1) */}
        <group>
          <mesh position={[0, -boardT / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[len, boardT, wid]} />
            <meshPhysicalMaterial {...plainBodyProps} />
          </mesh>

          {/* Sleeve Back Wall -> owns Sleeve Top Panel */}
          <group ref={dwSleeveBackRef} position={[0, 0, -wid / 2]}>
            <mesh position={[0, hgt / 2, -boardT / 2]} castShadow receiveShadow>
              <boxGeometry args={[len, hgt, boardT]} />
              <meshPhysicalMaterial {...plainBodyProps} />
            </mesh>
            {showSideArtwork && (
              <mesh position={[0, hgt / 2, -boardT - 0.0015]} rotation={[0, Math.PI, 0]}>
                <planeGeometry args={[len * 0.96, hgt * 0.96]} />
                <meshPhysicalMaterial {...sideSurfaceProps} />
              </mesh>
            )}

            {/* Sleeve Top Panel */}
            <group ref={dwSleeveTopRef} position={[0, hgt + tol * 0.4, -boardT / 2]}>
              <mesh position={[0, wid / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[len, wid, boardT]} />
                <meshPhysicalMaterial {...plainBodyProps} />
              </mesh>
              <mesh position={[0, wid / 2, -boardT / 2 - 0.002]} rotation={[Math.PI, 0, 0]}>
                <planeGeometry args={[len * 0.94, wid * 0.94]} />
                <meshPhysicalMaterial {...topLidSurfaceProps} />
              </mesh>
              <group rotation={[0, Math.PI, 0]} position={[0, wid / 2, 0]}>
                {renderGoldPanelBorder(len * 0.94, wid * 0.94, boardT / 2 + 0.0025)}
              </group>
            </group>
          </group>

          {/* Sleeve Front Wall */}
          <group ref={dwSleeveFrontRef} position={[0, 0, wid / 2]}>
            <mesh position={[0, hgt / 2, boardT / 2]} castShadow receiveShadow>
              <boxGeometry args={[len, hgt, boardT]} />
              <meshPhysicalMaterial {...plainBodyProps} />
            </mesh>
            <mesh position={[0, hgt / 2, boardT + 0.002]}>
              <planeGeometry args={[len * 0.96, hgt * 0.96]} />
              <meshPhysicalMaterial {...heroFrontSurfaceProps} />
            </mesh>
            <group position={[0, hgt / 2, 0]}>
              {renderGoldPanelBorder(len * 0.94, hgt * 0.94, boardT + 0.003)}
            </group>
          </group>
        </group>

        {/* INNER DRAWER TRAY (2.0mm outer sleeve + custom insert tray gliding -X in) */}
        <group ref={dwTrayParentRef}>
          <mesh position={[0, -trayWallT / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[trayL, trayWallT, trayW]} />
            <meshPhysicalMaterial {...plainBodyProps} />
          </mesh>
          <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[trayL * 0.96, trayW * 0.96]} />
            <meshStandardMaterial {...innerBoardProps} />
          </mesh>

          <group ref={dwTrayBackRef} position={[0, 0, -trayW / 2]}>
            <mesh position={[0, trayH / 2, -trayWallT / 2]} castShadow>
              <boxGeometry args={[trayL, trayH, trayWallT]} />
              <meshPhysicalMaterial {...plainBodyProps} />
            </mesh>
            <mesh position={[0, trayH / 2, 0.0015]}>
              <planeGeometry args={[trayL * 0.96, trayH * 0.94]} />
              <meshStandardMaterial {...innerBoardProps} />
            </mesh>
          </group>

          <group ref={dwTrayFrontRef} position={[0, 0, trayW / 2]}>
            <mesh position={[0, trayH / 2, trayWallT / 2]} castShadow>
              <boxGeometry args={[trayL, trayH, trayWallT]} />
              <meshPhysicalMaterial {...plainBodyProps} />
            </mesh>
            <mesh position={[0, trayH / 2, -0.0015]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[trayL * 0.96, trayH * 0.94]} />
              <meshStandardMaterial {...innerBoardProps} />
            </mesh>
          </group>

          <group ref={dwTrayLeftRef} position={[-trayL / 2, 0, 0]}>
            <mesh position={[-trayWallT / 2, trayH / 2, 0]} castShadow>
              <boxGeometry args={[trayWallT, trayH, trayW]} />
              <meshPhysicalMaterial {...plainBodyProps} />
            </mesh>
            <mesh position={[0.0015, trayH / 2, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[trayW * 0.94, trayH * 0.94]} />
              <meshStandardMaterial {...innerBoardProps} />
            </mesh>
          </group>

          {/* Optional Custom EVA / Molded Pulp Insert Cradle inside Drawer Tray */}
          <group ref={dwInsertRef} position={[0, 0.003, 0]}>
            <InsertTrayMesh
              insertType={insertTray}
              innerLen={Math.max(0.18, trayL - tol * 1.4)}
              innerWid={Math.max(0.18, trayW - tol * 1.2)}
              innerHgt={trayH}
              bumpTexture={bumpTexture}
            />
          </group>

          {/* Right End Panel -> strictly owns Gold Foil End Plate & Satin Ribbon Pull */}
          <group ref={dwTrayRightRef} position={[trayL / 2, 0, 0]}>
            <mesh position={[trayWallT / 2, trayH / 2, 0]} castShadow receiveShadow>
              <boxGeometry args={[trayWallT * 1.05, trayH, trayW]} />
              <meshPhysicalMaterial {...goldFoilProps} />
            </mesh>
            <mesh
              position={[trayWallT + 0.004, trayH * 0.5, 0]}
              rotation={[0, Math.PI / 2, 0]}
              castShadow
            >
              <torusGeometry args={[Math.min(trayH, trayW) * 0.16, 0.016, 12, 28]} />
              <meshPhysicalMaterial
                color="#14171A"
                roughness={0.42}
                metalness={0.22}
                clearcoat={0.25}
              />
            </mesh>
          </group>
        </group>
      </group>
    );
  }

  // ===========================================================================
  // MODEL 4: HEXAGONAL SPECIALTY DISPLAY BOX (6 STAR PETALS + HEX LID PARENT)
  // ===========================================================================
  if (modelKey === 'specialty_hex_box') {
    const sideW = hexR;
    const lidSideW = hexLidR;

    return (
      <group ref={stageGroupRef} key={modelKey} position={[0, -hgt * 0.48, 0]}>
        {/* Base Hexagon Floor (rotated π/6 so flat face #0 looks directly +Z) */}
        <mesh position={[0, -boardT / 2, 0]} rotation={[0, Math.PI / 6, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[hexR, hexR, boardT, 6]} />
          <meshPhysicalMaterial {...plainBodyProps} />
        </mesh>

        {/* 6 Hinged Side Petals */}
        {[0, 1, 2, 3, 4, 5].map((k) => {
          const alpha = (k * Math.PI) / 3;
          return (
            <group key={k} rotation={[0, alpha, 0]}>
              <group
                ref={(el) => {
                  hexPetalRefs.current[k] = el;
                }}
                position={[0, 0, hexApothem]}
              >
                <mesh position={[0, hgt / 2, boardT / 2]} castShadow receiveShadow>
                  <boxGeometry args={[sideW, hgt, boardT]} />
                  <meshPhysicalMaterial {...plainBodyProps} />
                </mesh>
                <mesh position={[0, hgt / 2, -0.001]} rotation={[0, Math.PI, 0]}>
                  <planeGeometry args={[sideW * 0.94, hgt * 0.94]} />
                  <meshStandardMaterial {...innerBoardProps} />
                </mesh>
                {/* Alternating panels + Petal 0 showcase Hero Artwork & Gold Border */}
                {(k === 0 || showSideArtwork) && (
                  <mesh position={[0, hgt / 2, boardT + 0.002]}>
                    <planeGeometry args={[sideW * 0.92, hgt * 0.92]} />
                    <meshPhysicalMaterial {...(k === 0 ? heroFrontSurfaceProps : sideSurfaceProps)} />
                  </mesh>
                )}
                {k === 0 && (
                  <group position={[0, hgt / 2, 0]}>
                    {renderGoldPanelBorder(sideW * 0.9, hgt * 0.9, boardT + 0.003, 0.015)}
                  </group>
                )}
              </group>
            </group>
          );
        })}

        {/* HEXAGONAL LID ASSEMBLY — STRICT PARENT GROUP OWNING TOP ARTWORK, GOLD HEX RING & 6 SKIRTS */}
        <group ref={hexLidParentRef}>
          <mesh position={[0, boardT / 2, 0]} rotation={[0, Math.PI / 6, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[hexLidR, hexLidR, boardT, 6]} />
            <meshPhysicalMaterial {...plainBodyProps} />
          </mesh>
          {/* Child Hex Top Artwork Medallion */}
          <mesh position={[0, boardT + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[hexLidR * 0.88, 6]} />
            <meshPhysicalMaterial {...topLidSurfaceProps} />
          </mesh>
          {/* Child Champagne Gold Hexagonal Bezel Ring */}
          <mesh position={[0, boardT + 0.0035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[hexLidR * 0.86, hexLidR * 0.97, 6]} />
            <meshPhysicalMaterial {...goldFoilProps} />
          </mesh>

          {/* 6 Childed Skirt Flaps folding DOWN 90° in Step 2 */}
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const alpha = (k * Math.PI) / 3;
            return (
              <group key={k} rotation={[0, alpha, 0]}>
                <group
                  ref={(el) => {
                    hexSkirtRefs.current[k] = el;
                  }}
                  position={[0, boardT / 2, hexLidApothem]}
                >
                  <mesh position={[0, -boardT / 2, hexSkirtH / 2]} castShadow receiveShadow>
                    <boxGeometry args={[lidSideW, boardT, hexSkirtH]} />
                    <meshPhysicalMaterial {...plainBodyProps} />
                  </mesh>
                  {showSideArtwork && (
                    <mesh position={[0, 0.002, hexSkirtH / 2]} rotation={[-Math.PI / 2, 0, 0]}>
                      <planeGeometry args={[lidSideW * 0.92, hexSkirtH * 0.88]} />
                      <meshPhysicalMaterial {...sideSurfaceProps} />
                    </mesh>
                  )}
                  <mesh position={[0, 0.003, hexSkirtH * 0.86]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[lidSideW * 0.98, 0.016]} />
                    <meshPhysicalMaterial {...goldFoilProps} />
                  </mesh>
                </group>
              </group>
            );
          })}
        </group>
      </group>
    );
  }

  // ===========================================================================
  // MODEL 5: CR PAPER TUBE (BODY + CR NECK + STRICT PARENT CAP ASSEMBLY)
  // ===========================================================================
  return (
    <group ref={stageGroupRef} key={modelKey} position={[0, -hgt * 0.46, 0]}>
      {/* Base Tube Assembly (Step 1: 0–35%) */}
      <group ref={tubeBodyRef} position={[0, 0, 0]}>
        <mesh position={[0, (hgt * 0.82) / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[radius, radius, hgt * 0.82, 64]} />
          <meshPhysicalMaterial {...plainBodyProps} />
        </mesh>
        <group ref={tubeOuterWrapRef}>
          <mesh position={[0, (hgt * 0.80) / 2, 0]} castShadow receiveShadow>
            <cylinderGeometry
              args={[radius + 0.004, radius + 0.004, hgt * 0.78, 64, 1, true]}
            />
            <meshPhysicalMaterial {...heroFrontSurfaceProps} />
          </mesh>
          <mesh position={[0, 0.015, 0]} castShadow>
            <cylinderGeometry args={[radius + 0.012, radius + 0.012, 0.03, 64]} />
            <meshPhysicalMaterial {...goldFoilProps} />
          </mesh>
        </group>
      </group>

      {/* CR Bayonet Inner Neck Collar (Step 2: 35–65%) */}
      <group ref={tubeInnerNeckRef} position={[0, hgt * 0.83, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[radius - tol * 1.1, radius - tol * 1.1, hgt * 0.22, 64]} />
          <meshPhysicalMaterial color="#18191B" roughness={0.42} metalness={0.28} />
        </mesh>
        <mesh position={[0, hgt * 0.055, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius - tol * 0.95, 0.011, 10, 48]} />
          <meshPhysicalMaterial {...goldFoilProps} />
        </mesh>
      </group>

      {/* STRICT PARENT CAP GROUP: Top Cap Cylinder + Printed Lid Artwork + Gold Foil Top Rim + Crest */}
      <group ref={tubeCapParentRef}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[radius + tol * 0.6, radius + tol * 0.6, hgt * 0.24, 64]} />
          <meshPhysicalMaterial {...plainBodyProps} />
        </mesh>
        {showSideArtwork && (
          <mesh position={[0, 0, 0]} castShadow>
            <cylinderGeometry args={[radius + tol * 0.9, radius + tol * 0.9, hgt * 0.21, 64, 1, true]} />
            <meshPhysicalMaterial {...sideSurfaceProps} />
          </mesh>
        )}
        <mesh position={[0, hgt * 0.12 + 0.007, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[radius * 0.92, 64]} />
          <meshPhysicalMaterial {...topLidSurfaceProps} />
        </mesh>
        <mesh position={[0, hgt * 0.12 + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[radius * 0.84, radius * 0.97, 64]} />
          <meshPhysicalMaterial {...goldFoilProps} />
        </mesh>
      </group>
    </group>
  );
};
